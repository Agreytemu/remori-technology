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
    voucherValidation: boolean;
    redemption: boolean;
    balance: boolean;
  };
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

export function listAuditEvents() {
  return apiRequest<AuditEvent[]>("/admin/audit/events");
}

export function getHealthDetails() {
  return apiRequest<HealthDetails>("/admin/health/details");
}

export function listProviders() {
  return apiRequest<{ providers: Provider[] }>("/providers");
}
