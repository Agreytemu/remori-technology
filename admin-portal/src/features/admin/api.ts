import { API_BASE_URL, apiRequest } from "@/lib/api";

export type DashboardSummary = {
  pendingReviews: number;
  openSupportReports: number;
  totalUsers: number;
  activeUsers: number;
  pendingUsers: number;
  newUsers30Days: number;
  activeMembers: number;
  totalGroups: number;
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

export type AdminUserDetail = {
  user: {
    id: string;
    fullName: string;
    phone: string;
    status: string;
    identityStatus: string;
    phoneVerifiedAt: string | null;
    identityVerifiedAt: string | null;
    createdAt: string;
    updatedAt: string;
    lastLoginAt: string | null;
  };
  memberships: Array<{
    id: string;
    groupId: string;
    groupName: string;
    groupStatus: string;
    currency: string;
    role: string;
    membershipStatus: string;
    joinedAt: string;
    memberNumber: string | null;
    address: string | null;
    dateOfBirth: string | null;
    profileStatus: string | null;
  }>;
  financialTotals: Array<{
    currency: string;
    contributions: number;
    shareCount: number;
    shareValue: number;
    outstandingLoans: number;
    loanRepayments: number;
    dividendsReceived: number;
    memberPayouts: number;
  }>;
  security: {
    activeSessionCount: number;
    devices: Array<{
      id: string;
      name: string;
      platform: string;
      createdAt: string;
      lastActiveAt: string;
      revokedAt: string | null;
      pinConfigured: boolean;
    }>;
  };
};

export type AdminUserFinancialRecord = {
  id: string;
  groupId: string | null;
  groupName: string | null;
  kind: string;
  amount: number;
  currency: string;
  status: string;
  reference: string | null;
  feeAmount: number;
  shares: number | null;
  createdAt: string;
};

export type AdminUserActivityEvent = {
  id: string;
  eventType: string;
  resourceType: string;
  resourceId: string | null;
  occurredAt: string;
  actorType: string;
  actorName: string | null;
};

export type AdminUserHistoryPage<T> = {
  records?: T[];
  events?: T[];
  page: { limit: number; offset: number; hasMore: boolean; nextOffset: number | null };
};

export type AdminUserFilters = {
  status?: string;
  identityStatus?: string;
  limit?: number;
  offset?: number;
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

export type WhatsappConnectionStatus =
  | "disconnected"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "logged_out"
  | "error"
  | "waiting_for_lock";

export type WhatsappConnectionState = {
  accountId: string;
  desiredState: "connected" | "disconnected";
  status: WhatsappConnectionStatus;
  connectedPhone: string | null;
  connectedJid: string | null;
  lastConnectedAt: string | null;
  lastDisconnectedAt: string | null;
  qrExpiresAt: string | null;
  retryCount: number;
  lastErrorCode: string | null;
  hasCredentials: boolean;
  lockOwner: string | null;
};

export type WhatsappMonitoringSummary = {
  generatedAt: string;
  queue: {
    pending: number;
    processing: number;
    failed: number;
    dead: number;
    sentAcceptedByWhatsAppLast24Hours: number;
    otpAcceptedByWhatsAppLast24Hours: number;
  };
  operationalEvents: Record<string, { last24Hours: number; last7Days: number }>;
  conversations: {
    active: number;
    awaitingPin: number;
    supportFlow: number;
    dataView: number;
    unreadable: number;
  };
  deliveryConfirmationAvailable: false;
};

export type WhatsappQr =
  | { status: "ready"; dataUrl: string; expiresAt: string }
  | { status: "pending"; dataUrl: null; expiresAt: null };

export type WhatsappMessageHistory = {
  id: string;
  idempotencyKey: string;
  phone: string;
  kind: string;
  status: string;
  attempts: number;
  waMessageId: string | null;
  lastErrorCode: string | null;
  createdAt: string;
  updatedAt: string;
  sentAt: string | null;
  metadata: Record<string, unknown>;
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
    missingEnvironmentVariables?: string[];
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

export function listUsers(search = "", filters: AdminUserFilters = {}) {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (filters.status) params.set("status", filters.status);
  if (filters.identityStatus) params.set("identityStatus", filters.identityStatus);
  if (filters.limit !== undefined) params.set("limit", String(filters.limit));
  if (filters.offset !== undefined) params.set("offset", String(filters.offset));
  const query = params.size > 0 ? `?${params.toString()}` : "";
  return apiRequest<AdminUser[]>(`/admin/users${query}`);
}

export function getAdminUser(userId: string) {
  return apiRequest<AdminUserDetail>(`/admin/users/${encodeURIComponent(userId)}`);
}

export function listAdminUserFinancialRecords(userId: string, limit = 25, offset = 0) {
  const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
  return apiRequest<AdminUserHistoryPage<AdminUserFinancialRecord>>(
    `/admin/users/${encodeURIComponent(userId)}/financial-records?${params.toString()}`
  );
}

export function listAdminUserActivity(userId: string, limit = 25, offset = 0) {
  const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
  return apiRequest<AdminUserHistoryPage<AdminUserActivityEvent>>(
    `/admin/users/${encodeURIComponent(userId)}/activity?${params.toString()}`
  );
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

export function getWhatsappStatus() {
  return apiRequest<WhatsappConnectionState>("/admin/whatsapp/status");
}

export function getWhatsappMonitoring() {
  return apiRequest<WhatsappMonitoringSummary>("/admin/whatsapp/monitoring");
}

export function startWhatsapp() {
  return apiRequest<WhatsappConnectionState>("/admin/whatsapp/start", {
    method: "POST",
  });
}

export function getWhatsappQr() {
  return apiRequest<WhatsappQr>("/admin/whatsapp/qr");
}

export function disconnectWhatsapp() {
  return apiRequest<WhatsappConnectionState>("/admin/whatsapp/disconnect", {
    method: "POST",
  });
}

export function logoutWhatsapp() {
  return apiRequest<WhatsappConnectionState>("/admin/whatsapp/logout", {
    method: "POST",
  });
}

export function reconnectWhatsapp() {
  return apiRequest<WhatsappConnectionState>("/admin/whatsapp/reconnect", {
    method: "POST",
  });
}

export function sendWhatsappMessage(input: {
  phone: string;
  kind: "text" | "transaction" | "announcement" | "contribution" | "shares" | "loan" | "repayment" | "withdrawal";
  fields: { body?: string; title?: string; amount?: number; currency?: string; reference?: string; groupName?: string; status?: string };
  idempotencyKey: string;
}) {
  return apiRequest<{ id: string; status: string; duplicate: boolean }>(
    "/admin/whatsapp/messages",
    { method: "POST", body: input }
  );
}

export function getWhatsappMessageHistory(limit = 50) {
  return apiRequest<WhatsappMessageHistory[]>(`/admin/whatsapp/messages?limit=${limit}`);
}

export function listProviders() {
  return apiRequest<{ providers: Provider[] }>("/providers");
}

export type GroupApplicationSummary = {
  id: string;
  groupName: string;
  registrationStatus: string;
  status: string;
  platformActivationStatus: string;
  adminNotes: string;
  approvedGroupId: string | null;
  applicantName: string;
  applicantPhone: string;
  documentCount: number;
  memberCount: number;
  createdAt: string;
  updatedAt: string;
};

export type GroupApplicationDocument = {
  id: string;
  kind: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  verificationStatus: string;
  reviewerNote: string;
  reviewedAt: string | null;
  hasContent: boolean;
  createdAt: string;
};

export type GroupApplicationDetail = {
  id: string;
  groupName: string;
  displayName: string;
  description: string;
  groupType: string;
  foundedAt: string;
  region: string;
  district: string;
  ward: string;
  village: string;
  address: string;
  contactPhone: string;
  registrationStatus: string;
  registrationNumber: string;
  registeringAuthority: string;
  registrationDate: string;
  constitutionConfirmed: boolean;
  status: string;
  platformActivationStatus: string;
  adminNotes: string;
  approvedGroupId: string | null;
  applicant: { id: string; name: string; maskedPhone: string };
  createdAt: string;
  updatedAt: string;
  members: Array<{ id: string; fullName: string; phone: string; memberIdNumber: string; role: string }>;
  documents: GroupApplicationDocument[];
  reviews: Array<{
    id: string;
    decision: string;
    internalNote: string;
    applicantVisibleNote: string;
    reviewer: string;
    createdAt: string;
  }>;
};

export type DefaultDocument = {
  key: string;
  title: string;
  description: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  sha256?: string;
  published: boolean;
  uploadedBy?: string;
  createdAt?: string;
  updatedAt: string;
  contentUrl: string;
};

export type AdminMemberSummary = {
  id: string;
  fullName: string;
  maskedPhone: string;
  verificationStatus: string;
  accountStatus: string;
  role: string;
  membershipStatus: string;
  memberNumber: string | null;
  profileStatus: string | null;
  joinedAt: string;
};

export type MemberTransaction = {
  kind: string;
  label: string;
  amount: number;
  status: string;
  createdAt: string;
};

export type AdminMemberDetail = AdminMemberSummary & {
  totals: { shares: number; contributions: number; dividends: number };
  loans: Array<{
    id: string;
    principal: number;
    interest: number;
    outstanding: number;
    status: string;
    disbursedAt: string | null;
  }>;
};

export type GroupInvitation = {
  id: string;
  maxUses: number;
  useCount: number;
  expiresAt: string;
  revokedAt: string | null;
  createdBy: string;
  createdAt: string;
};

export type GroupCode = {
  id: string;
  code: string;
  active: boolean;
  createdBy: string;
  createdAt: string;
  revokedAt: string | null;
};

export type Dispute = {
  id: string;
  groupId: string | null;
  groupName: string | null;
  complainantName: string | null;
  subject: string;
  description: string;
  status: string;
  resolutionNote: string;
  createdAt: string;
};

export type DataTableDefinition = { key: string; table: string; label: string };
export type DataTablePage = {
  data: Array<Record<string, unknown>>;
  meta: { total: number; limit: number; offset: number };
};

export function listGroupApplications(status?: string) {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return apiRequest<GroupApplicationSummary[]>(`/admin/group-applications${query}`);
}

export function getGroupApplication(id: string) {
  return apiRequest<GroupApplicationDetail>(`/admin/group-applications/${id}`);
}

export function reviewGroupApplication(
  id: string,
  body: {
    decision: "under_review" | "request_changes" | "approve" | "reject";
    internalNote: string;
    applicantVisibleNote?: string;
    stepUpPassword: string;
  }
) {
  return apiRequest<{ id: string; status: string }>(`/admin/group-applications/${id}/review`, {
    method: "POST",
    body,
  });
}

export function activateGroupApplication(id: string, stepUpPassword: string) {
  return apiRequest<{ groupId: string; status: string }>(`/admin/group-applications/${id}/activate`, {
    method: "POST",
    body: { stepUpPassword },
  });
}

export function verifyApplicationDocument(
  applicationId: string,
  documentId: string,
  body: { decision: "verified" | "rejected"; note?: string; stepUpPassword: string }
) {
  return apiRequest<{ id: string; verificationStatus: string }>(
    `/admin/group-applications/${applicationId}/documents/${documentId}/verify`,
    { method: "POST", body }
  );
}

export async function openApplicationDocument(applicationId: string, documentId: string) {
  const blob = await apiRequest<Blob>(
    `/admin/group-applications/${applicationId}/documents/${documentId}/content`,
    { responseType: "blob" }
  );
  const url = URL.createObjectURL(blob);
  window.open(url, "_blank", "noopener,noreferrer");
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function defaultDocumentContentUrl() {
  return `${API_BASE_URL}/api/v1/documents/default-katiba/content`;
}

export function getDefaultDocument() {
  return apiRequest<DefaultDocument | null>("/admin/documents/default-katiba");
}

export function uploadDefaultDocument(file: File, title: string, description: string) {
  const body = new FormData();
  body.append("file", file);
  body.append("title", title);
  body.append("description", description);
  return apiRequest<{ key: string; title: string; published: boolean }>("/admin/documents/default-katiba", {
    method: "POST",
    body,
  });
}

export function setDefaultDocumentPublished(published: boolean) {
  return apiRequest<{ published: boolean }>("/admin/documents/default-katiba/published", {
    method: "PATCH",
    body: { published },
  });
}

export function listAdminGroupMembers(groupId: string) {
  return apiRequest<AdminMemberSummary[]>(`/admin/groups/${groupId}/members`);
}

export function getAdminGroupMember(groupId: string, memberId: string) {
  return apiRequest<{ member: AdminMemberDetail; transactions: MemberTransaction[] }>(
    `/admin/groups/${groupId}/members/${memberId}`
  );
}

export function listGroupInvitations(groupId: string) {
  return apiRequest<GroupInvitation[]>(`/admin/groups/${groupId}/invitations`);
}

export function createGroupInvitation(groupId: string, body: { maxUses: number; expiresInDays: number }) {
  return apiRequest<{ code: string; expiresAt: string; maxUses: number }>(
    `/admin/groups/${groupId}/invitations`,
    { method: "POST", body }
  );
}

export function revokeGroupInvitation(groupId: string, invitationId: string) {
  return apiRequest<{ id: string; revoked: boolean }>(
    `/admin/groups/${groupId}/invitations/${invitationId}/revoke`,
    { method: "POST" }
  );
}

export function listGroupCodes(groupId: string) {
  return apiRequest<GroupCode[]>(`/admin/groups/${groupId}/codes`);
}

export function createGroupCode(groupId: string) {
  return apiRequest<{ id: string; code: string; createdAt: string }>(
    `/admin/groups/${groupId}/codes`,
    { method: "POST" }
  );
}

export function revokeGroupCode(groupId: string, codeId: string) {
  return apiRequest<{ id: string; active: boolean }>(
    `/admin/groups/${groupId}/codes/${codeId}/revoke`,
    { method: "POST" }
  );
}

export function setGroupStatus(
  groupId: string,
  body: { status: "active" | "suspended" | "closed"; reason: string; stepUpPassword: string }
) {
  return apiRequest<{ id: string; status: string }>(`/admin/groups/${groupId}/status`, {
    method: "PATCH",
    body,
  });
}

export function setUserStatus(
  userId: string,
  body: { status: "active" | "suspended"; reason: string; stepUpPassword: string }
) {
  return apiRequest<{ id: string; status: string }>(`/admin/users/${userId}/status`, {
    method: "PATCH",
    body,
  });
}

export function listDisputes(status?: string) {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return apiRequest<Dispute[]>(`/admin/disputes${query}`);
}

export function updateDispute(
  id: string,
  body: { status: "open" | "under_review" | "resolved" | "dismissed"; resolutionNote?: string }
) {
  return apiRequest<{ id: string; status: string }>(`/admin/disputes/${id}`, {
    method: "PATCH",
    body,
  });
}

export function listDataTableDefinitions() {
  return apiRequest<DataTableDefinition[]>("/admin/data/tables");
}

export function readDataTable(
  table: string,
  options: { search?: string; limit?: number; offset?: number } = {}
) {
  const params = new URLSearchParams();
  if (options.search) params.set("search", options.search);
  if (options.limit) params.set("limit", String(options.limit));
  if (options.offset) params.set("offset", String(options.offset));
  const query = params.toString() ? `?${params.toString()}` : "";
  return apiRequest<DataTablePage>(`/admin/data/${table}${query}`);
}

export function readDataTableRecord(table: string, id: string) {
  return apiRequest<Record<string, unknown>>(`/admin/data/${table}/${id}`);
}
