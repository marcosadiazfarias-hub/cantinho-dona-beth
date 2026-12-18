const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const config = require('../public/config.js');
const {
  STORAGE_KEY_SACOLA,
  sanitizarTexto,
  escaparHtml,
  criarCardCatalogoHtml,
  criarItemSacolaHtml,
  criarAplicacao
} = require('../public/app.js');
const {
  PUBLIC_DIR,
  SECURITY_HEADERS,
  resolvePublicFile,
  createRequestHandler
} = require('../server.js');

function createMockResponse() {
  const headers = {};
  let statusCode = null;
  let body = null;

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
    },
    get statusCode() {
      return statusCode;
    },
    get headers() {
      return headers;
    },
    get body() {
      return body;
    }
  };
}

describe('segurança: prevenção de XSS e injeção de código no front-end', () => {
  it('escaparHtml neutraliza tags, eventos inline e aspas em payloads maliciosos', () => {
    const payload = `<img src=x onerror="alert('xss')"><script>fetch('//evil')</script>`;
    const escaped = escaparHtml(payload);

    assert.equal(escaped.includes('<'), false);
    assert.equal(escaped.includes('>'), false);
    assert.equal(escaped.includes('"'), false);
    assert.equal(escaped.includes("'"), false);
  });

  it('criarCardCatalogoHtml e criarItemSacolaHtml escapam payloads injetados em metadados de itens', () => {
    const itemMalicioso = {
      id: `id'-alert(1)-'`,
      tipo: 'produto',
      categoria: `<script>alert(1)</script>`,
      icone: `" onmouseover="alert(1)`,
      nome: `<img src=x onerror=alert(1)>`,
      descricao: `Descrição <svg onload=alert(1)>`,
      prazo: `<b>Hoje</b>`,
      precoRef: 15
    };

    const cardHtml = criarCardCatalogoHtml(itemMalicioso, 0);
    const bagHtml = criarItemSacolaHtml({ ...itemMalicioso, quantidade: 2 });

    for (const html of [cardHtml, bagHtml]) {
      assert.equal(html.includes('<script>'), false);
      assert.equal(html.includes('<img '), false);
      assert.equal(html.includes('<svg '), false);
      assert.equal(html.includes('<b>Hoje</b>'), false);
      assert.ok(html.includes('&lt;script&gt;') || html.includes('&lt;img'));
    }
  });

  it('sanitizarTexto remove delimitadores HTML e impõe limite de tamanho', () => {
    const entrada = '   <script>alert(1)</script>   ';
    assert.equal(sanitizarTexto(entrada, 15).includes('<'), false);
    assert.equal(sanitizarTexto(entrada, 15).includes('>'), false);
    assert.equal(sanitizarTexto('a'.repeat(500), 120).length, 120);
  });

  it('carregarSacolaSalva rejeita protótipos, inválidos e limita quantidade máxima', () => {
    const store = {
      [STORAGE_KEY_SACOLA]: JSON.stringify({
        itens: [
          { id: '__proto__', quantidade: 1 },
          { id: 'constructor', quantidade: 2 },
          { id: 'prd-linhas', quantidade: -5 },
          { id: 'prd-linhas', quantidade: 'abc' },
          { id: 'prd-linhas', quantidade: 1.5 },
          { id: 'prd-novelos-la', quantidade: 99999 }
        ],
        salvoEm: Date.now()
      })
    };

    const app = criarAplicacao({
      config,
      doc: { getElementById: () => null, querySelector: () => null, addEventListener: () => {} },
      win: {},
      storage: {
        getItem: (k) => store[k] ?? null,
        setItem: (k, v) => {
          store[k] = v;
        }
      }
    });

    app.carregarSacolaSalva();
    assert.deepEqual(app.obterSacola(), [
      { id: 'prd-linhas', quantidade: 1 },
      { id: 'prd-novelos-la', quantidade: 99 }
    ]);
  });
});

