const http = require('http');
const fs = require('fs');
const path = require('path');

const DEFAULT_HOST = '127.0.0.1';
const DEFAULT_PORT = 8080;
const PUBLIC_DIR = path.join(__dirname, 'public');

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; script-src-attr 'none'; style-src 'self' https://fonts.googleapis.com; style-src-attr 'none'; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; frame-src https://maps.google.com https://www.google.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
};

function getContentType(filePath) {
  return CONTENT_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
}

function resolvePublicFile(requestUrl, rootDir = PUBLIC_DIR) {
  const rawPath = String(requestUrl || '/').split('?')[0];

  let requestPath;
  try {
    requestPath = decodeURIComponent(rawPath);
  } catch {
    return { error: 400, message: 'Requisição inválida' };
  }

  const relativePath = requestPath === '/' ? 'index.html' : requestPath.replace(/^\/+/, '');
  const resolvedRoot = path.resolve(rootDir);
  const filePath = path.resolve(resolvedRoot, relativePath);

  if (!filePath.startsWith(`${resolvedRoot}${path.sep}`)) {
    return { error: 403, message: 'Acesso negado' };
  }

  const segments = relativePath.split(/[\\/]+/).filter(Boolean);
  if (segments.some((segment) => segment.startsWith('.'))) {
    return { error: 403, message: 'Acesso negado' };
  }

  return { filePath, requestPath };
}

function createRequestHandler({ rootDir = PUBLIC_DIR, fsModule = fs } = {}) {
  return (request, response) => {
    const method = (request.method || 'GET').toUpperCase();
    if (method !== 'GET' && method !== 'HEAD') {
      response.writeHead(405, {
        ...SECURITY_HEADERS,
        Allow: 'GET, HEAD',
        'Content-Type': 'text/plain; charset=utf-8'
      });
      response.end('Método não permitido');
      return;
    }

    const resolved = resolvePublicFile(request.url, rootDir);

    if (resolved.error) {
      response.writeHead(resolved.error, {
        ...SECURITY_HEADERS,
        'Content-Type': 'text/plain; charset=utf-8'
      });
      response.end(resolved.message);
      return;
    }

    const { filePath, requestPath } = resolved;

    fsModule.stat(filePath, (statError, stats) => {
      let targetPath = filePath;

      if (!statError && stats.isDirectory()) {
        if (!requestPath.endsWith('/')) {
          response.setHeader('Location', `${requestPath}/`);
          response.writeHead(302, SECURITY_HEADERS);
          response.end();
          return;
        }
        targetPath = path.join(filePath, 'index.html');
      }

      fsModule.readFile(targetPath, (readError, content) => {
        if (readError) {
          response.writeHead(404, {
            ...SECURITY_HEADERS,
            'Content-Type': 'text/plain; charset=utf-8'
          });
          response.end('Página não encontrada');
          return;
        }

        response.writeHead(200, {
          ...SECURITY_HEADERS,
          'Content-Type': getContentType(targetPath)
        });
        response.end(method === 'HEAD' ? '' : content);
      });
    });
  };
}

function createServer(options = {}) {
  return http.createServer(createRequestHandler(options));
}

function startServer({
  host = DEFAULT_HOST,
  port = Number(process.env.PORT) || DEFAULT_PORT,
  rootDir = PUBLIC_DIR,
  fsModule = fs,
  serverFactory = createServer,
  logger = console.log
} = {}) {
  const server = serverFactory({ rootDir, fsModule });
  server.listen(port, host, () => {
    logger(`Cantinho da Dona Beth disponível em http://localhost:${port}`);
  });
  return server;
}

module.exports = {
  DEFAULT_HOST,
  DEFAULT_PORT,
  PUBLIC_DIR,
  CONTENT_TYPES,
  SECURITY_HEADERS,
  getContentType,
  resolvePublicFile,
  createRequestHandler,
  createServer,
  startServer
};

/* node:coverage ignore next 3 */
if (require.main === module) {
  startServer();
}
