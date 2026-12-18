import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let vite;
let createCoreApi;
let views;
let safeReturnTo;
let evidenceImages;
let mockEngine;

before(async () => {
  vite = await createServer({
    configFile: false,
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, ws: false },
  });
  ({ createCoreApi } = await vite.ssrLoadModule('/src/api/core.ts'));
  views = await vite.ssrLoadModule('/src/api/viewModels.ts');
  ({ safeReturnTo } = await vite.ssrLoadModule('/src/utils/returnTo.ts'));
  evidenceImages = await vite.ssrLoadModule('/src/api/evidenceImage.ts');
  ({ mockEngine } = await vite.ssrLoadModule('/src/api/mockEngine.ts'));
});

after(async () => { await vite?.close(); });

const baseUrl = 'http://localhost:3000';
test('login return path stays inside case workspace routes', () => {
  for (const path of ['/cases', '/cases/new', '/cases/case_0102']) assert.equal(safeReturnTo(path), path);
  for (const path of [null, 'https://evil.test', '//evil.test', '/cases/../../evil', '/cases?next=evil', '/login', '/']) {
    assert.equal(safeReturnTo(path), '/cases');
  }
});
const orderId = '00000000-0000-4000-8000-000000000001';
const caseId = '00000000-0000-4000-8000-000000000002';
const session = { accessToken: 'test-core-token' };
const user = { id: 'u1', email: 'cs@example.test', fullName: 'CS Fixture', role: 'CUSTOMER_SERVICE' };
const json = (data, status = 200) => Response.json(data, { status });

test('login sends JSON without a Bearer token; auth/me uses the restored token', async () => {
  const calls = [];
  const api = createCoreApi(`${baseUrl}/`, async (request) => {
    calls.push(new URL(request.url).pathname);
    assert.equal(request.redirect, 'error');
    if (calls.length === 1) {
      assert.equal(request.method, 'POST');
      assert.equal(request.headers.get('Authorization'), null);
      assert.deepEqual(await request.json(), { email: user.email, password: 'fixture-only' });
      return json({ ...session, user, expiresAt: '2027-01-01T00:00:00.000Z' });
    }
    assert.equal(request.method, 'GET');
    assert.equal(request.headers.get('Authorization'), 'Bearer test-core-token');
    assert.equal(request.headers.get('X-Agent-Service-Key'), null);
    return json(user);
  });
  const loggedIn = await api.login({ email: user.email, password: 'fixture-only' });
  assert.deepEqual(await api.getMe(loggedIn), user);
  assert.deepEqual(calls, ['/api/v1/auth/login', '/api/v1/auth/me']);
});

test('preserves Core error codes, validation details and request ID', async () => {
  const details = [{ field: 'email', message: 'Invalid' }];
  const api = createCoreApi(baseUrl, async () => json({
    error: { code: 'VALIDATION_ERROR', message: 'Invalid request', details, requestId: 'test-id' },
  }, 400));
  await assert.rejects(api.login({ email: '', password: '' }), (error) => {
    assert.equal(error.status, 400);
    assert.equal(error.code, 'VALIDATION_ERROR');
    assert.equal(error.requestId, 'test-id');
    assert.deepEqual(error.details, details);
    return true;
  });
});

test('uses the HTTP 401 fallback when an upstream response has no API envelope', async () => {
  const api = createCoreApi(baseUrl, async () => new Response('Unauthorized', { status: 401 }));
  await assert.rejects(api.getMe(session), { status: 401, code: 'UNAUTHENTICATED' });
});

test('maps Core case pagination and leaves unreturned demo columns absent', async () => {
  const item = { id: 'case-1', caseNumber: 'CASE-1', caseType: 'MISSING_COMPONENT', status: 'OPEN', createdAt: '2026-12-15T00:00:00Z' };
  const api = createCoreApi(baseUrl, async (request) => {
    const url = new URL(request.url);
    assert.equal(url.pathname, '/api/v1/cases');
    assert.equal(url.searchParams.get('status'), 'OPEN');
    assert.equal(url.searchParams.get('q'), 'CASE 1');
    assert.equal(url.searchParams.get('page'), '2');
    assert.equal(request.headers.get('Authorization'), 'Bearer test-core-token');
    return json({ items: [item], page: 2, limit: 5, total: 11, hasNext: true });
  });
  const result = views.toCasePage(await api.listCases(session, { status: 'OPEN', q: ' CASE 1 ', page: 2, limit: 5 }));
  assert.deepEqual(result, { items: [item], page: 2, limit: 5, totalItems: 11, totalPages: 3, hasNext: true });
  assert.equal(result.items[0].affectedQuantity, undefined);
});

