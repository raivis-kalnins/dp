<?php
$base = sys_get_temp_dir() . '/dp-admin-test-' . bin2hex(random_bytes(6));
$web = $base . '/web';
$sessions = $base . '/sessions';
mkdir($base, 0700); mkdir($web, 0700); mkdir($sessions, 0700); mkdir($web . '/assets', 0700);
foreach (['index.php', 'google-reviews.php', 'seo-public.php', 'location-pages.php', 'lpcms-storage.php', 'lpcms-hybrid.php', 'lpcms-graphql.php', 'lpcms-proxy.php'] as $file) {
  if (!copy(dirname(__DIR__) . '/' . $file, $web . '/' . $file)) throw new RuntimeException('Could not prepare fixture: ' . $file);
}
foreach (['i18n.json', 'storage-i18n.json'] as $file) {
  if (!copy(dirname(__DIR__) . '/assets/' . $file, $web . '/assets/' . $file)) throw new RuntimeException('Could not prepare fixture: ' . $file);
}
file_put_contents($web . '/data.json', json_encode(['hero' => ['enabled' => true], 'settings' => ['forms' => ['storeSubmissions' => false]]], JSON_THROW_ON_ERROR));
$config = ['secret' => str_repeat('a', 64), 'admin_password' => 'fixture-admin-password', 'admin_email' => 'fixture@example.test'];
file_put_contents($base . '/cms-config.php', '<?php return ' . var_export($config, true) . ';');
function check($condition, string $message): void { if (!$condition) throw new RuntimeException($message); }
function remove_dir(string $path): void {
  foreach (scandir($path) as $name) {
    if ($name === '.' || $name === '..') continue;
    $file = $path . '/' . $name;
    if (is_dir($file)) remove_dir($file); else unlink($file);
  }
  rmdir($path);
}
function request(string $url, string $session = '', ?array $payload = null, string $csrf = '', string $revision = ''): array {
  $headers = ['Connection: close'];
  if ($session !== '') $headers[] = 'Cookie: PHPSESSID=' . $session;
  if ($payload !== null) {
    $headers[] = 'Content-Type: application/json';
    $headers[] = 'X-CMS-CSRF: ' . $csrf;
    $headers[] = 'X-CMS-Revision: ' . $revision;
  }
  $context = stream_context_create(['http' => [
    'method' => $payload === null ? 'GET' : 'POST',
    'header' => implode("\r\n", $headers),
    'content' => $payload === null ? '' : json_encode($payload, JSON_THROW_ON_ERROR),
    'ignore_errors' => true,
    'timeout' => 10,
  ]]);
  $body = file_get_contents($url, false, $context);
  if ($body === false) throw new RuntimeException('Fixture HTTP request failed.');
  preg_match('/\s(\d{3})\s/', $http_response_header[0] ?? '', $match);
  return [(int)($match[1] ?? 0), $body];
}
function form_request(string $url, string $session, array $fields): array {
  $context = stream_context_create(['http' => [
    'method' => 'POST',
    'header' => "Connection: close\r\nContent-Type: application/x-www-form-urlencoded\r\nCookie: PHPSESSID=" . $session,
    'content' => http_build_query($fields),
    'ignore_errors' => true,
    'follow_location' => 0,
    'timeout' => 10,
  ]]);
  $body = file_get_contents($url, false, $context);
  if ($body === false) throw new RuntimeException('Fixture form request failed.');
  preg_match('/\s(\d{3})\s/', $http_response_header[0] ?? '', $match);
  return [(int)($match[1] ?? 0), $body];
}
$socket = stream_socket_server('tcp://127.0.0.1:0', $errno, $error);
if (!$socket) throw new RuntimeException($error);
$address = stream_socket_get_name($socket, false);
fclose($socket);
$csrf = bin2hex(random_bytes(20));
$session = bin2hex(random_bytes(16));
session_save_path($sessions);
session_id($session);
session_start();
$_SESSION = ['cms_admin_email' => 'fixture@example.test', 'cms_admin_role' => 'super', 'cms_csrf' => $csrf, 'cms_super_verified' => $csrf];
session_write_close();
$env = array_merge($_ENV, ['PATH' => getenv('PATH'), 'LPCMS_STORAGE_DIR' => $base . '/private', 'LPCMS_CONFIG_FILE' => $base . '/cms-config.php']);
$server = proc_open([PHP_BINARY, '-d', 'session.save_path=' . $sessions, '-d', 'sendmail_path=/bin/false', '-S', $address, '-t', $web], [0 => ['pipe','r'], 1 => ['file', $base . '/server.log', 'a'], 2 => ['file', $base . '/server.log', 'a']], $pipes, $base, $env);
if (!is_resource($server)) throw new RuntimeException('Could not start fixture server.');
try {
  fclose($pipes[0]);
  $ready = false;
  for ($i = 0; $i < 50; $i++) {
    $probe = @stream_socket_client('tcp://' . $address, $errno, $error, 0.1);
    if ($probe) { fclose($probe); $ready = true; break; }
    usleep(100000);
  }
  check($ready, 'Fixture server did not start.');
  $url = 'http://' . $address . '/';
  rename($base . '/cms-config.php', $base . '/cms-config.disabled');
  try {
    [$status] = request($url);
    check($status === 503, 'Missing private configuration fails closed.');
    file_put_contents($base . '/cms-config.php', '<?php return [];');
    [$status] = request($url);
    check($status === 503, 'Invalid private configuration fails closed.');
    unlink($base . '/cms-config.php');
    file_put_contents($web . '/unsafe-config.php', '<?php return ' . var_export($config, true) . ';');
    symlink($web . '/unsafe-config.php', $base . '/cms-config.php');
    [$status] = request($url);
    check($status === 503, 'Configuration inside the web root is rejected.');
  } finally {
    if (is_link($base . '/cms-config.php') || is_file($base . '/cms-config.php')) unlink($base . '/cms-config.php');
    rename($base . '/cms-config.disabled', $base . '/cms-config.php');
  }
  [$status, $body] = request($url . '?api=site', $session);
  $boot = json_decode($body, true, 512, JSON_THROW_ON_ERROR);
  check($status === 200 && !empty($boot['isSuper']) && !empty($boot['storageRevision']), 'Super Admin boot includes revision.');
  check(($boot['data']['hero']['lpcmsSlide']['image'] ?? '') === '/assets/img/preview-hero-lpcms-v2.svg', 'Existing data without the LPCMS slide receives its new default.');
  $revision = $boot['storageRevision'];
  $data = $boot['data'];
  $submission = ['name' => 'Fixture', 'email' => 'sender@example.test', 'service' => 'Website development', 'message' => 'Test request'];
  [$status, $body] = request($url . '?api=form', '', $submission);
  check($status === 502 && empty(json_decode($body, true)['ok']), 'Undelivered and unsaved submissions return an error.');
  $data['settings']['forms']['storeSubmissions'] = true;
  $data['blog']['items'][] = ['slug' => 'fixture-post', 'title' => 'Fixture post'];
  [$status, $body] = request($url . '?api=save', $session, $data, $csrf, $revision);
  $saved = json_decode($body, true, 512, JSON_THROW_ON_ERROR);
  check($status === 200 && !empty($saved['ok']) && $saved['storageRevision'] !== $revision, 'Admin hybrid save succeeds and returns a new revision.');
  [$status, $body] = request($url . '?api=form', '', $submission);
  check($status === 200 && !empty(json_decode($body, true)['ok']), 'A saved submission is acknowledged when mail fails.');
  [$status, $body] = request($url . '?api=site', $session);
  $afterForm = json_decode($body, true, 512, JSON_THROW_ON_ERROR);
  check(($afterForm['data']['settings']['forms']['submissions'][0]['service'] ?? '') === 'Website development', 'The selected service is saved with the request.');
  $submission['service'] = str_repeat('Ā', 201);
  [$status] = request($url . '?api=form', '', $submission);
  check($status === 200, 'A long multibyte service name can be submitted.');
  [$status, $body] = request($url . '?api=site', $session);
  $afterForm = json_decode($body, true, 512, JSON_THROW_ON_ERROR);
  check(($afterForm['data']['settings']['forms']['submissions'][1]['service'] ?? '') === str_repeat('Ā', 200), 'Service names are truncated without breaking UTF-8.');
  check(is_file($base . '/private/content.sqlite'), 'New blog record is persisted in private SQLite.');
  [$status] = request($url . '?api=save', $session, $data, $csrf, $revision);
  check($status === 409, 'Stale admin save is rejected.');
  [$status, $body] = request($url . '?api=site');
  $public = json_decode($body, true, 512, JSON_THROW_ON_ERROR);
  check($status === 200 && ($public['data']['blog']['items'][count($public['data']['blog']['items']) - 1]['slug'] ?? '') === 'fixture-post', 'Public site reads the new document.');
  [$status] = request($url . '?admin=storage');
  check($status === 403, 'Anonymous manager access is denied.');
  [$status, $body] = request($url . '?admin=storage', $session);
  check($status === 200 && str_contains($body, 'Database manager'), 'Verified Super Admin can open manager on loopback.');
  check(!str_contains($body, 'name="admin_password"'), 'Root setup does not ask for the Super Admin password again.');
  $rootPassword = 'fixture root password 123';
  $fields = ['action' => 'setup', 'csrf' => 'wrong', 'password' => $rootPassword, 'confirmation' => $rootPassword];
  form_request($url . '?admin=storage', $session, $fields);
  check(!is_file($base . '/private/root.json'), 'Root setup rejects an invalid CSRF token.');
  $fields['csrf'] = $csrf;
  $fields['confirmation'] = 'mismatched fixture password';
  form_request($url . '?admin=storage', $session, $fields);
  check(!is_file($base . '/private/root.json'), 'Root setup rejects mismatched passwords.');
  $fields['confirmation'] = $rootPassword;
  [$status] = form_request($url . '?admin=storage', $session, $fields);
  check($status === 303 && is_file($base . '/private/root.json'), 'Verified Super Admin can create a root password without re-entering the admin password.');
  form_request($url . '?admin=storage', $session, ['action' => 'lock', 'csrf' => $csrf]);
  [$status, $body] = request($url . '?admin=storage', $session);
  check($status === 200 && str_contains($body, 'name="password"') && !str_contains($body, 'name="admin_password"'), 'Locked manager asks only for the root password.');
  form_request($url . '?admin=storage', $session, ['action' => 'unlock', 'csrf' => $csrf, 'password' => 'incorrect fixture password']);
  [$status, $body] = request($url . '?admin=storage', $session);
  check(!str_contains($body, 'Browse documents'), 'Incorrect root password does not unlock the manager.');
  [$status] = form_request($url . '?admin=storage', $session, ['action' => 'unlock', 'csrf' => $csrf, 'password' => $rootPassword]);
  check($status === 303, 'Correct root password unlocks the manager.');
  [$status, $body] = request($url . '?admin=storage', $session);
  check($status === 200 && str_contains($body, 'Browse documents'), 'Unlocked manager is available.');
  echo "Admin hybrid save, conflict, public read and manager access passed.\n";
} finally {
  proc_terminate($server);
  proc_close($server);
  remove_dir($base);
}
