export type CurrencyCode = "USD" | "EUR" | "GBP" | "INR";

/**
 * Exact monetary amount stored as integer minor units (e.g. cents) to avoid
 * floating-point arithmetic across commercial calculations.
 */
export interface Money {
  minorUnits: number;
  currency: CurrencyCode;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  role: string;
  region: string;
  environment: "demo" | "sandbox";
}

export type CounterpartyStatus = "active" | "pending_review" | "restricted";

export interface Counterparty {
  id: string;
  reference: string;
  name: string;
  legalName: string;
  type: "buyer" | "supplier" | "logistics" | "distributor";
  status: CounterpartyStatus;
  country: string;
  primaryContactName: string;
  primaryContactRole: string;
  relationshipSince: string; // UTC ISO date
  paymentTermsDefault: string;
  erpSystem: string;
  lastActivityAt: string; // UTC ISO timestamp
}

export type AgreementStatus =
  "draft" | "proposed" | "active" | "expiring" | "expired" | "terminated";

export interface AgreementLineItem {
  sku: string;
  description: string;
  quantity: number;
  unit: string;
  unitPrice: Money;
}

export interface AgreementVersion {
  version: number;
  effectiveAt: string;
  createdBy: string;
  changeSummary: string;
  lineItems: AgreementLineItem[];
  paymentTerms: string;
  deliveryCriteria: string;
  acceptanceCriteria: string;
}

export interface Agreement {
  id: string;
  reference: string;
  title: string;
  buyerOrgId: string;
  supplierOrgId: string;
  counterpartyId: string;
  status: AgreementStatus;
  effectiveDate: string; // UTC ISO date
  expiryDate: string; // UTC ISO date
  value: Money;
  currentVersion: number;
  versions: AgreementVersion[];
  owner: string;
  category: string;
  createdAt: string;
  updatedAt: string;
}

export type ObligationStatus =
  | "pending"
  | "in_progress"
  | "partially_completed"
  | "completed"
  | "overdue"
  | "disputed";

export type ObligationPriority = "low" | "medium" | "high" | "critical";

export interface Obligation {
  id: string;
  reference: string;
  agreementId: string;
  transactionId: string;
  responsibleOrgId: string;
  title: string;
  description: string;
  expectedQuantity?: number;
  actualQuantity?: number;
  unit?: string;
  dueDate: string; // UTC ISO date
  status: ObligationStatus;
  priority: ObligationPriority;
  completionPercent: number;
  evidenceIds: string[];
  updatedAt: string;
}

export type LifecycleStageKey =
  | "agreement"
  | "obligation"
  | "execution"
  | "evidence"
  | "reconciliation"
  | "settlement";

export type StageState = "completed" | "active" | "pending" | "blocked";

export interface TransactionStageStatus {
  key: LifecycleStageKey;
  label: string;
  state: StageState;
  summary: string;
  updatedAt?: string;
}

export type TransactionStatus =
  | "active"
  | "in_fulfilment"
  | "reconciling"
  | "exception"
  | "ready_for_settlement"
  | "settled"
  | "cancelled";

export interface CommercialTransaction {
  id: string;
  reference: string;
  agreementId: string;
  agreementVersion: number;
  buyerOrgId: string;
  supplierOrgId: string;
  counterpartyId: string;
  title: string;
  value: Money;
  currentStage: LifecycleStageKey;
  status: TransactionStatus;
  stages: TransactionStageStatus[];
  contractedQty: number;
  deliveredQty: number;
  acceptedQty: number;
  invoicedQty: number;
  unit: string;
  unitPrice: Money;
  createdAt: string;
  lastActivityAt: string;
}

export type EventProcessingStatus =
  "processed" | "pending" | "retrying" | "failed";

export interface EventProcessingAttempt {
  attempt: number;
  timestamp: string;
  status: EventProcessingStatus;
  message: string;
}

export interface ExecutionEvent {
  id: string;
  eventType: string;
  transactionId: string;
  obligationId?: string;
  sourceOrgId: string;
  sourceSystem: string;
  externalRef: string;
  occurredAt: string;
  receivedAt: string;
  processingStatus: EventProcessingStatus;
  retryCount: number;
  maxRetries: number;
  payload: Record<string, unknown>;
  history: EventProcessingAttempt[];
}

export type EvidenceType =
  | "delivery_receipt"
  | "inspection_report"
  | "invoice"
  | "quality_certificate"
  | "acceptance_confirmation"
  | "bill_of_lading";

