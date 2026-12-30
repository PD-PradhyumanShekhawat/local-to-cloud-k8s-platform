'use strict';

const http = require('node:http');

const port = Number.parseInt(process.env.PORT || '8080', 10);
const host = process.env.HOST || '0.0.0.0';
const maxBodyBytes = 1024 * 1024;
const tasks = [];
let nextTaskId = 1;

function sendJson(response, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
    'x-content-type-options': 'nosniff',
    ...extraHeaders,
  });
  response.end(body);
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    let body = '';
    let size = 0;
    let tooLarge = false;
    request.setEncoding('utf8');
    request.on('data', (chunk) => {
      if (tooLarge) return;
      size += Buffer.byteLength(chunk);
      if (size > maxBodyBytes) {
        tooLarge = true;
        reject(Object.assign(new Error('request body too large'), { status: 413 }));
        return;
      }
      body += chunk;
    });
    request.on('end', () => {
      if (tooLarge) return;
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(Object.assign(new Error('invalid JSON'), { status: 400 }));
      }
    });
    request.on('error', reject);
  });
}

const server = http.createServer(async (request, response) => {
  const started = process.hrtime.bigint();
  const url = new URL(request.url, 'http://localhost');
  response.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - started) / 1e6;
    console.log(JSON.stringify({
      level: 'info',
      message: 'request completed',
      method: request.method,
      path: url.pathname,
      status: response.statusCode,
      duration_ms: Math.round(durationMs * 100) / 100,
    }));
  });

  if (request.method === 'GET' && url.pathname === '/health/live') {
    return sendJson(response, 200, { status: 'live' });
  }
  if (request.method === 'GET' && url.pathname === '/health/ready') {
    return sendJson(response, 200, { status: 'ready' });
  }
  if (request.method === 'GET' && url.pathname === '/api/v1/tasks') {
    return sendJson(response, 200, tasks);
  }
  if (request.method === 'POST' && url.pathname === '/api/v1/tasks') {
    try {
      const input = await readJson(request);
      const title = typeof input?.title === 'string' ? input.title.trim() : '';
      if (title.length < 1 || title.length > 120) {
        return sendJson(response, 400, { error: 'title must contain 1 to 120 characters' });
      }
      const task = { id: `task-${nextTaskId++}`, title, status: 'open' };
      tasks.push(task);
      return sendJson(response, 201, task, { location: `/api/v1/tasks/${task.id}` });
    } catch (error) {
      const status = error.status || 400;
      const message = status === 413 ? 'request body too large' : 'body must be one valid JSON object';
      return sendJson(response, status, { error: message });
    }
  }

  return sendJson(response, 404, { error: 'not found' });
});

server.headersTimeout = 5000;
server.requestTimeout = 10000;
server.listen(port, host, () => {
  console.log(JSON.stringify({ level: 'info', message: 'server started', host, port }));
});

function shutdown(signal) {
  console.log(JSON.stringify({ level: 'info', message: 'shutdown requested', signal }));
  const timer = setTimeout(() => process.exit(1), 10000).unref();
  server.close(() => {
    clearTimeout(timer);
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

module.exports = { server, tasks };
