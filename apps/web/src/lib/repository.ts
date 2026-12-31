import type {
  ActivityEntry,
  Agreement,
  ApiEndpointDoc,
  CommercialTransaction,
  Counterparty,
  DemoNotification,
  EvidenceRecord,
  ExecutionEvent,
  Obligation,
  ReconciliationCase,
  SettlementRecord,
  SimulatedApiKey,
  TeamMember,
  WebhookDelivery,
  WebhookEndpoint,
  Workspace,
  WorkspaceSettings,
} from "./types";

/**
 * Data snapshot contract decoupling the UI from the underlying source.
 * Demo data implements this contract today; future Go API adapters can satisfy
 * the same domain models once commercial endpoints exist under /api/v1/.
 */
export interface AccordRailSnapshot {
  workspaces: Workspace[];
  counterparties: Counterparty[];
  agreements: Agreement[];
  obligations: Obligation[];
  transactions: CommercialTransaction[];
  events: ExecutionEvent[];
  evidence: EvidenceRecord[];
  reconciliationCases: ReconciliationCase[];
  settlements: SettlementRecord[];
  activity: ActivityEntry[];
  apiEndpoints: ApiEndpointDoc[];
  webhooks: WebhookEndpoint[];
  webhookDeliveries: WebhookDelivery[];
  apiKeys: SimulatedApiKey[];
  team: TeamMember[];
  notifications: DemoNotification[];
  settings: WorkspaceSettings;
}

export interface AccordRailDataSource {
  readonly mode: "demo" | "api";
  loadSnapshot(): Promise<AccordRailSnapshot>;
}
