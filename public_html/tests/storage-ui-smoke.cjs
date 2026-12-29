const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('lpcms-admin-v68.js', 'utf8');
const start = source.indexOf('    function StorageTab({api})');
const end = source.indexOf('    function Field(', start);
assert.ok(start !== -1 && end !== -1);
const h = (type, props, ...children) => ({type, props: props || {}, children});
const context = {h, URL, window: {location: {href: 'http://dp.localhost/lv/'}}};
vm.runInNewContext(source.slice(start, end), context);
const api = {lang: 'lv', boot: {storageHttpsPort: 8443}, t: value => value};
const link = () => context.StorageTab({api}).children.find(child => child.type === 'a').props.href;

assert.equal(link(), 'https://dp.localhost:8443/lv/?admin=storage&lang=lv');
api.boot.storageHttpsPort = 9443;
assert.equal(link(), 'https://dp.localhost:9443/lv/?admin=storage&lang=lv');
api.boot.storageHttpsPort = 443;
assert.equal(link(), 'https://dp.localhost/lv/?admin=storage&lang=lv');
context.window.location.href = 'https://example.test/';
assert.equal(link(), 'https://example.test/?admin=storage&lang=lv');
context.window.location.href = 'http://example.test/';
assert.equal(link(), 'http://example.test/?admin=storage&lang=lv');
console.log('Database manager links respect local HTTPS port and production URLs.');
