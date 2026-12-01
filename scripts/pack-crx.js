#!/usr/bin/env node

import { spawnSync } from 'node:child_process';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const packageDir = path.join(rootDir, 'packages');
const crx3Bin = path.join(rootDir, 'node_modules', 'crx3', 'bin', 'crx3.js');

function run(command, args, cwd = rootDir) {
  const result = spawnSync(command, args, {
    cwd,
    encoding: 'utf8',
    stdio: 'inherit',
  });

  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(' ')} failed`);
  }
}

async function packCrx() {
  run(process.execPath, ['scripts/build.js']);

  const manifest = JSON.parse(await readFile(path.join(distDir, 'manifest.json'), 'utf8'));
  const version = manifest.version || '0.0.0';
  await mkdir(packageDir, { recursive: true });

  const keyPath = process.env.CRX_KEY_PATH
    ? path.resolve(process.env.CRX_KEY_PATH)
    : path.join(rootDir, 'keys', 'extension.pem');
  if (!process.env.CRX_KEY_PATH) {
    await mkdir(path.dirname(keyPath), { recursive: true });
  }

  const crxPath = path.join(packageDir, `open-download-${version}.crx`);
  run(process.execPath, [crx3Bin, '-p', keyPath, '-o', crxPath, distDir]);

  console.log(`Packed CRX3 extension to ${path.relative(rootDir, crxPath)}`);
  console.log(`Signing key: ${path.relative(rootDir, keyPath)}`);
}

packCrx().catch(error => {
  console.error(error.message);
  process.exit(1);
});
