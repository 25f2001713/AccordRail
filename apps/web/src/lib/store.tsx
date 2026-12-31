"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import {
  DEMO_WORKSPACE_OWNER_ORG_ID,
  INITIAL_DEMO_SNAPSHOT,
} from "./demo-data";
import type { AccordRailSnapshot } from "./repository";
import type {
  Agreement,
  CurrencyCode,
  EvidenceRecord,
  EvidenceType,
  EvidenceVerificationStatus,
  ObligationStatus,
  ReconciliationResolutionStatus,
  SettlementStatus,
  WorkspaceSettings,
} from "./types";

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: "success" | "info" | "warning";
}

export interface CreateAgreementInput {
  reference: string;
  title: string;
  counterpartyId: string;
  category: string;
  effectiveDate: string;
  expiryDate: string;
  sku: string;
  itemDescription: string;
  quantity: number;
  unit: string;
  unitPriceMinor: number;
  currency: CurrencyCode;
  paymentTerms: string;
}

export interface SimulatedUploadInput {
  title: string;
  type: EvidenceType;
  transactionId: string;
  obligationId?: string;
  fileName: string;
  sizeBytes: number;
}

interface DemoStoreContextValue {
  data: AccordRailSnapshot;
  activeWorkspaceId: string;
  setActiveWorkspaceId: (id: string) => void;
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, "id">) => void;
  dismissToast: (id: string) => void;
  getCounterpartyName: (orgId: string) => string;
  getAgreementById: (id: string) => Agreement | undefined;
  createAgreement: (input: CreateAgreementInput) => Agreement;
  updateObligationStatus: (
    id: string,
    status: ObligationStatus,
    completionPercent: number,
  ) => void;
  retryExecutionEvent: (id: string) => void;
  reviewEvidence: (
    id: string,
    status: EvidenceVerificationStatus,
    note: string,
  ) => void;
  simulateEvidenceUpload: (input: SimulatedUploadInput) => EvidenceRecord;
  updateReconciliationStatus: (
    id: string,
    status: ReconciliationResolutionStatus,
    note?: string,
  ) => void;
  advanceSettlementStatus: (
    id: string,
    status: SettlementStatus,
    note: string,
  ) => void;
  createSimulatedApiKey: (
    name: string,
    environment: "demo" | "sandbox",
    scopes: string[],
  ) => void;
  revokeSimulatedApiKey: (id: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  updateSettings: (patch: Partial<WorkspaceSettings>) => void;
  inviteTeamMember: (
    name: string,
    email: string,
    role: "Operations" | "Finance" | "Developer" | "Viewer",
  ) => void;
}

const DemoStoreContext = createContext<DemoStoreContextValue | null>(null);

