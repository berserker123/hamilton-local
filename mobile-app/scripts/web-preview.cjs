// Starts the Expo web dev server from this folder (for preview tools that can't set a working directory).
const { spawn } = require('node:child_process');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const port = process.env.PORT || '8091';
const child = spawn(process.execPath, [path.join(root, 'node_modules/expo/bin/cli'), 'start', '--web', '--port', port], { cwd: root, stdio: 'inherit', env: { ...process.env, CI: '1' } });
child.on('exit', code => process.exit(code ?? 0));
