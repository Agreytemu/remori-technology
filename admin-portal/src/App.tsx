import { lazy, Suspense, useEffect, type ReactNode } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { LoaderCircle } from "lucide-react";
import { AdminShell } from "@/components/layout/admin-shell";
import { isApiConfigured } from "@/lib/api";
import { useAuth } from "@/features/auth/use-auth";
import { onUnauthorized } from "@/lib/session";
import { useLocale } from "@/lib/locale-context";

const LoginPage = lazy(() => import("@/pages/login").then((module) => ({ default: module.LoginPage })));
const OverviewPage = lazy(() => import("@/pages/overview").then((module) => ({ default: module.OverviewPage })));
const ReviewsPage = lazy(() => import("@/pages/reviews").then((module) => ({ default: module.ReviewsPage })));
const MembersPage = lazy(() => import("@/pages/members").then((module) => ({ default: module.MembersPage })));
const MemberDetailPage = lazy(() => import("@/pages/member-detail").then((module) => ({ default: module.MemberDetailPage })));
const GroupsPage = lazy(() => import("@/pages/groups").then((module) => ({ default: module.GroupsPage })));
const SupportPage = lazy(() => import("@/pages/support").then((module) => ({ default: module.SupportPage })));
const AuditPage = lazy(() => import("@/pages/audit").then((module) => ({ default: module.AuditPage })));
const PlatformPage = lazy(() => import("@/pages/platform").then((module) => ({ default: module.PlatformPage })));
const SettingsPage = lazy(() => import("@/pages/settings").then((module) => ({ default: module.SettingsPage })));
const ProjectsPage = lazy(() => import("@/pages/projects").then((module) => ({ default: module.ProjectsPage })));
const DocumentsPage = lazy(() => import("@/pages/documents").then((module) => ({ default: module.DocumentsPage })));
const FinancePage = lazy(() => import("@/pages/finance").then((module) => ({ default: module.FinancePage })));
const FinanceProvidersPage = lazy(() => import("@/pages/finance-providers").then((module) => ({ default: module.FinanceProvidersPage })));
const GroupApplicationsPage = lazy(() => import("@/pages/group-applications").then((module) => ({ default: module.GroupApplicationsPage })));
const KatibaPage = lazy(() => import("@/pages/katiba").then((module) => ({ default: module.KatibaPage })));
const GroupControlsPage = lazy(() => import("@/pages/group-controls").then((module) => ({ default: module.GroupControlsPage })));
const DatabasePage = lazy(() => import("@/pages/database").then((module) => ({ default: module.DatabasePage })));
const WhatsappPage = lazy(() => import("@/pages/whatsapp").then((module) => ({ default: module.WhatsappPage })));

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
  const location = useLocation();
  if (!isApiConfigured || !isAuthenticated) {
    const returnTo = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to={`/login?returnTo=${encodeURIComponent(returnTo)}`} replace />;
  }
  return <AdminShell>{children}</AdminShell>;
}

export default function App() {
  const navigate = useNavigate();
  useEffect(
    () =>
      onUnauthorized(() => {
        const returnTo = `${window.location.pathname}${window.location.search}${window.location.hash}`;
        navigate(`/login?returnTo=${encodeURIComponent(returnTo)}`, { replace: true });
      }),
    [navigate]
  );

  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<Navigate to="/overview" replace />} />
        <Route path="/overview" element={<Protected><OverviewPage /></Protected>} />
        <Route path="/reviews" element={<Protected><ReviewsPage /></Protected>} />
        <Route path="/group-applications" element={<Protected><GroupApplicationsPage /></Protected>} />
        <Route path="/members" element={<Protected><MembersPage /></Protected>} />
        <Route path="/members/:userId" element={<Protected><MemberDetailPage /></Protected>} />
        <Route path="/groups" element={<Protected><GroupsPage /></Protected>} />
        <Route path="/groups/controls" element={<Protected><GroupControlsPage /></Protected>} />
        <Route path="/katiba" element={<Protected><KatibaPage /></Protected>} />
        <Route path="/database" element={<Protected><DatabasePage /></Protected>} />
        <Route path="/finance" element={<Protected><FinancePage /></Protected>} />
        <Route path="/finance/providers" element={<Protected><FinanceProvidersPage /></Protected>} />
        <Route path="/support" element={<Protected><SupportPage /></Protected>} />
        <Route path="/platform" element={<Protected><PlatformPage /></Protected>} />
        <Route path="/whatsapp" element={<Protected><WhatsappPage /></Protected>} />
        <Route path="/audit" element={<Protected><AuditPage /></Protected>} />
        <Route path="/settings" element={<Protected><SettingsPage /></Protected>} />
        <Route path="/website" element={<Navigate to="/website/projects" replace />} />
        <Route path="/website/projects" element={<Protected><ProjectsPage /></Protected>} />
        <Route path="/website/documents" element={<Protected><DocumentsPage /></Protected>} />
        <Route
          path="*"
          element={<Navigate to="/overview" replace />}
        />
      </Routes>
    </Suspense>
  );
}