export function DemoStoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AccordRailSnapshot>(INITIAL_DEMO_SNAPSHOT);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>(
    INITIAL_DEMO_SNAPSHOT.workspaces[0].id,
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastMessage, "id">) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const getCounterpartyName = useCallback(
    (orgId: string) => {
      if (orgId === DEMO_WORKSPACE_OWNER_ORG_ID)
        return data.settings.organizationName;
      return data.counterparties.find((c) => c.id === orgId)?.name ?? orgId;
    },
    [data.counterparties, data.settings.organizationName],
  );

  const getAgreementById = useCallback(
    (id: string) => data.agreements.find((a) => a.id === id),
    [data.agreements],
  );

  const createAgreement = useCallback(
    (input: CreateAgreementInput): Agreement => {
      const now = new Date().toISOString();
      const id = `agr_${Date.now()}`;
      const valueMinor = input.quantity * input.unitPriceMinor;
      const newAgreement: Agreement = {
        id,
        reference: input.reference.trim(),
        title: input.title.trim(),
        buyerOrgId: DEMO_WORKSPACE_OWNER_ORG_ID,
        supplierOrgId: input.counterpartyId,
        counterpartyId: input.counterpartyId,
        status: "draft",
        effectiveDate: `${input.effectiveDate}T00:00:00Z`,
        expiryDate: `${input.expiryDate}T00:00:00Z`,
        value: { minorUnits: valueMinor, currency: input.currency },
        currentVersion: 1,
        owner: "Elena Rostova",
        category: input.category,
        createdAt: now,
        updatedAt: now,
        versions: [
          {
            version: 1,
            effectiveAt: `${input.effectiveDate}T00:00:00Z`,
            createdBy: "Elena Rostova (Demo)",
            changeSummary: "Initial draft created in demo workspace.",
            paymentTerms: input.paymentTerms,
            deliveryCriteria: "To be confirmed upon proposal",
            acceptanceCriteria: "Standard receiving verification",
            lineItems: [
              {
                sku: input.sku.trim(),
                description: input.itemDescription.trim(),
                quantity: input.quantity,
                unit: input.unit.trim(),
                unitPrice: {
                  minorUnits: input.unitPriceMinor,
                  currency: input.currency,
                },
              },
            ],
          },
        ],
      };

      setData((prev) => ({
        ...prev,
        agreements: [newAgreement, ...prev.agreements],
        activity: [
          {
            id: `act_${Date.now()}`,
            timestamp: now,
            actor: "Demo Operator",
            orgName: prev.settings.organizationName,
            action: `Created draft agreement ${newAgreement.reference}`,
            resourceType: "agreement",
            resourceRef: newAgreement.reference,
            href: `/console/agreements/${newAgreement.id}`,
          },
          ...prev.activity,
        ],
      }));
      pushToast({
        title: "Agreement created (demo state)",
        description: `${newAgreement.reference} saved locally in this browser session.`,
        tone: "success",
      });
      return newAgreement;
    },
    [pushToast],
  );

  const updateObligationStatus = useCallback(
    (id: string, status: ObligationStatus, completionPercent: number) => {
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        obligations: prev.obligations.map((obl) =>
          obl.id === id
            ? { ...obl, status, completionPercent, updatedAt: now }
            : obl,
        ),
      }));
      pushToast({
        title: "Obligation updated",
        description: `Status changed to ${status.replaceAll("_", " ")} (${completionPercent}%).`,
        tone: "success",
      });
    },
    [pushToast],
  );

  const retryExecutionEvent = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        events: prev.events.map((evt) => {
          if (evt.id !== id) return evt;
          const nextAttempt = evt.retryCount + 1;
          return {
            ...evt,
            processingStatus: "processed",
            retryCount: nextAttempt,
            history: [
              ...evt.history,
              {
                attempt: nextAttempt,
                timestamp: now,
                status: "processed",
                message: "Simulated manual replay succeeded in demo console.",
              },
            ],
          };
        }),
      }));
      pushToast({
        title: "Event replayed (simulated)",
        description: `Event ${id} marked processed in demo state.`,
        tone: "info",
      });
    },
    [pushToast],
  );

  const reviewEvidence = useCallback(
    (id: string, status: EvidenceVerificationStatus, note: string) => {
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        evidence: prev.evidence.map((ev) =>
          ev.id === id
            ? {
                ...ev,
                verificationStatus: status,
                reviewHistory: [
                  ...ev.reviewHistory,
                  {
                    timestamp: now,
                    actor: "Demo Operator",
                    status,
                    note: note.trim() || `Marked ${status} in demo workspace.`,
                  },
                ],
              }
            : ev,
        ),
      }));
      pushToast({
        title: `Evidence ${status}`,
        description: "Recorded in local review history (demo state).",
        tone: status === "rejected" ? "warning" : "success",
      });
    },
    [pushToast],
  );

  const simulateEvidenceUpload = useCallback(
    (input: SimulatedUploadInput): EvidenceRecord => {
      const now = new Date().toISOString();
      const idx = data.evidence.length + 301;
      const record: EvidenceRecord = {
        id: `ev_sim_${Date.now()}`,
        reference: `EV-DEMO-${idx}`,
        type: input.type,
        title: input.title.trim(),
        transactionId: input.transactionId,
        obligationId: input.obligationId || undefined,
        submittedByOrgId: DEMO_WORKSPACE_OWNER_ORG_ID,
        submittedBy: "Demo Operator",
        source: "portal_upload",
        verificationStatus: "submitted",
        fileName: input.fileName,
        mimeType: input.fileName.endsWith(".json")
          ? "application/json"
          : "application/pdf",
        sizeBytes: input.sizeBytes || 128400,
        sha256Preview: "demo0000…sim999",
        uploadedAt: now,
        simulated: true,
        reviewHistory: [
          {
            timestamp: now,
            actor: "Demo Operator",
            status: "submitted",
            note: "Simulated local metadata entry (no file uploaded to object storage).",
          },
        ],
      };

      setData((prev) => ({
        ...prev,
        evidence: [record, ...prev.evidence],
      }));
      pushToast({
        title: "Simulated upload recorded",
        description: `${record.reference} added to demo state without calling S3/MinIO.`,
        tone: "info",
      });
      return record;
    },
    [data.evidence.length, pushToast],
  );

  const updateReconciliationStatus = useCallback(
    (id: string, status: ReconciliationResolutionStatus, note?: string) => {
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        reconciliationCases: prev.reconciliationCases.map((rc) =>
          rc.id === id
            ? {
                ...rc,
                status,
                resolutionNote: note ?? rc.resolutionNote,
                resolvedAt: status === "resolved" ? now : rc.resolvedAt,
              }
            : rc,
        ),
      }));
      pushToast({
        title: "Reconciliation case updated",
        description: `Case status set to ${status.replaceAll("_", " ")}.`,
        tone: status === "resolved" ? "success" : "info",
      });
    },
    [pushToast],
  );

  const advanceSettlementStatus = useCallback(
    (id: string, status: SettlementStatus, note: string) => {
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        settlements: prev.settlements.map((stl) => {
          if (stl.id !== id) return stl;
          return {
            ...stl,
            status,
            confirmedAmount:
              status === "confirmed" ? stl.expectedAmount : stl.confirmedAmount,
            history: [
              ...stl.history,
              {
                timestamp: now,
                status,
                actor: "Demo Operator",
                note,
              },
            ],
          };
        }),
      }));
      pushToast({
        title: "Settlement state updated (simulated)",
        description: `No real payment or bank transfer was initiated.`,
        tone: "info",
      });
    },
    [pushToast],
  );

  const createSimulatedApiKey = useCallback(
    (name: string, environment: "demo" | "sandbox", scopes: string[]) => {
      const suffix = Math.random().toString(16).slice(2, 6);
      setData((prev) => ({
        ...prev,
        apiKeys: [
          {
            id: `key_sim_${Date.now()}`,
            name: name.trim(),
            prefix: `ar_${environment}_sim_••••••${suffix}`,
            environment,
            scopes,
            createdAt: new Date().toISOString(),
          },
          ...prev.apiKeys,
        ],
      }));
      pushToast({
        title: "Simulated key placeholder created",
        description: "No real API credential was generated or stored.",
        tone: "info",
      });
    },
    [pushToast],
  );

  const revokeSimulatedApiKey = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        apiKeys: prev.apiKeys.filter((k) => k.id !== id),
      }));
      pushToast({
        title: "Simulated key removed",
        tone: "warning",
      });
    },
    [pushToast],
  );

  const markNotificationRead = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n,
      ),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const updateSettings = useCallback(
    (patch: Partial<WorkspaceSettings>) => {
      setData((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
      pushToast({
        title: "Settings updated (demo state)",
        description: "Saved locally for this browser session.",
        tone: "success",
      });
    },
    [pushToast],
  );

  const inviteTeamMember = useCallback(
    (
      name: string,
      email: string,
      role: "Operations" | "Finance" | "Developer" | "Viewer",
    ) => {
      setData((prev) => ({
        ...prev,
        team: [
          ...prev.team,
          {
            id: `usr_sim_${Date.now()}`,
            name: name.trim(),
            email: email.trim(),
            role,
            status: "invited",
            lastActiveAt: new Date().toISOString(),
          },
        ],
      }));
      pushToast({
        title: "Invite simulated",
        description: `${email} added as ${role} (no email sent).`,
        tone: "info",
      });
    },
    [pushToast],
  );

  const value = useMemo<DemoStoreContextValue>(
    () => ({
      data,
      activeWorkspaceId,
      setActiveWorkspaceId,
      toasts,
      pushToast,
      dismissToast,
      getCounterpartyName,
      getAgreementById,
      createAgreement,
      updateObligationStatus,
      retryExecutionEvent,
      reviewEvidence,
      simulateEvidenceUpload,
      updateReconciliationStatus,
      advanceSettlementStatus,
      createSimulatedApiKey,
      revokeSimulatedApiKey,
      markNotificationRead,
      markAllNotificationsRead,
      updateSettings,
      inviteTeamMember,
    }),
    [
      data,
      activeWorkspaceId,
      toasts,
      pushToast,
      dismissToast,
      getCounterpartyName,
      getAgreementById,
      createAgreement,
      updateObligationStatus,
      retryExecutionEvent,
      reviewEvidence,
      simulateEvidenceUpload,
      updateReconciliationStatus,
      advanceSettlementStatus,
      createSimulatedApiKey,
      revokeSimulatedApiKey,
      markNotificationRead,
      markAllNotificationsRead,
      updateSettings,
      inviteTeamMember,
    ],
  );

  return (
    <DemoStoreContext.Provider value={value}>
      {children}
    </DemoStoreContext.Provider>
  );
}

export function useDemoStore(): DemoStoreContextValue {
  const ctx = useContext(DemoStoreContext);
  if (!ctx) {
    throw new Error("useDemoStore must be used inside DemoStoreProvider");
  }
  return ctx;
}
