import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PROJECT_ROOT = fileURLToPath(new URL('../', import.meta.url));
const ENV_CONFIG_MODULE_URL = pathToFileURL(
  path.join(PROJECT_ROOT, 'src/config/env.config.js'),
).href;
const CONFIG_INDEX_MODULE_URL = pathToFileURL(
  path.join(PROJECT_ROOT, 'src/config/index.js'),
).href;
const CONFIG_VARIABLES = ['PORT', 'MONGODB_URI', 'NODE_ENV'];
const TEMPORARY_ROOT = '/tmp/opencode';
const RESULT_MARKER = '__SHIPNOW_CONFIG_RESULT__';

const VALID_ENVIRONMENT = {
  PORT: '3000',
  MONGODB_URI: 'mongodb://localhost:27017/shipnow',
  NODE_ENV: 'development',
};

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

function createImportScript(moduleUrl) {
  return `
const { config } = await import(${JSON.stringify(moduleUrl)});
const result = {
  configType: typeof config,
  port: config.port,
  portType: typeof config.port,
  mongodbUri: config.mongodbUri,
  mongodbUriType: typeof config.mongodbUri,
  nodeEnv: config.nodeEnv,
  nodeEnvType: typeof config.nodeEnv,
};
process.stdout.write(${JSON.stringify(RESULT_MARKER)} + JSON.stringify(result));
`;
}

function importConfigInSubprocess({
  moduleUrl = ENV_CONFIG_MODULE_URL,
  environment = {},
  cwd,
}) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      process.execPath,
      ['--input-type=module', '--eval', createImportScript(moduleUrl)],
      {
        cwd,
        env: createChildEnvironment(environment),
        stdio: ['ignore', 'pipe', 'pipe'],
      },
    );

    let stdout = '';
    let stderr = '';

    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    child.on('error', reject);
    child.on('close', (code, signal) => {
      resolve({ code, signal, stdout, stderr });
    });
  });
}

async function createTemporaryDirectory(t) {
  await mkdir(TEMPORARY_ROOT, { recursive: true });
  const directory = await mkdtemp(
    path.join(TEMPORARY_ROOT, 'shipnow-config-test-'),
  );

  t.after(async () => {
    await rm(directory, { recursive: true, force: true });
  });

  return directory;
}

async function importConfigSuccessfully(options) {
  const result = await importConfigInSubprocess(options);

  assert.equal(
    result.code,
    0,
    `Expected the config import to succeed.\nstdout:\n${result.stdout}\nstderr:\n${result.stderr}`,
  );

  const markerIndex = result.stdout.lastIndexOf(RESULT_MARKER);
  assert.notEqual(
    markerIndex,
    -1,
    `Expected the subprocess to return the config result.\nstdout:\n${result.stdout}\nstderr:\n${result.stderr}`,
  );

  return JSON.parse(result.stdout.slice(markerIndex + RESULT_MARKER.length));
}

async function assertImportFailsAndNames(options, variable) {
  const result = await importConfigInSubprocess(options);
  const output = `${result.stdout}\n${result.stderr}`;

  assert.ok(
    typeof result.code === 'number' && result.code !== 0,
    `Expected the config import to exit with a non-zero code.\n${output}`,
  );
  assert.match(output, new RegExp(`\\b${variable}\\b`));
}

test('loads valid configuration from process environment variables', async (t) => {
  const cwd = await createTemporaryDirectory(t);
  const result = await importConfigSuccessfully({
    cwd,
    environment: VALID_ENVIRONMENT,
  });

  assert.deepEqual(result, {
    configType: 'object',
    port: 3000,
    portType: 'number',
    mongodbUri: 'mongodb://localhost:27017/shipnow',
    mongodbUriType: 'string',
    nodeEnv: 'development',
    nodeEnvType: 'string',
  });
});

