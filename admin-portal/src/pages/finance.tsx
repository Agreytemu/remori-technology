import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Banknote,
  ChartNoAxesCombined,
  Clock3,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/page-header";
import { EmptyPanel, ErrorPanel, LoadingPanel } from "@/components/common/state-panels";
import { getAdminFinanceOverview } from "@/features/admin/api";
import { errorMessage, isApiConfigured } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { labelStatus, useLocale } from "@/lib/locale-context";

function money(value: number, currency = "TZS") {
  return new Intl.NumberFormat("sw-TZ", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}

function moneyByCurrency(values: Record<string, { shareValue: number; outstandingBalance: number }>, key: "shareValue" | "outstandingBalance") {
  const entries = Object.entries(values).filter(([, totals]) => totals[key] !== 0);
  return entries.length
    ? entries.map(([currency, totals]) => money(totals[key], currency)).join(" · ")
    : money(0);
}

function StatCard({
  title,
  value,
  detail,
  icon: Icon,
}: {
  title: string;
  value: string;
  detail: string;
  icon: typeof Wallet;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-2">
        <div className="grid gap-1">
          <CardDescription>{title}</CardDescription>
          <CardTitle className="text-2xl tabular-nums">{value}</CardTitle>
        </div>
        <span className="rounded-lg bg-primary/10 p-2 text-primary"><Icon className="size-4" /></span>
      </CardHeader>
      <CardContent><p className="text-xs text-muted-foreground">{detail}</p></CardContent>
    </Card>
  );
}

export function FinancePage() {
  const { locale } = useLocale();
  const sw = locale === "sw";
  const overview = useQuery({
    queryKey: ["admin", "finance", "overview"],
    queryFn: getAdminFinanceOverview,
    enabled: isApiConfigured,
  });
  const data = overview.data;

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow={sw ? "VICOBA · USIMAMIZI" : "VICOBA · ADMINISTRATION"}
        title={sw ? "Usimamizi wa fedha" : "Financial operations"}
        description={sw
          ? "Fuatilia hisa, mikopo na maombi yanayosubiri katika vikundi vyote. Maamuzi ya mikopo na miamala hubaki kwa viongozi walioidhinishwa wa kikundi."
          : "Monitor shares, loans and pending applications across groups. Loan decisions and member transactions remain with authorized group leaders."}
        action={
          <Link className="inline-flex items-center gap-2 text-sm font-medium text-primary underline-offset-4 hover:underline" to="/finance/providers">
            {sw ? "Watoa huduma" : "Financial providers"} <ArrowUpRight className="size-4" />
          </Link>
        }
      />

      {overview.isPending ? <LoadingPanel /> : null}
      {overview.isError ? <ErrorPanel message={errorMessage(overview.error)} onRetry={() => overview.refetch()} /> : null}

      {data ? (
        <>
          <section aria-label={sw ? "Muhtasari wa fedha" : "Financial summary"} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title={sw ? "Thamani ya hisa zilizorekodiwa" : "Recorded share value"}
              value={moneyByCurrency(data.summary.currencyTotals, "shareValue")}
              detail={`${data.summary.totalShares.toLocaleString()} ${sw ? "hisa" : "shares"}`}
              icon={ChartNoAxesCombined}
            />
            <StatCard
              title={sw ? "Mikopo inayoendelea" : "Active loans"}
              value={data.summary.activeLoans.toLocaleString()}
              detail={`${moneyByCurrency(data.summary.currencyTotals, "outstandingBalance")} ${sw ? "bado hazijalipwa" : "outstanding"}`}
              icon={Banknote}
            />
            <StatCard
              title={sw ? "Maombi ya mkopo yanayosubiri" : "Loan applications awaiting review"}
              value={data.summary.pendingApplications.toLocaleString()}
              detail={sw ? "Yanasimamiwa na uongozi wa vikundi" : "Managed by group leadership"}
              icon={Clock3}
            />
            <StatCard
              title={sw ? "Vikundi vyenye shughuli za fedha" : "Groups with financial activity"}
              value={`${data.summary.groupsWithFinance} / ${data.summary.groups}`}
              detail={sw ? "Hisa, mikopo au maombi yaliyorekodiwa" : "Recorded shares, loans or applications"}
              icon={Wallet}
            />
          </section>

          <Card>
            <CardHeader>
              <CardTitle>{sw ? "Ufuatiliaji wa fedha kwa kikundi" : "Group financial monitoring"}</CardTitle>
              <CardDescription>{sw ? "Huu ni muhtasari wa mfumo; msimamizi haingii kama mwanakikundi wala kuidhinisha maombi ya mkopo ya kikundi." : "Platform-level oversight; admins do not act as group members or approve group loan applications."}</CardDescription>
            </CardHeader>
            <CardContent>
              {data.groups.length === 0 ? (
                <EmptyPanel title={sw ? "Hakuna vikundi vilivyosajiliwa" : "No groups registered"} />
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{sw ? "Kikundi" : "Group"}</TableHead>
                        <TableHead>{sw ? "Hali" : "Status"}</TableHead>
                        <TableHead className="text-right">{sw ? "Wanakikundi" : "Members"}</TableHead>
                        <TableHead className="text-right">{sw ? "Hisa" : "Shares"}</TableHead>
                        <TableHead className="text-right">{sw ? "Mikopo hai" : "Active loans"}</TableHead>
                        <TableHead className="text-right">{sw ? "Deni lililobaki" : "Outstanding"}</TableHead>
                        <TableHead className="text-right">{sw ? "Maombi yanayosubiri" : "Pending applications"}</TableHead>
                        <TableHead>{sw ? "Shughuli ya mwisho" : "Last activity"}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.groups.map((group) => (
                        <TableRow key={group.id}>
                          <TableCell className="min-w-40 font-medium">{group.name}</TableCell>
                          <TableCell><Badge variant={group.status === "active" ? "default" : "outline"}>{labelStatus(locale, group.status)}</Badge></TableCell>
                          <TableCell className="text-right tabular-nums">{group.memberCount}</TableCell>
                          <TableCell className="text-right tabular-nums" title={money(group.shareValue, group.currency)}>{group.totalShares.toLocaleString()}</TableCell>
                          <TableCell className="text-right tabular-nums">{group.activeLoans}</TableCell>
                          <TableCell className="text-right tabular-nums">{money(group.outstandingBalance, group.currency)}</TableCell>
                          <TableCell className="text-right tabular-nums">{group.pendingApplications}</TableCell>
                          <TableCell className="whitespace-nowrap text-muted-foreground">{formatDateTime(group.lastActivity)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{sw ? "Foleni ya maombi ya mikopo" : "Loan application queue"}</CardTitle>
              <CardDescription>{sw ? "Muonekano wa usimamizi pekee; uamuzi unafanywa na uongozi wa kikundi." : "Administrative visibility only; decisions are made by group leadership."}</CardDescription>
            </CardHeader>
            <CardContent>
              {data.pendingApplications.length === 0 ? (
                <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                  {sw ? "Hakuna maombi yanayosubiri." : "There are no applications awaiting review."}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{sw ? "Kikundi" : "Group"}</TableHead>
                        <TableHead>{sw ? "Kiasi kilichoombwa" : "Requested amount"}</TableHead>
                        <TableHead>{sw ? "Hali" : "Status"}</TableHead>
                        <TableHead>{sw ? "Tarehe ya maombi" : "Submitted"}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.pendingApplications.map((application) => (
                        <TableRow key={application.id}>
                          <TableCell className="font-medium">{application.groupName}</TableCell>
                          <TableCell>{money(application.amount, application.currency)}</TableCell>
                          <TableCell><Badge variant="outline">{labelStatus(locale, application.status)}</Badge></TableCell>
                          <TableCell className="whitespace-nowrap text-muted-foreground">{formatDateTime(application.createdAt)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
          <p className="text-xs text-muted-foreground">
            {sw ? "Taarifa zimesasishwa: " : "Data refreshed: "}{formatDateTime(data.asOf)}
          </p>
        </>
      ) : null}
    </div>
  );
}