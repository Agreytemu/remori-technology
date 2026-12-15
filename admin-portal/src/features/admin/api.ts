import { apiRequest } from "@/lib/api";

export type DashboardSummary = {
  pendingReviews: number;
  openSupportReports: number;
  activeMembers: number;
  activeGroups: number;
  publishedProjects: number;
  publishedDocuments: number;
  asOf: string;
};

export type IdentityReview = {
  id: string;
  requestType: "create_group" | "become_leader";
  groupName: string;
  groupReference: string | null;
  status: string;
  assigneeId: string | null;
  submittedAt: string;
  reviewedAt: string | null;
  applicant: { name: string; maskedPhone: string };
};

export type IdentityReviewDetail = IdentityReview & {
  consentToIdentityReview: boolean;
  applicantVisibleNote: string | null;
  internalNote: string | null;
  applicant: { id: string; name: string; maskedPhone: string };
  evidence: Array<{ id: string; type: string; contentType: string; byteSize: number; sha256: string; createdAt: string }>;
};

export type SupportReport = {
  id: string;
  category: string;
  description: string;
  appVersion: string;
  platform: string;
  platformVersion: string;
  status: "open" | "in_progress" | "resolved" | "closed";
  assigneeUserId: string | null;
  internalNote: string | null;
  reporter: string | null;
  createdAt: string;
};

export type AdminUser = {
  id: string;
  fullName: string;
  maskedPhone: string;
  status: string;
  identityStatus: string;
  createdAt: string;
};

export type AdminGroup = {
  id: string;
  name: string;
  status: string;
  currency: string;
  memberCount: number;
  createdAt: string;
};

export type AuditEvent = {
  id: string;
  actor: string;
  action: string;
  resourceType: string;
  resourceId: string | null;
  requestId: string | null;
  details: unknown;
  createdAt: string;
};

export type HealthDetails = {
  database: string;
  smsMode: string;
  carrierIntegration: string;
  evidenceStorage: string;
  migrationsApplied: boolean;
  checkedAt: string;
};

export type Provider = {
  id: string;
  name: string;
  aliases: string[];
  officialWebsite: string | null;
  products: ("airtime" | "bundle")[];
  capabilities: {
    barcodeScan?: boolean;
    voucherValidation: boolean;
    redemption: boolean;
    balance?: boolean;
    balanceLookup?: boolean;
  };
};

export type AdminFinanceOverview = {
  summary: {
    groups: number;
    groupsWithFinance: number;
    totalShares: number;
    currencyTotals: Record<string, { shareValue: number; outstandingBalance: number }>;
    activeLoans: number;
    pendingApplications: number;
  };
  groups: Array<{
    id: string;
    name: string;
    status: string;
    currency: string;
    memberCount: number;
    totalShares: number;
    shareValue: number;
    activeLoans: number;
    outstandingBalance: number;
    pendingApplications: number;
    lastActivity: string | null;
  }>;
  pendingApplications: Array<{
    id: string;
    groupName: string;
    currency: string;
    amount: number;
    status: string;
    createdAt: string;
  }>;
  asOf: string;
};

export type AdminFinanceProviders = {
  financialProviders: Array<{
    id: string;
    name: string;
    status: "connected" | "disabled" | "not_configured";
    enabled: boolean;
    credentialsConfigured: boolean;
    callbackUrl: string | null;
    lastTestedAt: string | null;
    lastTestSucceeded: boolean;
    updatedAt: string | null;
  }>;
  carrierProviders: Array<{
    id: string;
    name: string;
    aliases: string[];
    officialWebsite: string | null;
    products: ("airtime" | "bundle")[];
    capabilities: {
      barcodeScan: boolean;
      voucherValidation: boolean;
      redemption: boolean;
      balanceLookup: boolean;
    };
    status: "connected" | "catalog_only";
  }>;
  checkedAt: string;
};

export type AdminProviderTransaction = {
  id: string;
  groupId: string;
  groupName: string;
  memberId: string;
  memberName: string;
  kind: "share_contribution" | "loan_repayment" | "member_payout";
  amount: number;
  fee: number;
  currency: string;
  status: string;
  providerTransactionId: string | null;
  createdAt: string;
};

export function getDashboardSummary() {
  return apiRequest<DashboardSummary>("/admin/dashboard/summary");
}

export function listIdentityReviews(status?: string) {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return apiRequest<IdentityReview[]>(`/admin/identity-reviews${query}`);
}

export function getIdentityReview(id: string) {
  return apiRequest<IdentityReviewDetail>(`/admin/identity-reviews/${id}`);
}

export function decideIdentityReview(id: string, body: {
  decision: "approve" | "reject" | "request_more_information";
  internalNote: string;
  applicantVisibleNote?: string;
  stepUpPassword: string;
}) {
  return apiRequest<{ id: string; status: string }>(`/admin/identity-reviews/${id}/decision`, {
    method: "POST",
    body,
  });
}

export function listSupportReports(status?: string) {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return apiRequest<SupportReport[]>(`/admin/support/reports${query}`);
}

export function updateSupportReport(id: string, body: { status?: SupportReport["status"]; internalNote?: string }) {
  return apiRequest<{ id: string }>(`/admin/support/reports/${id}`, { method: "PATCH", body });
}

export function listUsers(search = "") {
  const query = search ? `?search=${encodeURIComponent(search)}` : "";
  return apiRequest<AdminUser[]>(`/admin/users${query}`);
}

export function listGroups() {
  return apiRequest<AdminGroup[]>("/admin/groups");
}

export function getAdminFinanceOverview() {
  return apiRequest<AdminFinanceOverview>("/admin/finance/overview");
}

export function getAdminFinanceProviders() {
  return apiRequest<AdminFinanceProviders>("/admin/finance/providers");
}

export function saveAblinerConfig(input: {
  apiKey?: string;
  webhookSecret?: string;
  callbackUrl: string;
}) {
  return apiRequest<{ id: string; credentialsConfigured: boolean; enabled: boolean }>(
    "/admin/finance/providers/abliner",
    { method: "PUT", body: input }
  );
}

export function testAblinerConnection() {
  return apiRequest<{ connected: boolean; balance: number; currency: string }>(
    "/admin/finance/providers/abliner/test",
    { method: "POST" }
  );
}

export function setAblinerEnabled(enabled: boolean) {
  return apiRequest<{ id: string; enabled: boolean }>(
    "/admin/finance/providers/abliner/enabled",
    { method: "PATCH", body: { enabled } }
  );
}

export function getAdminProviderTransactions() {
  return apiRequest<AdminProviderTransaction[]>("/admin/finance/providers/transactions");
}

export function listAuditEvents() {
  return apiRequest<AuditEvent[]>("/admin/audit/events");
}

export function getHealthDetails() {
  return apiRequest<HealthDetails>("/admin/health/details");
}

export function listProviders() {
  return apiRequest<{ providers: Provider[] }>("/providers");
}
