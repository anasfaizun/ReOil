import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { LocalJsonStore } from './src/db/localStore.js';
import { DomainError, ReoilService } from './src/domain/reoilService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

const SESSION_SECRET = process.env.REOIL_SESSION_SECRET || crypto.randomBytes(32).toString('hex');

function signToken(userId) {
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(userId).digest('hex');
  return `${userId}.${sig}`;
}

function verifyToken(token) {
  if (!token || !token.includes('.')) return null;
  const idx = token.lastIndexOf('.');
  const userId = token.slice(0, idx);
  const sig = token.slice(idx + 1);
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(userId).digest('hex');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return userId;
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k) out[k] = decodeURIComponent(v.join('='));
  }
  return out;
}

function readJsonBody(req, maxBytes = 3 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new DomainError('Ukuran data terlalu besar (maksimal 3 MB).', 413));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new DomainError('Format JSON tidak valid.', 400));
      }
    });
    req.on('error', () => reject(new DomainError('Gagal membaca permintaan.', 400)));
  });
}

function sendJson(res, status, payload, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(JSON.stringify(payload));
}

function serveStatic(res, reqPath) {
  const safeRel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
  const resolved = path.resolve(PUBLIC_DIR, safeRel);
  if (!resolved.startsWith(PUBLIC_DIR)) {
    sendJson(res, 403, { error: 'Akses ditolak.' });
    return;
  }

  let target = resolved;
  if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
    target = path.join(PUBLIC_DIR, 'index.html');
  }

  const ext = path.extname(target).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(target).pipe(res);
}

export function createAppServer(store) {
  const service = new ReoilService(store);

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://localhost');
    const pathname = url.pathname;
    const method = req.method || 'GET';

    if (!pathname.startsWith('/api/')) {
      serveStatic(res, pathname);
      return;
    }

    const cookies = parseCookies(req);
    const sessionUserId = verifyToken(cookies.reoil_session);

    try {
      // Auth routes
      if (method === 'POST' && pathname === '/api/auth/login') {
        const body = await readJsonBody(req);
        const session = service.login(body);
        const token = signToken(session.user.id);
        sendJson(res, 200, session, {
          'Set-Cookie': `reoil_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax`,
        });
        return;
      }

      if (method === 'POST' && pathname === '/api/auth/register') {
        const body = await readJsonBody(req);
        const result = service.registerResident(body);
        const token = signToken(result.user.id);
        sendJson(res, 201, result, {
          'Set-Cookie': `reoil_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax`,
        });
        return;
      }

      if (method === 'POST' && pathname === '/api/auth/logout') {
        sendJson(res, 200, { ok: true }, {
          'Set-Cookie': 'reoil_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0',
        });
        return;
      }

      if (!sessionUserId) {
        sendJson(res, 401, { error: 'Silakan masuk terlebih dahulu.' });
        return;
      }

      if (method === 'GET' && pathname === '/api/dashboard') {
        sendJson(res, 200, service.getDashboardState(sessionUserId));
        return;
      }

      // Resident routes
      if (method === 'POST' && pathname === '/api/deposits/request') {
        const body = await readJsonBody(req);
        sendJson(res, 201, service.createDepositRequest(sessionUserId, body));
        return;
      }

      const cancelReqMatch = pathname.match(/^\/api\/deposits\/request\/([^/]+)\/cancel$/);
      if (method === 'POST' && cancelReqMatch) {
        sendJson(res, 200, service.cancelDepositRequest(sessionUserId, cancelReqMatch[1]));
        return;
      }

      if (method === 'POST' && pathname === '/api/withdrawals') {
        const body = await readJsonBody(req);
        sendJson(res, 201, service.requestWithdrawal(sessionUserId, body));
        return;
      }

      // Admin routes
      const qcMatch = pathname.match(/^\/api\/admin\/deposits\/([^/]+)\/qc$/);
      if (method === 'POST' && qcMatch) {
        const body = await readJsonBody(req);
        sendJson(res, 200, service.processDepositQc(sessionUserId, qcMatch[1], body));
        return;
      }

      if (method === 'POST' && pathname === '/api/admin/deposits/proxy') {
        const body = await readJsonBody(req);
        sendJson(res, 201, service.createProxyDeposit(sessionUserId, body));
        return;
      }

      if (method === 'POST' && pathname === '/api/admin/residents/proxy') {
        const body = await readJsonBody(req);
        sendJson(res, 201, service.createProxyResident(sessionUserId, body));
        return;
      }

      const resStatusMatch = pathname.match(/^\/api\/admin\/residents\/([^/]+)\/status$/);
      if (method === 'POST' && resStatusMatch) {
        const body = await readJsonBody(req);
        sendJson(res, 200, service.updateResidentStatus(sessionUserId, resStatusMatch[1], body.status, body.reason));
        return;
      }

      if (method === 'PUT' && pathname === '/api/admin/area') {
        const body = await readJsonBody(req);
        sendJson(res, 200, service.updateOperationalArea(sessionUserId, body.area_id, body));
        return;
      }

      if (method === 'POST' && pathname === '/api/admin/batches/lock') {
        const body = await readJsonBody(req);
        sendJson(res, 201, service.lockAndReportBatch(sessionUserId, body.area_id));
        return;
      }

      const wdProcMatch = pathname.match(/^\/api\/admin\/withdrawals\/([^/]+)\/process$/);
      if (method === 'POST' && wdProcMatch) {
        const body = await readJsonBody(req);
        sendJson(res, 200, service.processWithdrawal(sessionUserId, wdProcMatch[1], body));
        return;
      }

      // Factory & Batch routes
      const schedMatch = pathname.match(/^\/api\/batches\/([^/]+)\/schedule$/);
      if (method === 'POST' && schedMatch) {
        const body = await readJsonBody(req);
        sendJson(res, 200, service.scheduleBatchPickup(sessionUserId, schedMatch[1], body.scheduled_date));
        return;
      }

      const cancelBatchMatch = pathname.match(/^\/api\/batches\/([^/]+)\/cancel$/);
      if (method === 'POST' && cancelBatchMatch) {
        const body = await readJsonBody(req);
        sendJson(res, 200, service.cancelBatchSchedule(sessionUserId, cancelBatchMatch[1], body.reason));
        return;
      }

      const handoverMatch = pathname.match(/^\/api\/batches\/([^/]+)\/handover$/);
      if (method === 'POST' && handoverMatch) {
        const body = await readJsonBody(req);
        sendJson(res, 200, service.recordFactoryHandover(sessionUserId, handoverMatch[1], body.factory_accepted_liter));
        return;
      }

      const payMatch = pathname.match(/^\/api\/batches\/([^/]+)\/payment$/);
      if (method === 'POST' && payMatch) {
        const body = await readJsonBody(req);
        sendJson(res, 200, service.recordFactoryPayment(sessionUserId, payMatch[1], body));
        return;
      }

      sendJson(res, 404, { error: 'Endpoint tidak ditemukan.' });
    } catch (err) {
      if (err instanceof DomainError) {
        sendJson(res, err.status, { error: err.message });
        return;
      }
      console.error('[ReOil Server Error]', err);
      sendJson(res, 500, { error: 'Terjadi kesalahan internal pada server.' });
    }
  });
}

if (process.argv[1] === __filename) {
  const port = Number(process.env.PORT || 3000);
  const store = new LocalJsonStore(path.join(__dirname, 'data', 'db.json'));
  const server = createAppServer(store);
  server.listen(port, () => {
    console.log(`ReOil berjalan di http://localhost:${port}`);
  });
}
