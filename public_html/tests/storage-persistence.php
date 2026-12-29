<?php
$dir = getenv('LPCMS_PERSISTENCE_FIXTURE');
if (!$dir || !is_dir($dir)) throw new RuntimeException('An isolated fixture directory is required.');
$_SERVER['DOCUMENT_ROOT'] = $dir . '/web';
putenv('LPCMS_STORAGE_DIR=' . $dir . '/private');
define('DATA_FILE', $dir . '/web/data.json');
define('CMS_VERSION', 'test');
function cms_default_data(): array { return ['blog' => ['items' => []], 'products' => ['items' => [], 'categories' => []], 'settings' => ['forms' => ['submissions' => []], 'abandonedCart' => ['carts' => []]]]; }
require dirname(__DIR__) . '/lpcms-storage.php';
if (($argv[1] ?? '') === 'write') {
  $data = cms_storage_load();
  $data['blog']['items'][] = ['slug' => 'restart-test', 'title' => 'Persistent'];
  if (!cms_storage_save($data)) throw new RuntimeException('Could not write fixture.');
  echo "Fixture written.\n";
} elseif (($argv[1] ?? '') === 'read') {
  $data = cms_storage_load();
  if (($data['blog']['items'][0]['slug'] ?? '') !== 'restart-test') throw new RuntimeException('Persisted document was not found.');
  if (!is_file($dir . '/private/content.sqlite')) throw new RuntimeException('Private SQLite database is missing.');
  echo "Fixture survived restart.\n";
} else {
  throw new RuntimeException('Use write or read.');
}