export type EvidenceVerificationStatus =
  "submitted" | "under_review" | "verified" | "rejected" | "superseded";

export interface EvidenceReviewEntry {
  timestamp: string;
  actor: string;
  status: EvidenceVerificationStatus;
  note: string;
}

export interface EvidenceRecord {
  id: string;
  reference: string;
  type: EvidenceType;
  title: string;
  transactionId: string;
  obligationId?: string;
  submittedByOrgId: string;
  submittedBy: string;
  source: "portal_upload" | "api_ingestion" | "erp_sync";
  verificationStatus: EvidenceVerificationStatus;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  sha256Preview: string;
  uploadedAt: string;
  simulated?: boolean;
  reviewHistory: EvidenceReviewEntry[];
}

export type DiscrepancyCategory =
  | "delivery_shortfall"
  | "acceptance_shortfall"
  | "invoice_overcharge"
  | "price_mismatch"
  | "missing_evidence";

export type ReconciliationResolutionStatus =
  "open" | "investigating" | "resolved" | "escalated";

export interface ReconciliationCase {
  id: string;
  runReference: string;
  transactionId: string;
  agreementId: string;
  ruleSetVersion: string;
  executedAt: string;
  category: DiscrepancyCategory;
  status: ReconciliationResolutionStatus;
  severity: "low" | "medium" | "high";
  expectedValue: string;
  actualValue: string;
  varianceAmount: Money;
  explanation: string;
  missingEvidenceNote?: string;
  assignedTo: string;
  resolutionNote?: string;
  resolvedAt?: string;
  matchedChecks: number;
  unmatchedChecks: number;
}

export type SettlementStatus =
  | "draft"
  | "pending_approval"
  | "approved"
  | "handed_off"
  | "partially_confirmed"
  | "confirmed"
  | "on_hold";

export interface SettlementStatusHistory {
  timestamp: string;
  status: SettlementStatus;
  actor: string;
  note: string;
}

export interface SettlementRecord {
  id: string;
  reference: string;
  transactionId: string;
  counterpartyId: string;
  expectedAmount: Money;
  confirmedAmount: Money;
  status: SettlementStatus;
  scheduledDate: string; // UTC ISO date
  externalSystem: string;
  idempotencyKey: string;
  approvalRequiredFrom: string;
  history: SettlementStatusHistory[];
}

export interface ActivityEntry {
  id: string;
  timestamp: string;
  actor: string;
  orgName: string;
  action: string;
  resourceType:
    | "agreement"
    | "obligation"
    | "transaction"
    | "event"
    | "evidence"
    | "reconciliation"
    | "settlement";
  resourceRef: string;
  href: string;
}

export interface ApiEndpointDoc {
  id: string;
  method: "GET" | "POST" | "PATCH";
  path: string;
  group: string;
  summary: string;
  status: "implemented" | "planned";
  auth: string;
  idempotent: boolean;
  sampleCurl: string;
  sampleResponse: Record<string, unknown>;
}

export interface WebhookEndpoint {
  id: string;
  url: string;
  events: string[];
  status: "active" | "paused";
  lastDeliveryAt: string;
  lastResponseCode: number;
  successRatePercent: number;
}

export interface WebhookDelivery {
  id: string;
  webhookId: string;
  eventType: string;
  transactionRef: string;
  statusCode: number;
  latencyMs: number;
  deliveredAt: string;
  status: "succeeded" | "failed";
}

export interface SimulatedApiKey {
  id: string;
  name: string;
  prefix: string;
  environment: "demo" | "sandbox";
  scopes: string[];
  createdAt: string;
  lastUsedAt?: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: "Owner" | "Operations" | "Finance" | "Developer" | "Viewer";
  status: "active" | "invited";
  lastActiveAt: string;
}

export interface DemoNotification {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
  href: string;
  severity: "info" | "warning" | "error";
}

export interface WorkspaceSettings {
  organizationName: string;
  organizationRef: string;
  legalEntityPlaceholder: string;
  defaultCurrency: CurrencyCode;
  timezone: string;
  apiBaseUrl: string;
  requireDualApprovalForSettlement: boolean;
  strictTenantHeaderCheck: boolean;
  notifyOnDiscrepancy: boolean;
  notifyOnEvidenceRejection: boolean;
  notifyOnEventFailure: boolean;
  dailyDigestEnabled: boolean;
  retentionDays: number;
}
