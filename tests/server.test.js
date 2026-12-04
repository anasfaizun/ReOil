import test from 'node:test';
import assert from 'node:assert/strict';
import { MemoryStore, createSeedData } from '../src/db/localStore.js';
import { createAppServer } from '../server.js';

async function startTestServer() {
  const store = new MemoryStore(createSeedData());
  const server = createAppServer(store);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return { server, baseUrl: `http://127.0.0.1:${port}` };
}

test('HTTP API: RBAC, cookie session, & tidak membocorkan password_hash', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    // 1. Unauthenticated dashboard -> 401
    const unauth = await fetch(`${baseUrl}/api/dashboard`);
    assert.equal(unauth.status, 401);

    // 2. Login sebagai warga
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone_number: '081200000003', password: '123456' }),
    });
    assert.equal(loginRes.status, 200);
    const loginBody = await loginRes.json();
    assert.equal(loginBody.user.password_hash, undefined);

    const cookie = loginRes.headers.get('set-cookie').split(';')[0];

    // 3. Warga mencoba akses endpoint Admin -> harus 403 Forbidden
    const forbidden = await fetch(`${baseUrl}/api/admin/batches/lock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({}),
    });
    assert.equal(forbidden.status, 403);

    // 4. Warga mengambil dashboard -> 200 & hanya data warga
    const dash = await fetch(`${baseUrl}/api/dashboard`, {
      headers: { Cookie: cookie },
    });
    assert.equal(dash.status, 200);
    const dashData = await dash.json();
    assert.equal(dashData.user.role, 'resident');
    assert.ok(dashData.balances);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
