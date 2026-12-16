export type UserRole = 'CUSTOMER_SERVICE' | 'SUPERVISOR';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
}

export interface AuthSession {
  accessToken: string;
  expiresAt: string;
  user: AuthUser;
}

export type CaseStatus =
  | 'OPEN'
  | 'INVESTIGATING'
  | 'WAITING_FOR_EVIDENCE'
  | 'AWAITING_APPROVAL'
  | 'NEEDS_MANUAL_REVIEW'
  | 'ACTION_IN_PROGRESS'
  | 'RESOLVED'
  | 'CLOSED';

export type CaseType = 'MISSING_COMPONENT' | 'DAMAGED_COMPONENT';

export type EvidenceType =
  | 'DAMAGE_PHOTO'
  | 'COMPONENT_PHOTO'
  | 'ORDER_LABEL'
  | 'OTHER';

export type AgentRunStatus =
  | 'QUEUED'
  | 'RUNNING'
  | 'COMPLETED'
  | 'NEEDS_INPUT'
  | 'NEEDS_MANUAL_REVIEW'
  | 'FAILED'
  | 'CANCELLED';

export type ProposalType =
  | 'SHIP_REPLACEMENT_COMPONENT'
  | 'SCHEDULE_TECHNICIAN';

export type ProposalStatus =
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'STALE'
  | 'EXECUTED';

export type ResolutionActionStatus =
  | 'CREATED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED';

export type ReplacementRequestStatus = 'REQUESTED' | 'DELIVERED';
export type ServiceBookingStatus = 'BOOKED' | 'COMPLETED';

export type TimelineCategory =
  | 'CASE_EVENT'
  | 'AGENT_EVENT'
  | 'PROPOSAL_EVENT'
  | 'APPROVAL_EVENT'
  | 'ACTION_EVENT';

export type AgentEventName =
  | 'RUN_STARTED'
  | 'TOOL_CALL_STARTED'
  | 'TOOL_CALL_SUCCEEDED'
  | 'FACT_IDENTIFIED'
  | 'REPLANNING_STARTED'
  | 'REPLANNING_COMPLETED'
  | 'EVIDENCE_REQUESTED'
  | 'PROPOSAL_CREATED'
  | 'RUN_STATUS_CHANGED';

export interface BomComponent {
  id: string;
  code: string;
  name: string;
  category: string;
  quantityPerUnit: number;
  warehouseStockTotal: number;
  unitWeightKg: number;
  replaceability: 'SHIPPABLE_PART' | 'TECHNICIAN_REQUIRED';
}

export interface OrderItem {
  id: string;
  sku: string;
  productName: string;
  variant: string;
  quantityOrdered: number;
  bomComponents: BomComponent[];
}

export interface OrderSummary {
  id: string;
  orderNumber: string;
  customerCompany: string;
  contactName: string;
  city: string;
  orderDate: string;
  itemCount: number;
  primaryProductName: string;
}

export interface OrderDetail {
  id: string;
  orderNumber: string;
  customerCompany: string;
  contactName: string;
  contactEmail: string;
  shippingAddress: string;
  city: string;
  serviceArea: string;
  orderDate: string;
  items: OrderItem[];
}

export interface EvidenceItem {
  id: string;
  caseId: string;
  evidenceType: EvidenceType;
  fileName: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  sizeBytes: number;
  note: string | null;
  uploadedByEmail: string;
  uploadedAt: string;
}

export interface EnrichedShipAction {
  componentId: string;
  componentCode: string;
  componentName: string;
  quantity: number;
  warehouseId: string;
  warehouseName: string;
  warehouseCity: string;
  availableStock: number;
}

export interface EnrichedTechnicianAction {
  slotId: string;
  technicianName: string;
  serviceArea: string;
  scheduledDate: string;
  timeWindow: string;
  componentId: string | null;
  componentName: string | null;
}

export interface ResolutionProposal {
  id: string;
  caseId: string;
  runId: string;
  proposalType: ProposalType;
  status: ProposalStatus;
  summary: string;
  rationale: string;
  supportingFacts: string[];
  action: EnrichedShipAction | EnrichedTechnicianAction;
  customerMessageDraft: string;
  rejectionReason: string | null;
  reviewedByEmail: string | null;
  reviewedAt: string | null;
  createdAt: string;
  staleReason?: string | null;
}

export interface ReplacementRequestDetail {
  id: string;
  referenceCode: string;
  componentCode: string;
  componentName: string;
  quantity: number;
  warehouseName: string;
  status: ReplacementRequestStatus;
  requestedAt: string;
  deliveredAt: string | null;
}

export interface ServiceBookingDetail {
  id: string;
  bookingReference: string;
  technicianName: string;
  serviceArea: string;
  scheduledDate: string;
  timeWindow: string;
  status: ServiceBookingStatus;
  bookedAt: string;
  completedAt: string | null;
}

export interface ResolutionAction {
  id: string;
  caseId: string;
  proposalId: string;
  status: ResolutionActionStatus;
  actionType: ProposalType;
  replacementRequest: ReplacementRequestDetail | null;
  serviceBooking: ServiceBookingDetail | null;
  createdAt: string;
  completedAt: string | null;
  completedByEmail: string | null;
}

export interface AgentRun {
  id: string;
  caseId: string;
  status: AgentRunStatus;
  currentStepLabel: string | null;
  failureCode: string | null;
  failureMessage: string | null;
  startedAt: string;
  updatedAt: string;
  finishedAt: string | null;
}

export interface TimelineEvent {
  id: string;
  caseId: string;
  category: TimelineCategory;
  eventType: string;
  title: string;
  detail: string | null;
  actorLabel: string;
  occurredAt: string;
  metadata?: Record<string, string | number | boolean | null>;
}

export interface CaseListItem {
  id: string;
  caseNumber: string;
  orderId: string;
  orderNumber: string;
  customerCompany: string;
  productName: string;
  productSku: string;
  componentId: string | null;
  componentCode: string | null;
  componentName: string | null;
  caseType: CaseType;
  status: CaseStatus;
  affectedQuantity: number;
  createdAt: string;
  updatedAt: string;
}

export interface CaseDetail {
  id: string;
  caseNumber: string;
  caseType: CaseType;
  status: CaseStatus;
  order: OrderDetail;
  orderItemId: string;
  affectedProduct: {
    sku: string;
    productName: string;
    variant: string;
  };
  component: BomComponent | null;
  affectedQuantity: number;
  description: string;
  requestedEvidenceType: EvidenceType | null;
  evidenceRequestNote: string | null;
  activeRun: AgentRun | null;
  latestRun: AgentRun | null;
  evidences: EvidenceItem[];
  proposal: ResolutionProposal | null;
  resolutionAction: ResolutionAction | null;
  timeline: TimelineEvent[];
  createdByEmail: string;
  createdAt: string;
  updatedAt: string;
  closedAt: string | null;
}

export interface CaseListQuery {
  status?: CaseStatus | '';
  caseType?: CaseType | '';
  q?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

export interface CreateCaseInput {
  orderId: string;
  orderItemId: string;
  caseType: CaseType;
  componentId: string | null;
  affectedQuantity: number;
  description: string;
}

export type ApiErrorCode = import('../api/generated/solvio-v1').components['schemas']['Error']['code'];

export interface ApiErrorPayload {
  code: ApiErrorCode;
  message: string;
  details?: Record<string, unknown> | Record<string, unknown>[];
  requestId?: string;
}
