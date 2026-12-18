import { createContext, useContext } from "react";

export type Locale = "sw" | "en";

export type Copy = {
  overview: string;
  review: string;
  people: string;
  groups: string;
  finance: string;
  financeProviders: string;
  groupApplications: string;
  katiba: string;
  database: string;
  controls: string;
  disputes: string;
  community: string;
  support: string;
  platform: string;
  whatsapp: string;
  website: string;
  projects: string;
  documents: string;
  audit: string;
  settings: string;
  adminPortal: string;
  operations: string;
  signOut: string;
  search: string;
  notConfigured: string;
  loading: string;
  error: string;
  retry: string;
  empty: string;
  notConnected: string;
  save: string;
  cancel: string;
  create: string;
  edit: string;
  remove: string;
  publish: string;
  unpublish: string;
  group: string;
  member: string;
  members: string;
  contribution: string;
  contributions: string;
  share: string;
  loan: string;
  repayment: string;
  dividend: string;
  balance: string;
  statement: string;
  transactionHistory: string;
  transactionReference: string;
  pendingApproval: string;
  noInformation: string;
  confirm: string;
  close: string;
  date: string;
  name: string;
  phone: string;
  amount: string;
  currency: string;
  status: string;
  action: string;
  details: string;
  unknownStatus: string;
};

export type LocaleContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: Copy;
};

export const LocaleContext = createContext<LocaleContextValue | null>(null);

export function useLocale(): LocaleContextValue {
  const value = useContext(LocaleContext);
  if (!value) throw new Error("useLocale must be used inside LocaleProvider");
  return value;
}

const statusLabels: Record<string, Record<Locale, string>> = {
  active: { sw: "Inaendelea", en: "Active" },
  approved: { sw: "Imeidhinishwa", en: "Approved" },
  awaiting_approval: { sw: "Inasubiri kukubaliwa", en: "Awaiting approval" },
  awaiting_disbursement: { sw: "Inasubiri kutolewa", en: "Awaiting disbursement" },
  carrier_integration_unavailable: { sw: "Muunganisho wa mtandao haupatikani", en: "Carrier integration unavailable" },
  changes_required: { sw: "Marekebisho yanahitajika", en: "Changes required" },
  closed: { sw: "Kimefungwa", en: "Closed" },
  completed: { sw: "Imekamilika", en: "Completed" },
  credited: { sw: "Imewekwa kwenye akaunti", en: "Credited" },
  connected: { sw: "Imeunganishwa", en: "Connected" },
  connecting: { sw: "Inaunganisha", en: "Connecting" },
  configured: { sw: "Imewekwa", en: "Configured" },
  created: { sw: "Imeundwa", en: "Created" },
  dismissed: { sw: "Imetupiliwa mbali", en: "Dismissed" },
  disabled: { sw: "Imezimwa", en: "Disabled" },
  deletion_pending: { sw: "Inasubiri kufutwa", en: "Deletion pending" },
  disconnected: { sw: "Haijaunganishwa", en: "Disconnected" },
  logged_out: { sw: "Umeondoka WhatsApp", en: "Logged out" },
  reconnecting: { sw: "Inaunganisha upya", en: "Reconnecting" },
  waiting_for_lock: { sw: "Inasubiri muunganisho", en: "Waiting for lock" },
  disbursed: { sw: "Imetolewa", en: "Disbursed" },
  draft: { sw: "Rasimu", en: "Draft" },
  enabled: { sw: "Imewashwa", en: "Enabled" },
  failed: { sw: "Imeshindwa", en: "Failed" },
  fee_changed: { sw: "Ada imebadilika", en: "Fee changed" },
  in_progress: { sw: "Inaendelea", en: "In progress" },
  inactive: { sw: "Haitumiki", en: "Inactive" },
  left: { sw: "Ameondoka", en: "Left" },
  not_configured: { sw: "Haijawekwa", en: "Not configured" },
  not_ready: { sw: "Bado haijawa tayari", en: "Not ready" },
  production: { sw: "Inatumika", en: "Production" },
  ready: { sw: "Tayari", en: "Ready" },
  testing: { sw: "Majaribio", en: "Testing" },
  unavailable: { sw: "Haipatikani", en: "Unavailable" },
  initiating: { sw: "Inaanzishwa", en: "Initiating" },
  more_information_required: { sw: "Taarifa zaidi zinahitajika", en: "More information required" },
  open: { sw: "Wazi", en: "Open" },
  overdue: { sw: "Imechelewa", en: "Overdue" },
  partially_repaid: { sw: "Imelipwa sehemu", en: "Partially repaid" },
  paid: { sw: "Imelipwa", en: "Paid" },
  pending: { sw: "Inasubiri", en: "Pending" },
  pending_approval: { sw: "Inasubiri idhini", en: "Pending approval" },
  pending_activation: { sw: "Inasubiri kuanzishwa", en: "Pending activation" },
  pending_review: { sw: "Inasubiri uhakiki", en: "Pending review" },
  pending_verification: { sw: "Inasubiri uthibitisho", en: "Pending verification" },
  processing: { sw: "Inashughulikiwa", en: "Processing" },
  published: { sw: "Imechapishwa", en: "Published" },
  revoked: { sw: "Imebatilishwa", en: "Revoked" },
  not_registered: { sw: "Haijasajiliwa", en: "Not registered" },
  not_submitted: { sw: "Haijatumwa", en: "Not submitted" },
  not_activated: { sw: "Bado hakijaanzishwa", en: "Not activated" },
  registered: { sw: "Kimesajiliwa", en: "Registered" },
  recorded: { sw: "Imerekodiwa", en: "Recorded" },
  refunded: { sw: "Imerejeshwa", en: "Refunded" },
  repaid: { sw: "Imelipwa", en: "Repaid" },
  removed: { sw: "Ameondolewa", en: "Removed" },
  rejected: { sw: "Imekataliwa", en: "Rejected" },
  resigned: { sw: "Amejiondoa", en: "Resigned" },
  request_changes: { sw: "Marekebisho yanahitajika", en: "Changes requested" },
  reversed: { sw: "Imebatilishwa", en: "Reversed" },
  resolved: { sw: "Imetatuliwa", en: "Resolved" },
  settled: { sw: "Imelipwa yote", en: "Settled" },
  submitted: { sw: "Imewasilishwa", en: "Submitted" },
  submitting: { sw: "Inatumwa", en: "Submitting" },
  suspended: { sw: "Imesimamishwa", en: "Suspended" },
  under_review: { sw: "Inakaguliwa", en: "Under review" },
  unverified: { sw: "Haijathibitishwa", en: "Unverified" },
  unregistered: { sw: "Haijasajiliwa", en: "Unregistered" },
  verified: { sw: "Imethibitishwa", en: "Verified" },
  written_off: { sw: "Imeondolewa kwenye hesabu", en: "Written off" },
  deceased: { sw: "Amefariki", en: "Deceased" },
  unknown: { sw: "Hali haijulikani", en: "Unknown status" },
};

