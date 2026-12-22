import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { findMismatches } from '../check-installed-deps.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** A throwaway project: `locked` goes in the lockfile, `installed` in node_modules. */
function project(t, { locked, installed, optional = {} }) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'tau-deps-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const packages = { '': { dependencies: locked, optionalDependencies: optional } };
  for (const [name, version] of Object.entries({ ...locked, ...optional })) packages[`node_modules/${name}`] = { version };
  fs.writeFileSync(path.join(root, 'package-lock.json'), JSON.stringify({ lockfileVersion: 3, packages }));
  for (const [name, version] of Object.entries(installed)) {
    const dir = path.join(root, 'node_modules', name);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name, version }));
  }
  fs.mkdirSync(path.join(root, 'scripts'));
  fs.copyFileSync(path.join(REPO, 'scripts/check-installed-deps.mjs'), path.join(root, 'scripts/check-installed-deps.mjs'));
  return root;
}
const run = root => spawnSync(process.execPath, [path.join(root, 'scripts/check-installed-deps.mjs')], { encoding: 'utf8' });

test('matching versions pass', t => {
  const root = project(t, { locked: { '@angular/core': '19.2.25' }, installed: { '@angular/core': '19.2.25' } });
  assert.deepEqual(findMismatches(root), []);
  assert.equal(run(root).status, 0);
});

test('issue #165: Angular 20 left installed while the lockfile says 19 stops the build', t => {
  const root = project(t, { locked: { '@angular/core': '19.2.25', rxjs: '7.8.1' }, installed: { '@angular/core': '20.3.30', rxjs: '7.8.1' } });
  assert.deepEqual(findMismatches(root), [{ name: '@angular/core', locked: '19.2.25', installed: '20.3.30' }]);
  const { status, stderr } = run(root);
  assert.equal(status, 1);
  assert.match(stderr, /@angular\/core/);
  assert.match(stderr, /npm ci/);
});

test('a missing package stops the build', t => {
  const root = project(t, { locked: { '@angular/core': '19.2.25' }, installed: {} });
  assert.deepEqual(findMismatches(root), [{ name: '@angular/core', locked: '19.2.25', installed: null }]);
});

test('an optional package that is not installed is fine', t => {
  const root = project(t, { locked: {}, optional: { fsevents: '2.3.3' }, installed: {} });
  assert.deepEqual(findMismatches(root), []);
});

test('an unreadable lockfile stops the build instead of passing', t => {
  const root = project(t, { locked: {}, installed: {} });
  fs.writeFileSync(path.join(root, 'package-lock.json'), '{}');
  assert.equal(run(root).status, 1);
});

test('the build runs this check first', () => {
  const { scripts } = JSON.parse(fs.readFileSync(path.join(REPO, 'package.json'), 'utf8'));
  assert.match(scripts.prebuild, /^node scripts\/check-installed-deps\.mjs && /);
});
