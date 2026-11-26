const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const http = require('node:http');

const {
  DEFAULT_HOST,
  DEFAULT_PORT,
  PUBLIC_DIR,
  CONTENT_TYPES,
  getContentType,
  resolvePublicFile,
  createRequestHandler,
  createServer,
  startServer
} = require('../server.js');

function createMockResponse() {
  const headers = {};
  let statusCode = null;
  let body = null;
  let ended = false;

  return {
    setHeader(name, value) {
      headers[name] = value;
    },
    writeHead(code, extraHeaders = {}) {
      statusCode = code;
      Object.assign(headers, extraHeaders);
    },
    end(payload = '') {
      body = payload;
      ended = true;
    },
    get statusCode() {
      return statusCode;
    },
    get headers() {
      return headers;
    },
    get body() {
      return body;
    },
    get ended() {
      return ended;
    }
  };
}

test('getContentType resolve extensões conhecidas e fallback binário', () => {
  assert.equal(getContentType('index.html'), CONTENT_TYPES['.html']);
  assert.equal(getContentType('STYLE.CSS'), CONTENT_TYPES['.css']);
  assert.equal(getContentType('app.js'), CONTENT_TYPES['.js']);
  assert.equal(getContentType('logo.jpg'), CONTENT_TYPES['.jpg']);
  assert.equal(getContentType('arquivo.desconhecido'), 'application/octet-stream');
});

test('resolvePublicFile trata raiz, subcaminhos, querystrings, URLs inválidas e path traversal', () => {
  const rootRes = resolvePublicFile('/');
  assert.equal(rootRes.filePath, path.join(PUBLIC_DIR, 'index.html'));
  assert.equal(rootRes.requestPath, '/');

  const emptyUrlRes = resolvePublicFile('');
  assert.equal(emptyUrlRes.filePath, path.join(PUBLIC_DIR, 'index.html'));

  const queryRes = resolvePublicFile('/style.css?v=123');
  assert.equal(queryRes.filePath, path.join(PUBLIC_DIR, 'style.css'));

  const malformed = resolvePublicFile('/%E0%A4%A');
  assert.deepEqual(malformed, { error: 400, message: 'Requisição inválida' });

  const traversal = resolvePublicFile('/../package.json');
  assert.deepEqual(traversal, { error: 403, message: 'Acesso negado' });
});

test('createRequestHandler retorna 400 para URI malformada e 403 para path traversal', () => {
  const handler = createRequestHandler();

  const res400 = createMockResponse();
  handler({ url: '/%E0%A4%A' }, res400);
  assert.equal(res400.statusCode, 400);
  assert.equal(res400.body, 'Requisição inválida');

  const res403 = createMockResponse();
  handler({ url: '/../server.js' }, res403);
  assert.equal(res403.statusCode, 403);
  assert.equal(res403.body, 'Acesso negado');
});

test('createRequestHandler serve arquivos existentes com status 200 e Content-Type correto', () => {
  const mockFs = {
    stat(_filePath, cb) {
      cb(null, { isDirectory: () => false });
    },
    readFile(_filePath, cb) {
      cb(null, Buffer.from('body { color: #4A2E1B; }'));
    }
  };

  const handler = createRequestHandler({ rootDir: PUBLIC_DIR, fsModule: mockFs });
  const res = createMockResponse();
  handler({ url: '/style.css' }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['Content-Type'], 'text/css; charset=utf-8');
  assert.equal(res.body.toString(), 'body { color: #4A2E1B; }');
});

test('createRequestHandler redireciona diretório sem barra final (302) e resolve index.html com barra final', () => {
  const readTargets = [];
  const mockFs = {
    stat(_filePath, cb) {
      cb(null, { isDirectory: () => true });
    },
    readFile(targetPath, cb) {
      readTargets.push(targetPath);
      cb(null, Buffer.from('<h1>Dir Index</h1>'));
    }
  };

  const handler = createRequestHandler({ rootDir: PUBLIC_DIR, fsModule: mockFs });

  const resRedirect = createMockResponse();
  handler({ url: '/assets' }, resRedirect);
  assert.equal(resRedirect.statusCode, 302);
  assert.equal(resRedirect.headers.Location, '/assets/');

  const resDirIndex = createMockResponse();
  handler({ url: '/assets/' }, resDirIndex);
  assert.equal(resDirIndex.statusCode, 200);
  assert.equal(readTargets[0], path.join(PUBLIC_DIR, 'assets', 'index.html'));
});

test('createRequestHandler retorna 404 quando stat ou readFile falham', () => {
  const mockFs = {
    stat(_filePath, cb) {
      cb(new Error('ENOENT'));
    },
    readFile(_filePath, cb) {
      cb(new Error('ENOENT'));
    }
  };

  const handler = createRequestHandler({ rootDir: PUBLIC_DIR, fsModule: mockFs });
  const res = createMockResponse();
  handler({ url: '/nao-existe.html' }, res);

  assert.equal(res.statusCode, 404);
  assert.equal(res.headers['Content-Type'], 'text/plain; charset=utf-8');
  assert.equal(res.body, 'Página não encontrada');
});

test('createServer cria instância http.Server e startServer aciona listen e logger', () => {
  const realServer = createServer();
  assert.ok(realServer instanceof http.Server);

  const calls = [];
  const fakeServer = {
    listen(port, host, cb) {
      calls.push({ port, host });
      cb();
    }
  };

  const logs = [];
  const started = startServer({
    host: DEFAULT_HOST,
    port: 9091,
    serverFactory: () => fakeServer,
    logger: (msg) => logs.push(msg)
  });

  assert.equal(started, fakeServer);
  assert.deepEqual(calls, [{ port: 9091, host: DEFAULT_HOST }]);
  assert.equal(logs[0], 'Cantinho da Dona Beth disponível em http://localhost:9091');

  // Testa fallback de opções padrão (incluindo PORT via env e fallback DEFAULT_PORT)
  const prevPort = process.env.PORT;
  delete process.env.PORT;
  const defaultCalls = [];
  startServer({
    serverFactory: () => ({
      listen(port, host, cb) {
        defaultCalls.push({ port, host });
        cb();
      }
    }),
    logger: () => {}
  });
  assert.deepEqual(defaultCalls, [{ port: DEFAULT_PORT, host: DEFAULT_HOST }]);

  process.env.PORT = '8123';
  const envCalls = [];
  startServer({
    serverFactory: () => ({
      listen(port, host, cb) {
        envCalls.push({ port, host });
        cb();
      }
    }),
    logger: () => {}
  });
  assert.deepEqual(envCalls, [{ port: 8123, host: DEFAULT_HOST }]);

  if (prevPort === undefined) delete process.env.PORT;
  else process.env.PORT = prevPort;
});

test('startServer funciona com argumentos totalmente padrão usando factory simulada via createServer', () => {
  // Garante cobertura dos defaults internos de startServer quando chamado com objeto vazio
  const origCreateServer = http.createServer;
  const origLog = console.log;
  const logged = [];
  let listened = false;

  http.createServer = () => ({
    listen(_port, _host, cb) {
      listened = true;
      cb();
    }
  });
  console.log = (msg) => logged.push(msg);

  try {
    startServer();
    assert.equal(listened, true);
    assert.equal(logged.length, 1);
  } finally {
    http.createServer = origCreateServer;
    console.log = origLog;
  }
});