const roleLabels: Record<string, Record<Locale, string>> = {
  admin: { sw: "Msimamizi", en: "Administrator" },
  chairperson: { sw: "Mwenyekiti", en: "Chairperson" },
  finance_secretary: { sw: "Katibu wa fedha", en: "Finance secretary" },
  group_leader: { sw: "Kiongozi wa kikundi", en: "Group leader" },
  group_secretary: { sw: "Katibu wa kikundi", en: "Group secretary" },
  committee_member: { sw: "Mjumbe wa kamati", en: "Committee member" },
  member: { sw: "Mwanakikundi", en: "Member" },
  platform_admin: { sw: "Msimamizi wa mfumo", en: "Platform administrator" },
  staff: { sw: "Mtumishi", en: "Staff" },
  secretary: { sw: "Katibu", en: "Secretary" },
  treasurer: { sw: "Mweka hazina", en: "Treasurer" },
  vice_chairperson: { sw: "Makamu mwenyekiti", en: "Vice chairperson" },
};

const transactionLabels: Record<string, Record<Locale, string>> = {
  contribution: { sw: "Mchango", en: "Contribution" },
  dividend: { sw: "Gawio", en: "Dividend" },
  fine: { sw: "Faini", en: "Fine" },
  gawio: { sw: "Gawio", en: "Dividend" },
  hisa: { sw: "Hisa", en: "Shares" },
  loan_disbursement: { sw: "Mkopo uliotolewa", en: "Loan disbursement" },
  loan_application: { sw: "Ombi la mkopo", en: "Loan application" },
  loan_repayment: { sw: "Marejesho ya mkopo", en: "Loan repayment" },
  member_payout: { sw: "Malipo kwa mwanakikundi", en: "Member payout" },
  marejesho: { sw: "Marejesho ya mkopo", en: "Loan repayment" },
  mchango: { sw: "Mchango", en: "Contribution" },
  share_contribution: { sw: "Ununuzi wa hisa", en: "Share purchase" },
  share_purchase: { sw: "Ununuzi wa hisa", en: "Share purchase" },
  wallet_deposit: { sw: "Kuweka fedha kwenye pochi", en: "Wallet deposit" },
  wallet_withdrawal: { sw: "Kutoa fedha kwenye pochi", en: "Wallet withdrawal" },
  withdrawal: { sw: "Kutoa fedha", en: "Withdrawal" },
};

export function labelStatus(locale: Locale, status: string): string {
  const normalized = status.trim().toLocaleLowerCase("en").replaceAll("-", "_").replaceAll(" ", "_");
  return statusLabels[normalized]?.[locale] ?? (locale === "sw" ? "Hali haijulikani" : "Unknown status");
}

export function labelRole(locale: Locale, role: string): string {
  const normalized = role.trim().toLocaleLowerCase("en").replaceAll("-", "_").replaceAll(" ", "_");
  return roleLabels[normalized]?.[locale] ?? (locale === "sw" ? "Nafasi nyingine" : "Other role");
}

export function labelTransactionKind(locale: Locale, kind: string): string {
  const normalized = kind.trim().toLocaleLowerCase("en").replaceAll("-", "_").replaceAll(" ", "_");
  return transactionLabels[normalized]?.[locale] ?? (locale === "sw" ? "Muamala" : "Transaction");
}
