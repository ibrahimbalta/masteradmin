import { spawn } from 'node:child_process';
import { createServer } from 'vite';

const isWin = process.platform === 'win32';
const run = (cmd, args, env = {}) =>
  spawn(cmd, args, {
    stdio: 'inherit',
    shell: isWin,
    env: { ...process.env, ...env },
  });

const buildProc = run('node', ['scripts/build-electron.mjs']);
await new Promise((resolve, reject) => {
  buildProc.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`build failed: ${code}`))));
});

const server = await createServer({ configFile: 'vite.config.ts' });
await server.listen();
const address = server.httpServer?.address();
const port = typeof address === 'object' && address ? address.port : 5173;
const devUrl = `http://localhost:${port}`;

const electronProc = run('npx', ['electron', '.'], { VITE_DEV_SERVER_URL: devUrl });
electronProc.on('exit', async (code) => {
  await server.close();
  process.exit(code ?? 0);
});
