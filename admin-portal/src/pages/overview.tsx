import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, ArrowRight, BadgeCheck, CircleHelp, Users, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/common/page-header";
import { EmptyPanel, ErrorPanel, LoadingPanel } from "@/components/common/state-panels";
import {
  getAdminFinanceOverview,
  getDashboardSummary,
  listAuditEvents,
  type AuditEvent,
} from "@/features/admin/api";
import { errorMessage, isApiConfigured } from "@/lib/api";
import { useLocale } from "@/lib/locale-context";

function formatNumber(locale: "sw" | "en", value: number) {
  return new Intl.NumberFormat(locale === "sw" ? "sw-TZ" : "en-TZ").format(value);
}

function formatDate(locale: "sw" | "en", value: string) {
  return new Intl.DateTimeFormat(locale === "sw" ? "sw-TZ" : "en-TZ", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function actionLabel(locale: "sw" | "en", event: AuditEvent) {
  const knownActions: Record<string, Record<"sw" | "en", string>> = {
    "admin.user_status_changed": { sw: "Hali ya akaunti imebadilishwa", en: "Account status changed" },
    "admin.group_status_changed": { sw: "Hali ya kikundi imebadilishwa", en: "Group status changed" },
    "admin.identity_review_decided": { sw: "Uhakiki wa utambulisho umekamilika", en: "Identity review completed" },
  };
  return knownActions[event.action]?.[locale] ?? (locale === "sw" ? "Kitendo cha usimamizi" : "Administrative action");
}

function resourceLabel(locale: "sw" | "en", resourceType: string) {
  const labels: Record<string, Record<"sw" | "en", string>> = {
    group: { sw: "Kikundi", en: "Group" },
    leadership_application: { sw: "Ombi la kikundi", en: "Group application" },
    support_report: { sw: "Taarifa ya msaada", en: "Support report" },
    user: { sw: "Akaunti", en: "Account" },
    vicoba_group: { sw: "Kikundi", en: "Group" },
  };
  return labels[resourceType]?.[locale] ?? (locale === "sw" ? "Rekodi ya mfumo" : "System record");
}

function MetricCard({
  label,
  value,
  description,
  icon,
}: {
  label: string;
  value: string;
  description?: string;
  icon: ReactNode;
}) {
  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p>
          {description ? <p className="mt-1 text-xs text-muted-foreground">{description}</p> : null}
        </div>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          {icon}
        </span>
      </CardContent>
    </Card>
  );
}

export function OverviewPage() {
  const { locale } = useLocale();
  const summary = useQuery({
    queryKey: ["admin", "dashboard-summary"],
    queryFn: getDashboardSummary,
    enabled: isApiConfigured,
  });
  const finance = useQuery({
    queryKey: ["admin", "finance-overview"],
    queryFn: getAdminFinanceOverview,
    enabled: isApiConfigured,
  });
  const audit = useQuery({
    queryKey: ["admin", "audit-events"],
    queryFn: listAuditEvents,
    enabled: isApiConfigured,
  });
  const money = (amount: number, currency: string) => new Intl.NumberFormat(
    locale === "sw" ? "sw-TZ" : "en-TZ",
    { style: "currency", currency, maximumFractionDigits: 2 }
  ).format(amount);

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="VICOBA"
        title={locale === "sw" ? "Muhtasari wa mfumo" : "System overview"}
        description={locale === "sw"
          ? "Taarifa za sasa za wanakikundi, vikundi, fedha na shughuli za usimamizi."
          : "Current member, group, financial and administrative activity."}
      />

      {summary.isPending ? <LoadingPanel /> : null}
      {summary.isError ? <ErrorPanel message={errorMessage(summary.error)} onRetry={() => summary.refetch()} /> : null}
      {summary.isSuccess ? (
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <MetricCard
            label={locale === "sw" ? "Akaunti zote" : "All accounts"}
            value={formatNumber(locale, summary.data.totalUsers)}
            description={locale === "sw" ? `${formatNumber(locale, summary.data.activeUsers)} zinaendelea` : `${formatNumber(locale, summary.data.activeUsers)} active`}
            icon={<Users className="size-4" />}
          />
          <MetricCard
            label={locale === "sw" ? "Akaunti mpya siku 30" : "New accounts · 30 days"}
            value={formatNumber(locale, summary.data.newUsers30Days)}
            description={locale === "sw" ? "Zilizosajiliwa ndani ya siku 30" : "Registered in the last 30 days"}
            icon={<Users className="size-4" />}
          />
          <MetricCard
            label={locale === "sw" ? "Akaunti zinazosubiri uthibitisho wa simu" : "Accounts awaiting phone verification"}
            value={formatNumber(locale, summary.data.pendingUsers)}
            icon={<BadgeCheck className="size-4" />}
          />
          <MetricCard
            label={locale === "sw" ? "Vikundi vyote" : "All groups"}
            value={formatNumber(locale, summary.data.totalGroups)}
            description={locale === "sw" ? `${formatNumber(locale, summary.data.activeGroups)} vinaendelea` : `${formatNumber(locale, summary.data.activeGroups)} active`}
            icon={<Users className="size-4" />}
          />
          <MetricCard
            label={locale === "sw" ? "Maombi ya vikundi yanayosubiri" : "Group applications awaiting review"}
            value={formatNumber(locale, summary.data.pendingReviews)}
            icon={<BadgeCheck className="size-4" />}
          />
          <MetricCard
            label={locale === "sw" ? "Taarifa za msaada zilizo wazi" : "Open support reports"}
            value={formatNumber(locale, summary.data.openSupportReports)}
            icon={<CircleHelp className="size-4" />}
          />
        </section>
      ) : null}

      <section className="grid gap-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">{locale === "sw" ? "Muhtasari wa fedha za vikundi" : "Group finance summary"}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {locale === "sw" ? "Hesabu zinazotokana na kumbukumbu halisi za vikundi." : "Figures derived from recorded group finance data."}
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/finance">{locale === "sw" ? "Fungua fedha" : "Open finance"}<ArrowRight className="size-4" /></Link>
          </Button>
        </div>
        {finance.isPending ? <LoadingPanel /> : null}
        {finance.isError ? <ErrorPanel message={errorMessage(finance.error)} onRetry={() => finance.refetch()} /> : null}
        {finance.isSuccess ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <MetricCard
              label={locale === "sw" ? "Vikundi vyenye taarifa za fedha" : "Groups with finance records"}
              value={formatNumber(locale, finance.data.summary.groupsWithFinance)}
              description={locale === "sw" ? `Kati ya ${formatNumber(locale, finance.data.summary.groups)} vikundi` : `Of ${formatNumber(locale, finance.data.summary.groups)} groups`}
              icon={<Wallet className="size-4" />}
            />
            <MetricCard
              label={locale === "sw" ? "Mikopo inayoendelea" : "Active loans"}
              value={formatNumber(locale, finance.data.summary.activeLoans)}
              icon={<Wallet className="size-4" />}
            />
            <MetricCard
              label={locale === "sw" ? "Maombi ya mkopo yanayosubiri" : "Loan applications awaiting review"}
              value={formatNumber(locale, finance.data.summary.pendingApplications)}
              icon={<Wallet className="size-4" />}
            />
            {Object.entries(finance.data.summary.currencyTotals).map(([currency, totals]) => (
              <MetricCard
                key={`${currency}-shares`}
                label={locale === "sw" ? `Thamani ya hisa · ${currency}` : `Share value · ${currency}`}
                value={money(totals.shareValue, currency)}
                icon={<Wallet className="size-4" />}
              />
            ))}
            {Object.entries(finance.data.summary.currencyTotals).map(([currency, totals]) => (
              <MetricCard
                key={`${currency}-loans`}
                label={locale === "sw" ? `Mikopo inayodaiwa · ${currency}` : `Outstanding loans · ${currency}`}
                value={money(totals.outstandingBalance, currency)}
                icon={<Wallet className="size-4" />}
              />
            ))}
          </div>
        ) : null}
      </section>

      <section className="grid gap-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">{locale === "sw" ? "Shughuli za hivi karibuni" : "Recent activity"}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {locale === "sw" ? "Vitendo vilivyohifadhiwa kwenye kumbukumbu ya usimamizi." : "Actions recorded in the administrative audit log."}
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/audit">{locale === "sw" ? "Fungua kumbukumbu" : "Open audit log"}<ArrowRight className="size-4" /></Link>
          </Button>
        </div>
        {audit.isPending ? <LoadingPanel /> : null}
        {audit.isError ? <ErrorPanel message={errorMessage(audit.error)} onRetry={() => audit.refetch()} /> : null}
        {audit.isSuccess && audit.data.length === 0 ? (
          <EmptyPanel title={locale === "sw" ? "Bado hakuna shughuli zilizorekodiwa" : "No recorded activity"} />
        ) : null}
        {audit.isSuccess && audit.data.length > 0 ? (
          <Card>
            <CardContent className="divide-y p-0">
              {audit.data.slice(0, 8).map((event) => (
                <div key={event.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-muted">
                      <Activity className="size-4 text-muted-foreground" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-medium">{actionLabel(locale, event)}</p>
                      <p className="mt-1 truncate text-sm text-muted-foreground">
                        {event.actor} · {resourceLabel(locale, event.resourceType)}
                      </p>
                    </div>
                  </div>
                  <time className="shrink-0 text-sm text-muted-foreground" dateTime={event.createdAt}>
                    {formatDate(locale, event.createdAt)}
                  </time>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : null}
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-label={locale === "sw" ? "Njia za mkato" : "Quick links"}>
        {[
          { to: "/members", label: locale === "sw" ? "Tafuta mwanakikundi" : "Find a member" },
          { to: "/reviews", label: locale === "sw" ? "Kagua maombi" : "Review applications" },
          { to: "/support", label: locale === "sw" ? "Simamia msaada" : "Manage support reports" },
        ].map((item) => (
          <Button key={item.to} asChild variant="outline" className="h-auto justify-between py-3">
            <Link to={item.to}>{item.label}<ArrowRight className="size-4" /></Link>
          </Button>
        ))}
      </section>
    </div>
  );
}
