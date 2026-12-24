// Every link, picture, style and script on every page leads to a file that is here.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { readInvitations } from '../js/invitations.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const files = readdirSync(root, { recursive: true }).map(String).filter((f) => !/^(\.git|node_modules|vendor|wp-content)([\\/]|$)/.test(f));
const there = (file) => existsSync(file) && (!statSync(file).isDirectory() || existsSync(path.join(file, 'index.html')));

function check(from, link) {
  const address = link.replace(/&amp;|&#038;/g, '&').split(/[?#]/)[0];
  if (!address || /^([a-z]+:|\/\/)/i.test(address)) return;
  assert.ok(!address.startsWith('/'), `${from}: "${link}" must not start with a slash, or it breaks on github.io`);
  assert.ok(there(path.join(root, path.dirname(from), decodeURIComponent(address))), `${from}: there is no "${link}"`);
}

for (const file of files.filter((f) => f.endsWith('.html'))) {
  test(file, () => {
    const html = readFileSync(path.join(root, file), 'utf8').replace(/<script>[\s\S]*?<\/script>/g, '');
    for (const [, link] of html.matchAll(/\s(?:href|src|poster)="([^"]*)"/g)) check(file, link);
    for (const [, list] of html.matchAll(/\ssrcset="([^"]*)"/g)) for (const item of list.split(',')) check(file, item.trim().split(/\s/)[0]);
  });
}

test('the styles', () => {
  for (const file of files.filter((f) => f.endsWith('.css'))) {
    for (const [, link] of readFileSync(path.join(root, file), 'utf8').matchAll(/url\(["']?(?!data:|#)([^"')]+)/g)) check(file, link);
  }
});

test('every invitation is here', () => {
  const lines = readFileSync(path.join(root, 'data/invitations.csv'), 'utf8').trim().split(/\r?\n/).slice(1);
  const invitations = readInvitations(lines.join('\n'));
  assert.equal(invitations.length, lines.length, 'a line is not a month like 2026-12, a comma and a file');
  for (const { file } of invitations) assert.ok(there(path.join(root, file)), `there is no ${file}`);
});
