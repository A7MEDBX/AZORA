#!/usr/bin/env node
/**
 * Cross-platform workspace dev runner (Windows PowerShell, macOS, Linux).
 * Starts vibes-of-egypt-api (4000), vibes-of-egypt-web (3000), and vibes-of-egypt-admin (5174).
 */
import { spawn } from 'node:child_process';

const isWindows = process.platform === 'win32';
const npmBin = isWindows ? 'npm.cmd' : 'npm';

const services = [
  { name: 'api', prefix: 'vibes-of-egypt-api' },
  { name: 'web', prefix: 'vibes-of-egypt-web' },
  { name: 'admin', prefix: 'vibes-of-egypt-admin' },
];

const children = services.map(({ name, prefix }) => {
  const child = spawn(npmBin, ['--prefix', prefix, 'run', 'dev'], {
    stdio: 'inherit',
    shell: isWindows,
  });

  child.on('exit', (code) => {
    if (code !== null && code !== 0) {
      console.error(`[dev:${name}] exited with code ${code}`);
    }
  });

  return child;
});

function shutdownAll() {
  for (const child of children) {
    if (!child.killed) {
      child.kill('SIGINT');
    }
  }
  process.exit(0);
}

process.on('SIGINT', shutdownAll);
process.on('SIGTERM', shutdownAll);
