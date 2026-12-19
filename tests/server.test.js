import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const PROJECT_ROOT = fileURLToPath(new URL('../', import.meta.url));
const SERVER_SCRIPT = path.join(PROJECT_ROOT, 'src/server.js');
const TEMPORARY_ROOT = '/tmp/opencode';
const CONFIG_VARIABLES = ['PORT', 'MONGODB_URI', 'NODE_ENV'];
const PROCESS_TIMEOUT_MS = 5000;

function createChildEnvironment(overrides = {}) {
  const environment = { ...process.env };

  for (const variable of CONFIG_VARIABLES) {
    delete environment[variable];
  }

  for (const [variable, value] of Object.entries(overrides)) {
    if (value === undefined) {
      delete environment[variable];
    } else {
      environment[variable] = String(value);
    }
  }

  return environment;
}

async function createTemporaryDirectory(t) {
  await mkdir(TEMPORARY_ROOT, { recursive: true });
  const directory = await mkdtemp(
    path.join(TEMPORARY_ROOT, 'shipnow-server-test-'),
  );

  t.after(async () => {
    await rm(directory, { recursive: true, force: true });
  });

  return directory;
}

function runServer({ cwd, environment }) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [SERVER_SCRIPT], {
      cwd,
      env: createChildEnvironment(environment),
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';
    let timedOut = false;

    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });

    const timeout = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, PROCESS_TIMEOUT_MS);

    child.on('error', (error) => {
      clearTimeout(timeout);
      reject(error);
    });
    child.on('close', (code, signal) => {
      clearTimeout(timeout);
      resolve({ code, signal, stdout, stderr, timedOut });
    });
  });
}

function assertNoListenLog(output) {
  assert.doesNotMatch(output, /\blistening\b/i);
  assert.doesNotMatch(output, /escuchando/i);
  assert.doesNotMatch(output, /server (?:is )?(?:running|started|listening)/i);
  assert.doesNotMatch(output, /servidor(?:es)? (?:en|escuchando|arrancado|iniciado)/i);
  assert.doesNotMatch(output, /\bapp\.listen\b/i);
}

test('server exits before listening when MONGODB_URI is missing', async (t) => {
  const cwd = await createTemporaryDirectory(t);
  const result = await runServer({
    cwd,
    environment: {
      PORT: '3000',
      NODE_ENV: 'test',
    },
  });
  const output = `${result.stdout}\n${result.stderr}`;

  assert.equal(
    result.timedOut,
    false,
    `Server did not exit within ${PROCESS_TIMEOUT_MS}ms.\nstdout:\n${result.stdout}\nstderr:\n${result.stderr}`,
  );
  assert.notEqual(result.code, 0);
  assert.match(output, /MONGODB_URI/);
  assertNoListenLog(output);
});

test('server exits before listening when the database connection fails', async (t) => {
  const cwd = await createTemporaryDirectory(t);
  const result = await runServer({
    cwd,
    environment: {
      PORT: '3001',
      MONGODB_URI:
        'mongodb://127.0.0.1:1/shipnow?serverSelectionTimeoutMS=50',
      NODE_ENV: 'test',
    },
  });
  const output = `${result.stdout}\n${result.stderr}`;

  assert.equal(
    result.timedOut,
    false,
    `Server did not exit within ${PROCESS_TIMEOUT_MS}ms.\nstdout:\n${result.stdout}\nstderr:\n${result.stderr}`,
  );
  assert.notEqual(result.code, 0);
  assert.match(output, /(?:mongo(?:db)?|connect|conex)/i);
  assertNoListenLog(output);
});