test('search sends only nonblank trimmed terms and order detail does not invent stock', async () => {
  const calls = [];
  const order = { id: orderId, orderNumber: 'ORD-1', customerName: 'Fixture', purchasedAt: '2026-12-15T00:00:00Z' };
  const api = createCoreApi(baseUrl, async (request) => {
    const url = new URL(request.url);
    calls.push(url.pathname);
    if (calls.length === 1) {
      assert.equal(url.searchParams.get('query'), 'ORD 1');
      return json([{ ...order, itemCount: 1 }]);
    }
    return json({
      ...order,
      serviceAreaCode: 'TEST',
      items: [{ id: 'i1', quantity: 2, product: { sku: 'P1', name: 'Desk' }, components: [
        { id: 'c1', sku: 'C1', name: 'Hinge', quantityPerProduct: 4, requiresTechnician: true },
      ] }],
    });
  });
  assert.deepEqual(await api.searchOrders(session, '  '), []);
  assert.equal(views.toOrderSummary((await api.searchOrders(session, ' ORD 1 '))[0]).customerCompany, 'Fixture');
  const detail = views.toOrderDetail(await api.getOrderDetail(session, order.id));
  assert.deepEqual(calls, ['/api/v1/orders', `/api/v1/orders/${orderId}`]);
  assert.equal(detail.items[0].bomComponents[0].warehouseStockTotal, undefined);
  assert.equal(detail.items[0].bomComponents[0].replaceability, 'TECHNICIAN_REQUIRED');
});

test('creates a case and retrieves detail over the public Core routes', async () => {
  const body = { orderId, orderItemId: '00000000-0000-4000-8000-000000000003', caseType: 'MISSING_COMPONENT', affectedQuantity: 1, description: 'Hinge missing', componentId: null };
  const detail = {
    id: caseId, caseNumber: 'CASE-1', caseType: body.caseType, status: 'OPEN',
    description: body.description, affectedQuantity: body.affectedQuantity,
    order: { id: body.orderId, orderNumber: 'ORD-1', purchasedAt: '2026-12-15T00:00:00Z', customerName: 'Fixture', itemCount: 1 },
    orderItem: { id: body.orderItemId }, requestedEvidenceType: null, evidences: [], createdAt: '2026-12-15T00:00:00Z',
  };
  const api = createCoreApi(baseUrl, async (request) => {
    const url = new URL(request.url);
    assert.equal(request.headers.get('Authorization'), 'Bearer test-core-token');
    if (request.method === 'POST') {
      assert.equal(url.pathname, '/api/v1/cases');
      assert.deepEqual(await request.json(), body);
      return json(detail, 201);
    }
    assert.equal(url.pathname, `/api/v1/cases/${caseId}`);
    return json(detail);
  });
  assert.equal((await api.createCase(session, body)).id, caseId);
  assert.equal((await api.getCase(session, caseId)).caseNumber, 'CASE-1');
});

test('rejects invalid live resource IDs before sending requests', async () => {
  const api = createCoreApi(baseUrl, async () => assert.fail('No HTTP request expected'));
  await assert.rejects(api.getCase(session, 'CASE-2026-0102'), { status: 400, code: 'VALIDATION_ERROR' });
  await assert.rejects(api.getOrderDetail(session, ''), { status: 400, code: 'VALIDATION_ERROR' });
});

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2ioAAAAASUVORK5CYII=', 'base64');

test('evidence validation checks header bytes, MIME and size', async () => {
  const { validateEvidenceImage, MAX_UPLOAD_BYTES } = evidenceImages;
  await validateEvidenceImage(new Blob([png], { type: 'image/png' }));
  await assert.rejects(validateEvidenceImage(new Blob(['not an image'], { type: 'image/png' })), { status: 415 });
  await assert.rejects(validateEvidenceImage(new Blob([png], { type: 'image/jpeg' })), { status: 415 });
  await assert.rejects(validateEvidenceImage(new Blob([new Uint8Array(MAX_UPLOAD_BYTES + 1)], { type: 'image/png' })), { status: 413 });
});

test('restores only an image matching its stored type and size', async () => {
  const { readStoredEvidenceImage } = evidenceImages;
  const stored = `data:image/png;base64,${png.toString('base64')}`;
  const image = await readStoredEvidenceImage(stored, 'image/png', png.length);
  assert.deepEqual(Buffer.from(await image.arrayBuffer()), png);
  assert.equal(await readStoredEvidenceImage(stored, 'image/png', png.length + 1), null);
  assert.equal(await readStoredEvidenceImage(stored, 'image/jpeg', png.length), null);
  assert.equal(await readStoredEvidenceImage('', 'image/png', png.length), null);
});

test('demo preview checks case ownership and does not fabricate missing uploads', async (t) => {
  const storage = () => {
    const entries = new Map();
    return {
      getItem: (key) => entries.get(key) ?? null,
      setItem: (key, value) => entries.set(key, value),
    };
  };
  const original = ['localStorage', 'sessionStorage'].map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]);
  for (const [key] of original) Object.defineProperty(globalThis, key, { value: storage(), configurable: true });
  t.after(() => {
    for (const [key, descriptor] of original) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  const demo = { ...session, user, expiresAt: '2099-01-01T00:00:00Z' };
  const seedCase = await mockEngine.getCaseDetail(demo, 'case_0102');
  const seedId = seedCase.evidences[0].id;
  assert.equal((await mockEngine.fetchEvidenceBlob(demo, seedCase.id, seedId)).type, 'image/svg+xml');
  await assert.rejects(mockEngine.fetchEvidenceBlob(demo, 'case_0104', seedId), { status: 404 });
  const db = JSON.parse(localStorage.getItem('solvio_mock_db_v1'));
  db.cases.find((c) => c.id === seedCase.id).evidences.push({ id: 'missing-photo', mimeType: 'image/png', sizeBytes: png.length });
  localStorage.setItem('solvio_mock_db_v1', JSON.stringify(db));
  await assert.rejects(mockEngine.fetchEvidenceBlob(demo, seedCase.id, 'missing-photo'), { status: 404 });
});
