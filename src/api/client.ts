import { coreApi } from './core';
import { SolvioApiError } from './errors';
import { mockEngine } from './mockEngine';
import { toCasePage, toOrderDetail, toOrderSummary } from './viewModels';
import type { AuthSession, CaseListQuery, CreateCaseInput, EvidenceType } from '../types/domain';

export type ApiMode = 'mock' | 'live';

const MODE_STORAGE_KEY = 'solvio_api_mode';

export function getApiMode(): ApiMode {
  const saved = sessionStorage.getItem(MODE_STORAGE_KEY) ?? localStorage.getItem(MODE_STORAGE_KEY);
  return saved === 'live' ? 'live' : 'mock';
}

export function setApiMode(mode: ApiMode): void {
  sessionStorage.setItem(MODE_STORAGE_KEY, mode);
}

function requireSession(session: AuthSession | null): AuthSession {
  if (session) return session;
  throw new SolvioApiError(401, { code: 'UNAUTHENTICATED', message: 'Masuk untuk mengakses Core.' });
}

function requireDemo() {
  if (getApiMode() !== 'mock') {
    throw new SolvioApiError(409, {
      code: 'CASE_INVALID_STATE',
      message: 'Langkah ini belum terhubung ke Core. Gunakan mode demo untuk mencoba alur investigasi.',
    });
  }
}

export const solvioApi = {
  async login(email: string, password: string, mode = getApiMode()) {
    if (mode === 'mock') return mockEngine.login(email, password);
    return coreApi.login({ email: email.trim(), password });
  },

  async getMe(session: AuthSession, signal?: AbortSignal) {
    return coreApi.getMe(session, signal);
  },

  async searchOrders(session: AuthSession | null, query: string) {
    if (getApiMode() === 'mock') return mockEngine.searchOrders(session, query);
    return (await coreApi.searchOrders(requireSession(session), query)).map(toOrderSummary);
  },

  async getOrderDetail(session: AuthSession | null, orderId: string) {
    if (getApiMode() === 'mock') return mockEngine.getOrderDetail(session, orderId);
    return toOrderDetail(await coreApi.getOrderDetail(requireSession(session), orderId));
  },

  async listCases(session: AuthSession | null, query: CaseListQuery) {
    if (getApiMode() === 'mock') return mockEngine.listCases(session, query);
    return toCasePage(await coreApi.listCases(requireSession(session), query));
  },

  async createCase(session: AuthSession | null, input: CreateCaseInput) {
    if (getApiMode() === 'mock') return mockEngine.createCase(session, input);
    return coreApi.createCase(requireSession(session), input);
  },

  async getLiveCase(session: AuthSession | null, caseId: string, signal?: AbortSignal) {
    return coreApi.getCase(requireSession(session), caseId, signal);
  },

  async getCaseDetail(session: AuthSession | null, caseId: string) {
    requireDemo();
    return mockEngine.getCaseDetail(session, caseId);
  },

  async startAgentRun(session: AuthSession | null, caseId: string) {
    requireDemo();
    return mockEngine.startAgentRun(session, caseId);
  },

  async pollAgentRun(session: AuthSession | null, caseId: string, runId: string) {
    requireDemo();
    return mockEngine.pollAgentRun(session, caseId, runId);
  },

  async uploadEvidence(session: AuthSession | null, caseId: string, file: File, evidenceType: EvidenceType, note: string) {
    requireDemo();
    return mockEngine.uploadEvidence(session, caseId, file, evidenceType, note);
  },

  async fetchEvidenceBlob(session: AuthSession | null, caseId: string, evidenceId: string) {
    requireDemo();
    return mockEngine.fetchEvidenceBlob(session, caseId, evidenceId);
  },

  async approveProposal(session: AuthSession | null, proposalId: string) {
    requireDemo();
    return mockEngine.approveProposal(session, proposalId);
  },

  async rejectProposal(session: AuthSession | null, proposalId: string, reason: string) {
    requireDemo();
    return mockEngine.rejectProposal(session, proposalId, reason);
  },

  async markActionCompleted(session: AuthSession | null, actionId: string) {
    requireDemo();
    return mockEngine.markActionCompleted(session, actionId);
  },

  async closeCase(session: AuthSession | null, caseId: string) {
    requireDemo();
    return mockEngine.closeCase(session, caseId);
  },
};
