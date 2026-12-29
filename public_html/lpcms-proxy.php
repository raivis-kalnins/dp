<?php
function cms_request_is_https(): bool {
  if ((!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['SERVER_PORT'] ?? '') == 443)) return true;
  $proxy = trim((string)getenv('LPCMS_TRUSTED_PROXY_HOST'));
  $remote = (string)($_SERVER['REMOTE_ADDR'] ?? '');
  if ($proxy === '' || $remote === '' || strtolower(trim((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? ''))) !== 'https') return false;
  $address = gethostbyname($proxy);
  return filter_var($address, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4) !== false && hash_equals($address, $remote);
}
