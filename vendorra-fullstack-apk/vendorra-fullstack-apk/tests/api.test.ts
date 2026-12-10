import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { createApp } from '../src/server/index.js';
import { store } from '../src/server/db/store.js';

let server: Server;
let baseUrl: string;

before(async () => {
  store.reset();
  const app = createApp();
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (addr && typeof addr !== 'string') {
        baseUrl = `http://127.0.0.1:${addr.port}`;
      }
      resolve();
    });
  });
});

after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

describe('Vendorra Full-Stack API Integration Tests', () => {
  it('returns healthy status from /api/health', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.service, 'vendorra-marketplace');
  });

  it('authenticates demo user and rejects non-admin access to admin console', async () => {
    const login = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'maya@vendorra.ph', password: 'password123' })
    });
    assert.equal(login.status, 200);
    const { token } = await login.json();
    assert.ok(token);

    const adminAttempt = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    assert.equal(adminAttempt.status, 403);
  });

  it('supports seller listing creation, admin approval, QR lookup, and atomic checkout', async () => {
    const userLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'maya@vendorra.ph', password: 'password123' })
    });
    const { token: userToken } = await userLogin.json();

    const adminLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@vendorra.ph', password: 'admin123' })
    });
    const { token: adminToken } = await adminLogin.json();

    // 1. Seller posts a new listing (starts as pending)
    const createRes = await fetch(`${baseUrl}/api/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({
        title: 'Portable Espresso Maker',
        price: 1850,
        category: 'Home & Coffee',
        condition: 'Brand New',
        stock: 3,
        location: 'Bacolod City, PH',
        description: 'Compact hand-press espresso maker for travel and camping.'
      })
    });
    assert.equal(createRes.status, 201);
    const { product } = await createRes.json();
    assert.equal(product.status, 'pending');

    // 2. Admin approves listing
    const approveRes = await fetch(`${baseUrl}/api/admin/products/${product.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'approved' })
    });
    assert.equal(approveRes.status, 200);

    // 3. Mobile QR scan lookup
    const qrRes = await fetch(`${baseUrl}/api/products/qr/${product.qrCode}`);
    assert.equal(qrRes.status, 200);

    // 4. Buyer places order and stock decrements atomically
    const orderRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({
        address: 'Lacson St, Bacolod City',
        items: [{ productId: product.id, qty: 2 }]
      })
    });
    assert.equal(orderRes.status, 201);
    const { order } = await orderRes.json();
    assert.equal(order.total, 1850 * 2 + 120);

    const refreshed = await (await fetch(`${baseUrl}/api/products/${product.id}`)).json();
    assert.equal(refreshed.product.stock, 1);
  });
});
