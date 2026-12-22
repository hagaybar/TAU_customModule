/**
 * Refuses a build when node_modules does not hold the versions package-lock.json names (issue #165).
 *
 * Switching branches changes the lockfile but not node_modules. In December 2026 work on
 * upgrade/angular-20 left Angular 20 installed, and two live packages were then built from
 * Angular 19 source with Angular 20 inside. Nothing noticed.
 *
 * Checks the packages this project depends on directly, dev tools included.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export function findMismatches(root) {
  const { packages } = JSON.parse(fs.readFileSync(path.join(root, 'package-lock.json'), 'utf8'));
  if (!packages?.['']) throw new Error('package-lock.json has no package list; cannot check the installed versions.');
  const { dependencies = {}, devDependencies = {}, optionalDependencies = {} } = packages[''];
  const mismatches = [];
  for (const name of Object.keys({ ...dependencies, ...devDependencies, ...optionalDependencies })) {
    const locked = packages[`node_modules/${name}`]?.version ?? null;
    const file = path.join(root, 'node_modules', name, 'package.json');
    const installed = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')).version : null;
    if (installed === null && name in optionalDependencies) continue;
    if (installed !== locked) mismatches.push({ name, locked, installed });
  }
  return mismatches;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const mismatches = findMismatches(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
    if (mismatches.length) {
      const lines = mismatches.map(m => `  ${m.name}: installed ${m.installed ?? 'nothing'}, this branch needs ${m.locked ?? 'an entry in package-lock.json'}`);
      throw new Error(`Build stopped: node_modules does not match package-lock.json.\n${lines.join('\n')}\nRun "npm ci", then build again.`);
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
