import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const command = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const children = ['backend', 'frontend'].map(directory => spawn(command, ['run', 'dev'], {
  cwd: `${root}/${directory}`, stdio: 'inherit', shell: process.platform === 'win32',
}));
let closing = false;
function close(code = 0) {
  if (closing) return;
  closing = true;
  for (const child of children) {
    if (process.platform === 'win32') spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], { stdio: 'ignore' });
    else child.kill('SIGTERM');
  }
  process.exitCode = code;
}
children.forEach(child => child.once('exit', code => close(code || 0)));
process.on('SIGINT', () => close());
process.on('SIGTERM', () => close());