test('re-exports the configuration through src/config/index.js', async (t) => {
  const cwd = await createTemporaryDirectory(t);
  const result = await importConfigSuccessfully({
    moduleUrl: CONFIG_INDEX_MODULE_URL,
    cwd,
    environment: VALID_ENVIRONMENT,
  });

  assert.equal(result.configType, 'object');
  assert.equal(result.port, 3000);
  assert.equal(result.portType, 'number');
  assert.equal(result.mongodbUri, 'mongodb://localhost:27017/shipnow');
  assert.equal(result.mongodbUriType, 'string');
  assert.equal(result.nodeEnv, 'development');
  assert.equal(result.nodeEnvType, 'string');
});

test('loads configuration values from a temporary .env file', async (t) => {
  const cwd = await createTemporaryDirectory(t);
  await writeFile(
    path.join(cwd, '.env'),
    [
      'PORT=4000',
      'MONGODB_URI=mongodb+srv://user:password@cluster.example/shipnow',
      'NODE_ENV=test',
      '',
    ].join('\n'),
    'utf8',
  );

  const result = await importConfigSuccessfully({ cwd });

  assert.deepEqual(result, {
    configType: 'object',
    port: 4000,
    portType: 'number',
    mongodbUri: 'mongodb+srv://user:password@cluster.example/shipnow',
    mongodbUriType: 'string',
    nodeEnv: 'test',
    nodeEnvType: 'string',
  });
});

for (const variable of CONFIG_VARIABLES) {
  test(`fails to import configuration when ${variable} is missing`, async (t) => {
    const cwd = await createTemporaryDirectory(t);
    const environment = { ...VALID_ENVIRONMENT };
    delete environment[variable];

    await assertImportFailsAndNames({ cwd, environment }, variable);
  });
}

test('fails to import configuration when PORT is not numeric', async (t) => {
  const cwd = await createTemporaryDirectory(t);

  await assertImportFailsAndNames(
    { cwd, environment: { ...VALID_ENVIRONMENT, PORT: 'not-a-number' } },
    'PORT',
  );
});

test('fails to import configuration when PORT is below the valid range', async (t) => {
  const cwd = await createTemporaryDirectory(t);

  await assertImportFailsAndNames(
    { cwd, environment: { ...VALID_ENVIRONMENT, PORT: '0' } },
    'PORT',
  );
});

test('fails to import configuration when PORT is above the valid range', async (t) => {
  const cwd = await createTemporaryDirectory(t);

  await assertImportFailsAndNames(
    { cwd, environment: { ...VALID_ENVIRONMENT, PORT: '65536' } },
    'PORT',
  );
});

test('fails to import configuration when PORT is not an integer', async (t) => {
  const cwd = await createTemporaryDirectory(t);

  await assertImportFailsAndNames(
    { cwd, environment: { ...VALID_ENVIRONMENT, PORT: '3000.5' } },
    'PORT',
  );
});

test('accepts the inclusive PORT boundary values', async (t) => {
  for (const port of ['1', '65535']) {
    const cwd = await createTemporaryDirectory(t);
    const result = await importConfigSuccessfully({
      cwd,
      environment: { ...VALID_ENVIRONMENT, PORT: port },
    });

    assert.equal(result.port, Number(port));
    assert.equal(result.portType, 'number');
  }
});

test('accepts every allowed NODE_ENV value', async (t) => {
  for (const nodeEnv of ['development', 'test', 'production']) {
    const cwd = await createTemporaryDirectory(t);
    const result = await importConfigSuccessfully({
      cwd,
      environment: { ...VALID_ENVIRONMENT, NODE_ENV: nodeEnv },
    });

    assert.equal(result.nodeEnv, nodeEnv);
    assert.equal(result.nodeEnvType, 'string');
  }
});

test('fails to import configuration when NODE_ENV is invalid', async (t) => {
  const cwd = await createTemporaryDirectory(t);

  await assertImportFailsAndNames(
    { cwd, environment: { ...VALID_ENVIRONMENT, NODE_ENV: 'staging' } },
    'NODE_ENV',
  );
});

test('fails to import configuration when MONGODB_URI has an invalid scheme', async (t) => {
  const cwd = await createTemporaryDirectory(t);

  await assertImportFailsAndNames(
    {
      cwd,
      environment: {
        ...VALID_ENVIRONMENT,
        MONGODB_URI: 'http://localhost:27017/shipnow',
      },
    },
    'MONGODB_URI',
  );
});
