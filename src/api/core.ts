import createClient from 'openapi-fetch';
import { SolvioApiError } from './errors';
import type { components, paths } from './generated/solvio-v1';
import type { AuthSession, CaseListQuery } from '../types/domain';

type PublicPaths = Pick<paths, Extract<keyof paths, `/api/v1/${string}`>>;
type Schemas = components['schemas'];
type CoreAuth = Pick<AuthSession, 'accessToken'>;

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function requireUuid(value: string, resource: string) {
  if (value.length !== 36 || !UUID.test(value)) {
    throw new SolvioApiError(400, { code: 'VALIDATION_ERROR', message: `ID ${resource} bukan UUID yang valid.` });
  }
}

function bearer(session: CoreAuth) {
  return { Authorization: `Bearer ${session.accessToken}` };
}

async function unpack<T>(
  request: Promise<{ data?: T; error?: unknown; response: Response }>
): Promise<T> {
  const { data, error, response } = await request;
  if (response.ok && data !== undefined) return data;

  const envelope = typeof error === 'object' && error !== null && 'error' in error
    ? error.error as Partial<Schemas['Error']> | null
    : null;
  throw new SolvioApiError(response.status, {
    code: typeof envelope?.code === 'string'
      ? envelope.code
      : response.status === 401 ? 'UNAUTHENTICATED' : 'INTERNAL_ERROR',
    message: typeof envelope?.message === 'string' ? envelope.message : `Core API: HTTP ${response.status}`,
    details: Array.isArray(envelope?.details) ? envelope.details : undefined,
    requestId: typeof envelope?.requestId === 'string' ? envelope.requestId : undefined,
  });
}

export function createCoreApi(baseUrl: string, fetcher?: typeof fetch) {
  const api = createClient<PublicPaths>({
    baseUrl: baseUrl.trim().replace(/\/+$/, ''),
    redirect: 'error',
    ...(fetcher ? { fetch: fetcher } : {}),
  });

  return {
    login(body: Schemas['LoginRequest']) {
      return unpack(api.POST('/api/v1/auth/login', { body }));
    },
    getMe(session: CoreAuth, signal?: AbortSignal) {
      return unpack(api.GET('/api/v1/auth/me', { headers: bearer(session), signal }));
    },
    searchOrders(session: CoreAuth, term: string) {
      const query = term.trim();
      if (!query) return Promise.resolve<Schemas['OrderSummary'][]>([]);
      return unpack(api.GET('/api/v1/orders', {
        headers: bearer(session),
        params: { query: { query } },
      }));
    },
    async getOrderDetail(session: CoreAuth, orderId: string) {
      requireUuid(orderId, 'pesanan');
      return unpack(api.GET('/api/v1/orders/{orderId}', {
        headers: bearer(session), params: { path: { orderId } },
      }));
    },
    listCases(session: CoreAuth, query: CaseListQuery) {
      return unpack(api.GET('/api/v1/cases', {
        headers: bearer(session),
        params: { query: {
          status: query.status || undefined,
          caseType: query.caseType || undefined,
          q: query.q?.trim() || undefined,
          page: query.page ?? 1,
          limit: query.limit ?? 10,
        } },
      }));
    },
    async getCase(session: CoreAuth, caseId: string, signal?: AbortSignal) {
      requireUuid(caseId, 'kasus');
      return unpack(api.GET('/api/v1/cases/{caseId}', {
        headers: bearer(session), params: { path: { caseId } }, signal,
      }));
    },
    createCase(session: CoreAuth, body: Schemas['CreateCaseRequest']) {
      return unpack(api.POST('/api/v1/cases', { headers: bearer(session), body }));
    },
  };
}

export const coreApi = createCoreApi(import.meta.env.VITE_API_BASE_URL?.trim() || 'http://localhost:3000');
