#!/usr/bin/env node
/**
 * Production server for auro.alaskaair.com, run by the App Service (see azure-pipelines.yml).
 * The build copies this file into dist/, which is deployed to /home/site/wwwroot.
 *
 * It does two things:
 *   1. Serves the built site the way `pm2 serve --spa` did: files as-is, with the same CORS
 *      headers, and index.html for any path that isn't a file.
 *   2. Forwards the site's GitHub GraphQL queries (POST /api/github/graphql) to GitHub, adding the
 *      token from the GH_TOKEN app setting. The token stays on the server; the browser never sees it.
 *
 * No dependencies, so the deployed dist/ folder is all the App Service needs.
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 8080;
const GH_TOKEN = process.env.GH_TOKEN;
const GRAPHQL_PATH = '/api/github/graphql';
const GITHUB_GRAPHQL_URL = 'https://api.github.com/graphql';

/** Largest query body accepted. The site's biggest query is a few KB. */
const MAX_BODY = 64 * 1024;
/** Answers from GitHub are reused for this long, which keeps the token well inside its rate limit. */
const CACHE_TTL = 5 * 60 * 1000;
const CACHE_MAX = 500;

/** Files that are part of the server, not the site. */
const PRIVATE = new Set([path.join(ROOT, path.basename(__filename))]);

// Same types as `pm2 serve`, which sends text/plain for anything it doesn't know (.md, .scss).
// .mjs is the exception: module scripts need a JavaScript type to load.
const TYPES = {
  css: 'text/css',
  gif: 'image/gif',
  html: 'text/html',
  ico: 'image/vnd.microsoft.icon',
  jpeg: 'image/jpeg',
  jpg: 'image/jpeg',
  js: 'application/javascript',
  json: 'application/json',
  mjs: 'application/javascript',
  png: 'image/png',
  svg: 'image/svg+xml',
  txt: 'text/plain',
  webp: 'image/webp',
  woff: 'font/woff',
  woff2: 'font/woff2',
  zip: 'application/zip'
};

// `pm2 serve` sent these on every file, and other sites load /tokens and /styles files from here.
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET' };

/** @type {Map<string, { expires: number, status: number, body: string }>} */
const cache = new Map();

function send(res, status, headers, body) {
  res.writeHead(status, headers);
  res.end(body);
}

function sendJson(res, status, value) {
  send(res, status, { 'Content-Type': 'application/json' }, JSON.stringify(value));
}

/** Resolves a URL path to a file inside ROOT, or null if it isn't a servable file. */
function resolveFile(pathname) {
  const filePath = path.resolve(ROOT, `.${pathname}`);
  const relative = path.relative(ROOT, filePath);
  if (relative.startsWith('..') || path.isAbsolute(relative) || PRIVATE.has(filePath)) return null;
  try {
    return fs.statSync(filePath).isFile() ? filePath : null;
  } catch {
    return null;
  }
}

function serveStatic(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return send(res, 405, { Allow: 'GET, HEAD', 'Content-Type': 'text/plain' }, 'Method Not Allowed');
  }
  // Like `--spa`: anything that isn't a file is a client-side route.
  const filePath = resolveFile(pathname) ?? path.join(ROOT, 'index.html');
  const type = TYPES[path.extname(filePath).slice(1).toLowerCase()] ?? 'text/plain';
  fs.readFile(filePath, (err, content) => {
    if (err) {
      console.error(`Error serving ${filePath}: ${err.message}`);
      return send(res, 500, { 'Content-Type': 'text/plain' }, 'Internal Server Error');
    }
    send(res, 200, { 'Content-Type': type, ...CORS }, req.method === 'HEAD' ? undefined : content);
  });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    const onData = (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        // Stop keeping the body, but let it drain so the 413 reaches the client.
        req.off('data', onData);
        req.resume();
        reject(Object.assign(new Error('Request body too large'), { status: 413 }));
        return;
      }
      chunks.push(chunk);
    };
    req.on('data', onData);
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function proxyGraphql(req, res) {
  if (req.method !== 'POST') {
    return send(res, 405, { Allow: 'POST', 'Content-Type': 'text/plain' }, 'Method Not Allowed');
  }
  if (!GH_TOKEN) {
    return sendJson(res, 503, { errors: [{ message: 'GitHub data is unavailable: GH_TOKEN is not set.' }] });
  }

  let body;
  try {
    body = await readBody(req);
  } catch (err) {
    res.setHeader('Connection', 'close');
    return sendJson(res, err.status ?? 400, { errors: [{ message: err.message }] });
  }

  let query;
  try {
    ({ query } = JSON.parse(body));
  } catch {
    return sendJson(res, 400, { errors: [{ message: 'Body must be JSON.' }] });
  }
  if (typeof query !== 'string') {
    return sendJson(res, 400, { errors: [{ message: 'Body must include a GraphQL query.' }] });
  }
  // The site only reads from GitHub. Refusing anything else means the proxy can't be used to change
  // anything, even if the token allows it.
  if (/\b(mutation|subscription)\b/.test(query)) {
    return sendJson(res, 400, { errors: [{ message: 'Only queries are allowed.' }] });
  }

  const cached = cache.get(body);
  if (cached && cached.expires > Date.now()) {
    return send(res, cached.status, { 'Content-Type': 'application/json' }, cached.body);
  }

  let upstream;
  try {
    upstream = await fetch(GITHUB_GRAPHQL_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${GH_TOKEN}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'User-Agent': 'auro-docsite'
      },
      body,
      signal: AbortSignal.timeout(15000)
    });
  } catch (err) {
    console.error(`GitHub request failed: ${err.message}`);
    return sendJson(res, 502, { errors: [{ message: 'Could not reach GitHub.' }] });
  }

  const text = await upstream.text();
  if (upstream.ok) {
    if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
    cache.set(body, { expires: Date.now() + CACHE_TTL, status: upstream.status, body: text });
  }
  send(res, upstream.status, { 'Content-Type': 'application/json' }, text);
}

const server = http.createServer((req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    return send(res, 400, { 'Content-Type': 'text/plain' }, 'Bad Request');
  }
  if (pathname.includes('\0')) {
    return send(res, 400, { 'Content-Type': 'text/plain' }, 'Bad Request');
  }

  if (pathname === GRAPHQL_PATH) {
    proxyGraphql(req, res).catch((err) => {
      console.error(err);
      if (!res.headersSent) sendJson(res, 500, { errors: [{ message: 'Internal Server Error' }] });
    });
    return;
  }
  serveStatic(req, res, pathname);
});

server.listen(PORT, () => {
  console.log(`Serving ${ROOT} on port ${PORT}`);
  if (!GH_TOKEN) console.warn('GH_TOKEN is not set: GitHub data pages will not load.');
});
