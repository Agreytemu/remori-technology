import { lazy, Suspense, useEffect, type ReactNode } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { LoaderCircle } from "lucide-react";
import { AdminShell } from "@/components/layout/admin-shell";
import { isApiConfigured } from "@/lib/api";
import { useAuth } from "@/features/auth/use-auth";
import { onUnauthorized } from "@/lib/session";
import { useLocale, type Locale } from "@/lib/locale-context";

const LoginPage = lazy(() => import("@/pages/login").then((module) => ({ default: module.LoginPage })));
const ReviewsPage = lazy(() => import("@/pages/reviews").then((module) => ({ default: module.ReviewsPage })));
const MembersPage = lazy(() => import("@/pages/members").then((module) => ({ default: module.MembersPage })));
const GroupsPage = lazy(() => import("@/pages/groups").then((module) => ({ default: module.GroupsPage })));
const SupportPage = lazy(() => import("@/pages/support").then((module) => ({ default: module.SupportPage })));
const AuditPage = lazy(() => import("@/pages/audit").then((module) => ({ default: module.AuditPage })));
const ProjectsPage = lazy(() => import("@/pages/projects").then((module) => ({ default: module.ProjectsPage })));
const DocumentsPage = lazy(() => import("@/pages/documents").then((module) => ({ default: module.DocumentsPage })));
const ModulePlaceholderPage = lazy(() => import("@/pages/module-placeholder").then((module) => ({ default: module.ModulePlaceholderPage })));

const capabilityCopy = {
  review: {
    sw: ["Foleni ya uhakiki wa vitambulisho", "Kiangazio cha ushahidi", "Idhinisha, kataa au omba taarifa zaidi", "Vidokezo vinavyoonekana kwa mwombaji na kumbukumbu ya maamuzi"],
    en: ["Identity review queue", "Evidence viewer", "Approve, reject or request more information", "Applicant-visible notes and an audit trail"],
  },
  members: {
    sw: ["Saraka ya wanachama", "Hali ya akaunti na kusimamishwa", "Vikao na vifaa", "Maombi ya kufuta data"],
    en: ["Member directory", "Account status and suspension", "Sessions and devices", "Deletion requests"],
  },
  groups: {
    sw: ["Saraka ya vikundi", "Uanachama na majukumu", "Kuunda na kufuta mialiko", "Kusimamisha au kuwezesha kikundi"],
    en: ["Group directory", "Memberships and roles", "Invitation creation and revocation", "Group status management"],
  },
  finance: {
    sw: ["Usanidi wa sera", "Foleni ya idhini ya maombi", "Rekodi isiyobadilika na kurejesha fedha", "Taarifa na ripoti"],
    en: ["Policy configuration", "Request approval queues", "Immutable ledger and reversals", "Statements and reports"],
  },
  community: {
    sw: ["Mikutano na mahudhurio", "Uchaguzi na matokeo", "Violezo vya arifa"],
    en: ["Meetings and attendance", "Elections and tallies", "Notification templates"],
  },
  support: {
    sw: ["Upangaji wa ripoti za hitilafu", "Ugawaji na hali", "Vidokezo vya ndani"],
    en: ["Bug report triage", "Assignment and status", "Internal notes"],
  },
  platform: {
    sw: ["Upatikanaji wa watoa huduma", "Maandishi ya Kiswahili na Kiingereza", "Matoleo ya taarifa za kisheria", "Vipengele vinavyowezeshwa au kuzimwa"],
    en: ["Provider and carrier availability", "Bilingual copy", "Legal notice versions", "Feature flags"],
  },
  audit: {
    sw: ["Kumbukumbu inayochujwa", "Tofauti zilizofichwa", "Usafirishaji wenye kumbukumbu"],
    en: ["Filterable audit log", "Redacted diffs", "Export with an audit record"],
  },
  settings: {
    sw: ["Akaunti na majukumu ya staff", "UTP na uthibitisho wa ziada", "Ukaguzi wa ufikiaji"],
    en: ["Staff accounts and roles", "MFA and step-up", "Access review"],
  },
  notFound: {
    sw: ["Ukurasa haupatikani", "Rudi kwenye Muhtasari"],
    en: ["Page not found", "Return to Overview"],
  },
} satisfies Record<string, Record<Locale, string[]>>;

function RouteFallback() {
  const { t } = useLocale();
  return (
    <div className="flex min-h-svh items-center justify-center gap-2 text-sm text-muted-foreground" role="status" aria-live="polite">
      <LoaderCircle className="size-4 animate-spin" />
      {t.loading}
    </div>
  );
}

function Protected({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  if (isApiConfigured && !isAuthenticated) return <Navigate to="/login" replace />;
  return <AdminShell>{children}</AdminShell>;
}

export default function App() {
  const navigate = useNavigate();
  const { locale } = useLocale();

  useEffect(() => onUnauthorized(() => navigate("/login", { replace: true })), [navigate]);

  const capabilities = (key: keyof typeof capabilityCopy) => capabilityCopy[key][locale];

  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<Navigate to="/website/projects" replace />} />
        <Route path="/reviews" element={<Protected><ReviewsPage /></Protected>} />
        <Route path="/members" element={<Protected><MembersPage /></Protected>} />
        <Route path="/groups" element={<Protected><GroupsPage /></Protected>} />
        <Route path="/finance" element={<Protected><ModulePlaceholderPage titleKey="finance" capabilities={capabilities("finance")} /></Protected>} />
        <Route path="/community" element={<Protected><ModulePlaceholderPage titleKey="community" capabilities={capabilities("community")} /></Protected>} />
        <Route path="/support" element={<Protected><SupportPage /></Protected>} />
        <Route path="/platform" element={<Protected><ModulePlaceholderPage titleKey="platform" capabilities={capabilities("platform")} /></Protected>} />
        <Route path="/audit" element={<Protected><AuditPage /></Protected>} />
        <Route path="/settings" element={<Protected><ModulePlaceholderPage titleKey="settings" capabilities={capabilities("settings")} /></Protected>} />
        <Route path="/website" element={<Navigate to="/website/projects" replace />} />
        <Route path="/website/projects" element={<Protected><ProjectsPage /></Protected>} />
        <Route path="/website/documents" element={<Protected><DocumentsPage /></Protected>} />
        <Route
          path="*"
          element={
            <Protected>
              <ModulePlaceholderPage titleKey="overview" capabilities={capabilities("notFound")} />
            </Protected>
          }
        />
      </Routes>
    </Suspense>
  );
}
