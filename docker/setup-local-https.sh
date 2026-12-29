#!/bin/sh
set -eu
umask 077

root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
host=${1:-dp.localhost}
case "$host" in
  localhost|*.localhost) ;;
  *) echo "Use localhost or a .localhost hostname." >&2; exit 1 ;;
esac
case "$host" in
  *[!a-zA-Z0-9.-]*|.*|*..*|*.) echo "Invalid hostname." >&2; exit 1 ;;
esac
ca="$root/.lpcms-local-ca"
tls="$root/.lpcms-local-tls"
if [ -e "$ca" ] || [ -e "$tls" ]; then
  echo "Local certificate directories already exist; do not overwrite the trusted CA." >&2
  exit 1
fi
mkdir -m 700 "$ca" "$tls"
openssl req -x509 -newkey rsa:3072 -sha256 -nodes -days 1825 \
  -keyout "$ca/ca.key" -out "$ca/ca.crt" -subj "/CN=DigitalPulse Local Development CA" \
  -addext "basicConstraints=critical,CA:TRUE,pathlen:0" \
  -addext "keyUsage=critical,keyCertSign,cRLSign"
openssl req -new -newkey rsa:3072 -sha256 -nodes \
  -keyout "$tls/server.key" -out "$tls/server.csr" -subj "/CN=$host"
printf 'basicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\nsubjectAltName=DNS:%s,DNS:localhost,IP:127.0.0.1\n' "$host" > "$tls/server.ext"
openssl x509 -req -sha256 -days 397 -in "$tls/server.csr" \
  -CA "$ca/ca.crt" -CAkey "$ca/ca.key" -CAcreateserial \
  -extfile "$tls/server.ext" -out "$tls/server.crt"
rm "$tls/server.csr" "$tls/server.ext"
echo "Local certificate created for $host. Trust only $ca/ca.crt on your own development machine."