describe('segurança: proteção do servidor HTTP contra invasão e enumeração', () => {
  it('resolvePublicFile bloqueia path traversal codificado e acesso a dotfiles', () => {
    assert.deepEqual(resolvePublicFile('/../package.json'), { error: 403, message: 'Acesso negado' });
    assert.deepEqual(resolvePublicFile('/..%2fpackage.json'), { error: 403, message: 'Acesso negado' });
    assert.deepEqual(resolvePublicFile('/%2e%2e/server.js'), { error: 403, message: 'Acesso negado' });
    assert.deepEqual(resolvePublicFile('/.env'), { error: 403, message: 'Acesso negado' });
    assert.deepEqual(resolvePublicFile('/.git/config'), { error: 403, message: 'Acesso negado' });
    assert.deepEqual(resolvePublicFile('/assets/.htaccess'), { error: 403, message: 'Acesso negado' });
  });

  it('createRequestHandler bloqueia métodos de escrita (405) e suporta HEAD sem corpo', () => {
    const mockFs = {
      stat(_filePath, cb) {
        cb(null, { isDirectory: () => false });
      },
      readFile(_filePath, cb) {
        cb(null, Buffer.from('<h1>OK</h1>'));
      }
    };
    const handler = createRequestHandler({ rootDir: PUBLIC_DIR, fsModule: mockFs });

    for (const method of ['POST', 'PUT', 'DELETE', 'PATCH']) {
      const res = createMockResponse();
      handler({ method, url: '/' }, res);
      assert.equal(res.statusCode, 405);
      assert.equal(res.headers.Allow, 'GET, HEAD');
    }

    const resHead = createMockResponse();
    handler({ method: 'HEAD', url: '/' }, resHead);
    assert.equal(resHead.statusCode, 200);
    assert.equal(resHead.body, '');
    for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
      assert.equal(resHead.headers[key], value);
    }
  });
});

describe('segurança: configuração estática de index.html e firebase.json', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const appSource = fs.readFileSync(path.join(__dirname, '..', 'public', 'app.js'), 'utf8');
  const firebaseConfig = JSON.parse(
    fs.readFileSync(path.join(__dirname, '..', 'firebase.json'), 'utf8')
  );

  it('links target="_blank" em index.html possuem rel="noopener noreferrer"', () => {
    const blankAnchors = [...html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)].map((m) => m[0]);
    assert.ok(blankAnchors.length > 0);
    for (const tag of blankAnchors) {
      assert.match(tag, /rel="noopener noreferrer"/, `Link sem noopener noreferrer: ${tag}`);
    }
  });

  it('index.html e app.js não utilizam eval, document.write ou URIs javascript:', () => {
    for (const source of [html, appSource]) {
      assert.equal(/\beval\s*\(/.test(source), false);
      assert.equal(/document\.write\s*\(/.test(source), false);
      assert.equal(/javascript:/i.test(source), false);
    }
  });

  it('firebase.json define cabeçalhos essenciais de proteção contra XSS, clickjacking e sniffing', () => {
    const headerRules = firebaseConfig.hosting?.headers?.[0]?.headers || [];
    const headerMap = Object.fromEntries(headerRules.map((h) => [h.key, h.value]));

    assert.equal(headerMap['X-Content-Type-Options'], 'nosniff');
    assert.equal(headerMap['X-Frame-Options'], 'DENY');
    assert.equal(headerMap['Referrer-Policy'], 'strict-origin-when-cross-origin');
    assert.ok(headerMap['Permissions-Policy']);
    assert.ok(headerMap['Content-Security-Policy']?.includes("object-src 'none'"));
    assert.ok(headerMap['Content-Security-Policy']?.includes("frame-ancestors 'none'"));
  });

  it('CSP do servidor e do Firebase bloqueia scripts/estilos inline e não depende do Tailwind CDN', () => {
    const serverCsp = SECURITY_HEADERS['Content-Security-Policy'];
    const headerRules = firebaseConfig.hosting?.headers?.[0]?.headers || [];
    const firebaseCsp = headerRules.find((header) => header.key === 'Content-Security-Policy')?.value;

    assert.ok(serverCsp);
    assert.equal(firebaseCsp, serverCsp);
    assert.doesNotMatch(serverCsp, /unsafe-inline|cdn\.tailwindcss\.com/);
    assert.match(serverCsp, /script-src-attr 'none'/);
    assert.match(serverCsp, /style-src-attr 'none'/);
    assert.match(serverCsp, /font-src 'self' https:\/\/fonts\.gstatic\.com/);
  });

  it('HTML e scripts não usam handlers/estilos inline nem Tailwind via CDN', () => {
    assert.doesNotMatch(html, /\son[a-z]+\s*=/i);
    assert.doesNotMatch(html, /\sstyle\s*=/i);
    assert.doesNotMatch(html, /<script\b(?![^>]*(?:\bsrc=|\btype="application\/ld\+json"))[^>]*>/i);
    assert.doesNotMatch(html, /cdn\.tailwindcss\.com/);
    assert.match(html, /href="\.\/tailwind\.css"/);
    assert.doesNotMatch(appSource, /\.style\./);
    assert.doesNotMatch(appSource, /\son[a-z]+\s*=/i);
  });
});
