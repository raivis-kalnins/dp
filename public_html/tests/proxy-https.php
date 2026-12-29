<?php
require dirname(__DIR__) . '/lpcms-proxy.php';
function check_proxy(bool $expected, string $message): void {
  if (cms_request_is_https() !== $expected) throw new RuntimeException($message);
}
$_SERVER = ['REMOTE_ADDR' => '127.0.0.1', 'SERVER_PORT' => '80', 'HTTP_X_FORWARDED_PROTO' => 'https'];
putenv('LPCMS_TRUSTED_PROXY_HOST');
check_proxy(false, 'A forwarded header is ignored unless a proxy is configured.');
putenv('LPCMS_TRUSTED_PROXY_HOST=127.0.0.1');
check_proxy(true, 'HTTPS is recognized from the trusted proxy.');
$_SERVER['REMOTE_ADDR'] = '127.0.0.2';
check_proxy(false, 'An untrusted address cannot assert HTTPS.');
$_SERVER['REMOTE_ADDR'] = '127.0.0.1';
$_SERVER['HTTP_X_FORWARDED_PROTO'] = 'http';
check_proxy(false, 'HTTP from the trusted proxy remains HTTP.');
$_SERVER = ['HTTPS' => 'on'];
check_proxy(true, 'Direct HTTPS remains supported.');
echo "Trusted proxy HTTPS checks passed.\n";
