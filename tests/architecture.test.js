import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const PROJECT_ROOT = fileURLToPath(new URL('../', import.meta.url));
const SRC_ROOT = path.join(PROJECT_ROOT, 'src');

async function listFilesRecursively(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries.sort((left, right) => left.name.localeCompare(right.name))) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listFilesRecursively(fullPath)));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }

  return files;
}

async function readSourceFile(relativePath) {
  return readFile(path.join(SRC_ROOT, relativePath), 'utf8');
}

function projectPath(filePath) {
  return path.relative(PROJECT_ROOT, filePath).split(path.sep).join('/');
}

function countMatches(text, pattern) {
  return [...text.matchAll(pattern)].length;
}

function assertDoesNotReference(text, forbiddenTerms, filePath) {
  for (const [term, pattern] of forbiddenTerms) {
    assert.doesNotMatch(
      text,
      pattern,
      `${projectPath(filePath)} must not reference ${term}`,
    );
  }
}

test('has the required source directories', async () => {
  const requiredDirectories = [
    'controllers',
    'services',
    'repositories',
    'models',
    'routes',
    'config',
    'constants',
  ];

  for (const directory of requiredDirectories) {
    const stats = await stat(path.join(SRC_ROOT, directory));
    assert.equal(stats.isDirectory(), true, `src/${directory} must be a directory`);
  }
});

test('reads process.env only in env.config.js', async () => {
  const files = await listFilesRecursively(SRC_ROOT);
  const envConfigPath = path.join(SRC_ROOT, 'config', 'env.config.js');
  let foundEnvConfig = false;

  for (const filePath of files) {
    const text = await readFile(filePath, 'utf8');
    if (filePath === envConfigPath) {
      foundEnvConfig = true;
      assert.match(text, /process\.env/);
    } else {
      assert.doesNotMatch(
        text,
        /process\.env/,
        `${projectPath(filePath)} must not reference process.env`,
      );
    }
  }

  assert.equal(foundEnvConfig, true);

  const configIndex = await readSourceFile(path.join('config', 'index.js'));
  assert.doesNotMatch(configIndex, /process\.env/);
  assert.doesNotMatch(configIndex, /dotenv/);
});

test('keeps controllers, services, and repositories within their layer boundaries', async () => {
  const controllerFiles = [
    path.join('controllers', 'productController.js'),
    path.join('controllers', 'userController.js'),
  ];
  const serviceFiles = [
    path.join('services', 'productService.js'),
    path.join('services', 'userService.js'),
  ];
  const repositoryFiles = [
    path.join('repositories', 'productRepository.js'),
    path.join('repositories', 'userRepository.js'),
  ];

  const controllerForbiddenTerms = [
    ['mongoose', /\bmongoose\b/i],
    ['repositories', /\brepositories\b/i],
    ['models', /\bmodels\b/i],
  ];
  const serviceForbiddenTerms = [
    ['mongoose', /\bmongoose\b/i],
    ['models', /\bmodels\b/i],
    ['controllers', /\bcontrollers\b/i],
    ['express', /\bexpress\b/i],
  ];
  const repositoryForbiddenTerms = [
    ['services', /\bservices\b/i],
    ['controllers', /\bcontrollers\b/i],
    ['express', /\bexpress\b/i],
    ['process.env', /process\.env/],
  ];

  for (const relativePath of controllerFiles) {
    const filePath = path.join(SRC_ROOT, relativePath);
    assertDoesNotReference(await readFile(filePath, 'utf8'), controllerForbiddenTerms, filePath);
  }

  for (const relativePath of serviceFiles) {
    const filePath = path.join(SRC_ROOT, relativePath);
    assertDoesNotReference(await readFile(filePath, 'utf8'), serviceForbiddenTerms, filePath);
  }

  for (const relativePath of repositoryFiles) {
    const filePath = path.join(SRC_ROOT, relativePath);
    assertDoesNotReference(await readFile(filePath, 'utf8'), repositoryForbiddenTerms, filePath);
  }
});

test('keeps route files limited to exactly five route registrations', async () => {
  const routeFiles = [
    path.join('routes', 'productRoutes.js'),
    path.join('routes', 'userRoutes.js'),
  ];
  const forbiddenTerms = [
    ['mongoose', /\bmongoose\b/i],
    ['services', /\bservices\b/i],
    ['repositories', /\brepositories\b/i],
    ['models', /\bmodels\b/i],
    ['process.env', /process\.env/],
    ['router.use', /\brouter\s*\.\s*use\s*\(/],
  ];

  for (const relativePath of routeFiles) {
    const filePath = path.join(SRC_ROOT, relativePath);
    const text = await readFile(filePath, 'utf8');
    assertDoesNotReference(text, forbiddenTerms, filePath);

    const routeCounts = {
      get: countMatches(text, /\brouter\s*\.\s*get\s*\(/g),
      post: countMatches(text, /\brouter\s*\.\s*post\s*\(/g),
      patch: countMatches(text, /\brouter\s*\.\s*patch\s*\(/g),
      delete: countMatches(text, /\brouter\s*\.\s*delete\s*\(/g),
    };

    assert.equal(routeCounts.get, 2, `${projectPath(filePath)} must define two GET routes`);
    assert.equal(routeCounts.post, 1, `${projectPath(filePath)} must define one POST route`);
    assert.equal(routeCounts.patch, 1, `${projectPath(filePath)} must define one PATCH route`);
    assert.equal(routeCounts.delete, 1, `${projectPath(filePath)} must define one DELETE route`);
    assert.equal(
      Object.values(routeCounts).reduce((total, count) => total + count, 0),
      5,
      `${projectPath(filePath)} must define exactly five routes`,
    );
  }
});

test('keeps models independent from HTTP and application layers', async () => {
  const modelFiles = [
    path.join('models', 'Product.js'),
    path.join('models', 'User.js'),
  ];
  const forbiddenTerms = [
    ['express', /\bexpress\b/i],
    ['controllers', /\bcontrollers\b/i],
    ['services', /\bservices\b/i],
    ['repositories', /\brepositories\b/i],
    ['process.env', /process\.env/],
  ];

  for (const relativePath of modelFiles) {
    const filePath = path.join(SRC_ROOT, relativePath);
    assertDoesNotReference(await readFile(filePath, 'utf8'), forbiddenTerms, filePath);
  }
});

test('uses domain constants instead of loose role and status literals', async () => {
  const serviceAndModelFiles = [
    ...(await listFilesRecursively(path.join(SRC_ROOT, 'services'))),
    ...(await listFilesRecursively(path.join(SRC_ROOT, 'models'))),
  ];

  for (const filePath of serviceAndModelFiles) {
    const text = await readFile(filePath, 'utf8');
    assert.doesNotMatch(
      text,
      /['"]?role['"]?\s*:\s*['"](?:ADMIN|USER)['"]/i,
      `${projectPath(filePath)} must not assign role literals`,
    );
    assert.doesNotMatch(
      text,
      /['"]?status['"]?\s*:\s*['"](?:AVAILABLE|OUT_OF_STOCK)['"]/i,
      `${projectPath(filePath)} must not assign status literals`,
    );
  }

  const requiredConstantImports = [
    [path.join('models', 'User.js'), 'ROLES'],
    [path.join('services', 'userService.js'), 'ROLES'],
    [path.join('models', 'Product.js'), 'PRODUCT_STATUS'],
    [path.join('services', 'productService.js'), 'PRODUCT_STATUS'],
  ];

  for (const [relativePath, constantName] of requiredConstantImports) {
    const text = await readSourceFile(relativePath);
    const importPattern = new RegExp(
      `import\\s*\\{[^}]*\\b${constantName}\\b[^}]*\\}\\s*from\\s*['"][^'"]*constants(?:\\/index\\.js)?['"]`,
    );
    assert.match(
      text,
      importPattern,
      `${relativePath} must import ${constantName} from constants`,
    );
  }
});

test('keeps environment examples and ignored files correct', async () => {
  const envExample = await readFile(path.join(PROJECT_ROOT, '.env.example'), 'utf8');
  const entries = envExample
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'))
    .map((line) => {
      const match = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/.exec(line);
      assert.ok(match, `Invalid .env.example entry: ${line}`);
      return { key: match[1], value: match[2] };
    });

  assert.deepEqual(
    entries.map((entry) => entry.key).sort(),
    ['MONGODB_URI', 'NODE_ENV', 'PORT'],
  );
  assert.equal(
    entries.find((entry) => entry.key === 'MONGODB_URI').value,
    '',
  );

  const gitignore = await readFile(path.join(PROJECT_ROOT, '.gitignore'), 'utf8');
  const gitignoreLines = gitignore
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  assert.ok(gitignoreLines.includes('.env'));
  assert.ok(gitignoreLines.includes('!.env.example'));
});

test('declares the required runtime dependencies and Node test script', async () => {
  const packageJson = JSON.parse(
    await readFile(path.join(PROJECT_ROOT, 'package.json'), 'utf8'),
  );

  for (const dependency of ['express', 'mongoose', 'dotenv']) {
    assert.ok(
      packageJson.dependencies?.[dependency],
      `package.json must declare the ${dependency} dependency`,
    );
  }

  assert.equal(packageJson.scripts?.test, 'node --test');

  const installedDependencies = {
    ...packageJson.dependencies,
    ...packageJson.devDependencies,
    ...packageJson.optionalDependencies,
  };

  for (const forbiddenDependency of ['supertest', 'jest', 'vitest']) {
    assert.equal(
      installedDependencies[forbiddenDependency],
      undefined,
      `package.json must not declare ${forbiddenDependency}`,
    );
  }
});
