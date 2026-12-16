import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CircleDollarSign, Clock3, ShieldCheck, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyPanel, ErrorPanel, LoadingPanel } from "@/components/common/state-panels";
import {
  getAdminUser,
  listAdminUserActivity,
  listAdminUserFinancialRecords,
  setUserStatus,
  type AdminUserActivityEvent,
  type AdminUserFinancialRecord,
} from "@/features/admin/api";
import { errorMessage, isApiConfigured } from "@/lib/api";
import { labelRole, labelStatus, labelTransactionKind, useLocale } from "@/lib/locale-context";

const HISTORY_PAGE_SIZE = 25;

type DetailTab = "overview" | "groups" | "finance" | "activity" | "security";

function formatDate(locale: "sw" | "en", value: string | null, includeTime = false) {
  if (!value) return "—";
  return new Intl.DateTimeFormat(locale === "sw" ? "sw-TZ" : "en-TZ", {
    dateStyle: "medium",
    ...(includeTime ? { timeStyle: "short" as const } : {}),
  }).format(new Date(value));
}

function formatMoney(locale: "sw" | "en", value: number, currency: string) {
  return new Intl.NumberFormat(locale === "sw" ? "sw-TZ" : "en-TZ", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value);
}

function Value({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 break-words font-medium">{children}</dd>
    </div>
  );
}

function StatCard({ title, value, icon }: { title: string; value: string; icon: ReactNode }) {
  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className="mt-2 break-words text-xl font-semibold tracking-tight">{value}</p>
        </div>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          {icon}
        </span>
      </CardContent>
    </Card>
  );
}

function activityLabel(locale: "sw" | "en", event: AdminUserActivityEvent) {
  const labels: Record<string, Record<"sw" | "en", string>> = {
    account_created: { sw: "Akaunti imefunguliwa", en: "Account created" },
    "admin.user_status_changed": { sw: "Hali ya akaunti imebadilishwa", en: "Account status changed" },
    group_membership: { sw: "Uanachama wa kikundi umeandikwa", en: "Group membership recorded" },
  };
  return labels[event.eventType]?.[locale] ?? (locale === "sw" ? "Taarifa ya mfumo" : "System activity");
}

function actorLabel(locale: "sw" | "en", actorType: string) {
  const labels: Record<string, Record<"sw" | "en", string>> = {
    account_owner: { sw: "Mwanakikundi", en: "Member" },
    administrator: { sw: "Msimamizi", en: "Administrator" },
    other_user: { sw: "Mtumiaji mwingine", en: "Another user" },
    record: { sw: "Taarifa ya mfumo", en: "System record" },
    system: { sw: "Mfumo", en: "System" },
  };
  return labels[actorType]?.[locale] ?? (locale === "sw" ? "Mfumo" : "System");
}

export function MemberDetailPage() {
  const { userId = "" } = useParams();
  const { locale } = useLocale();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<DetailTab>("overview");
  const [financeOffset, setFinanceOffset] = useState(0);
  const [activityOffset, setActivityOffset] = useState(0);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [targetStatus, setTargetStatus] = useState<"active" | "suspended">("suspended");
  const [reason, setReason] = useState("");
  const [stepUpPassword, setStepUpPassword] = useState("");

  const detail = useQuery({
    queryKey: ["admin", "user", userId],
    queryFn: () => getAdminUser(userId),
    enabled: isApiConfigured && Boolean(userId),
  });
  const financialRecords = useQuery({
    queryKey: ["admin", "user", userId, "financial-records", financeOffset],
    queryFn: () => listAdminUserFinancialRecords(userId, HISTORY_PAGE_SIZE, financeOffset),
    enabled: isApiConfigured && Boolean(userId) && tab === "finance",
  });
  const activity = useQuery({
    queryKey: ["admin", "user", userId, "activity", activityOffset],
    queryFn: () => listAdminUserActivity(userId, HISTORY_PAGE_SIZE, activityOffset),
    enabled: isApiConfigured && Boolean(userId) && tab === "activity",
  });
  const statusMutation = useMutation({
    mutationFn: () => setUserStatus(userId, { status: targetStatus, reason: reason.trim(), stepUpPassword }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin", "user", userId] }),
        queryClient.invalidateQueries({ queryKey: ["admin", "users"] }),
      ]);
      setReason("");
      setStepUpPassword("");
      setStatusDialogOpen(false);
    },
  });

  const tabs: Array<{ id: DetailTab; label: string }> = [
    { id: "overview", label: locale === "sw" ? "Muhtasari" : "Overview" },
    { id: "groups", label: locale === "sw" ? "Vikundi" : "Groups" },
    { id: "finance", label: locale === "sw" ? "Fedha" : "Finances" },
    { id: "activity", label: locale === "sw" ? "Shughuli" : "Activity" },
    { id: "security", label: locale === "sw" ? "Usalama" : "Security" },
  ];

  function openStatusDialog(status: "active" | "suspended") {
    setTargetStatus(status);
    setReason("");
    setStepUpPassword("");
    statusMutation.reset();
    setStatusDialogOpen(true);
  }

  async function submitStatusChange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await statusMutation.mutateAsync();
  }

  if (!userId) {
    return <ErrorPanel message={locale === "sw" ? "Taarifa za mwanakikundi hazijapatikana." : "Member details are unavailable."} />;
  }
  if (detail.isPending) return <LoadingPanel />;
  if (detail.isError) {
    return (
      <div className="grid gap-4">
        <Button asChild variant="outline" className="w-fit">
          <Link to="/members"><ArrowLeft className="size-4" />{locale === "sw" ? "Rudi kwa wanakikundi" : "Back to members"}</Link>
        </Button>
        <ErrorPanel message={errorMessage(detail.error)} onRetry={() => detail.refetch()} />
      </div>
    );
  }

  const { user, memberships, financialTotals, security } = detail.data;
  const isSuspended = user.status === "suspended";
  const canChangeStatus = user.status !== "deletion_pending";
  const financialRows = financialRecords.data?.records ?? [];
  const activityRows = activity.data?.events ?? [];

  return (
    <div className="grid gap-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-3">
          <Button asChild variant="ghost" size="sm" className="-ml-3 w-fit">
            <Link to="/members"><ArrowLeft className="size-4" />{locale === "sw" ? "Wanakikundi" : "Members"}</Link>
          </Button>
          <div>
            <p className="text-sm font-medium text-muted-foreground">VICOBA</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{user.fullName}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{user.phone}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge variant="outline">{labelStatus(locale, user.status)}</Badge>
              <Badge variant="outline">{labelStatus(locale, user.identityStatus)}</Badge>
            </div>
          </div>
        </div>
        {canChangeStatus ? (
          <Button
            type="button"
            variant={isSuspended ? "default" : "destructive"}
            className="w-full sm:w-auto"
            onClick={() => openStatusDialog(isSuspended ? "active" : "suspended")}
          >
            {isSuspended
              ? locale === "sw" ? "Rejesha akaunti" : "Restore account"
              : locale === "sw" ? "Simamisha akaunti" : "Suspend account"}
          </Button>
        ) : null}
      </div>

      <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" aria-label={locale === "sw" ? "Sehemu za taarifa za mwanakikundi" : "Member profile sections"}>
        {tabs.map((item) => (
          <Button
            key={item.id}
            type="button"
            variant={tab === item.id ? "default" : "outline"}
            size="sm"
            className="shrink-0"
            aria-current={tab === item.id ? "page" : undefined}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </Button>
        ))}
      </nav>

      {tab === "overview" ? (
        <div className="grid gap-5">
          <Card>
            <CardHeader>
              <CardTitle>{locale === "sw" ? "Taarifa za akaunti" : "Account information"}</CardTitle>
              <CardDescription>{locale === "sw" ? "Taarifa zilizohifadhiwa kwenye mfumo." : "Information stored for this account."}</CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2 xl:grid-cols-3">
                <Value label={locale === "sw" ? "Jina kamili" : "Full name"}>{user.fullName}</Value>
                <Value label={locale === "sw" ? "Namba ya simu" : "Phone number"}>{user.phone}</Value>
                <Value label={locale === "sw" ? "Simu imethibitishwa" : "Phone verified"}>
                  {user.phoneVerifiedAt ? formatDate(locale, user.phoneVerifiedAt) : labelStatus(locale, "unverified")}
                </Value>
                <Value label={locale === "sw" ? "Utambulisho umethibitishwa" : "Identity verified"}>
                  {user.identityVerifiedAt ? formatDate(locale, user.identityVerifiedAt) : labelStatus(locale, user.identityStatus)}
                </Value>
                <Value label={locale === "sw" ? "Akaunti imefunguliwa" : "Account created"}>{formatDate(locale, user.createdAt, true)}</Value>
                <Value label={locale === "sw" ? "Matumizi ya mwisho ya akaunti" : "Last recorded session use"}>
                  {formatDate(locale, user.lastLoginAt, true)}
                </Value>
              </dl>
            </CardContent>
          </Card>

          <section aria-label={locale === "sw" ? "Muhtasari wa fedha" : "Financial summary"}>
            <h2 className="mb-3 text-lg font-semibold">{locale === "sw" ? "Muhtasari wa fedha" : "Financial summary"}</h2>
            {financialTotals.length === 0 ? (
              <EmptyPanel
                title={locale === "sw" ? "Bado hakuna taarifa za fedha" : "No financial records yet"}
                description={locale === "sw" ? "Taarifa zitaonekana baada ya kuwepo kwa miamala iliyorekodiwa." : "Totals appear when financial records are available."}
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {financialTotals.flatMap((total) => [
                  <StatCard key={`${total.currency}-contributions`} title={locale === "sw" ? "Michango iliyorekodiwa" : "Recorded contributions"} value={formatMoney(locale, total.contributions, total.currency)} icon={<CircleDollarSign className="size-4" />} />,
                  <StatCard key={`${total.currency}-shares`} title={locale === "sw" ? "Hisa" : "Shares"} value={`${total.shareCount} · ${formatMoney(locale, total.shareValue, total.currency)}`} icon={<Users className="size-4" />} />,
                  <StatCard key={`${total.currency}-loans`} title={locale === "sw" ? "Mkopo unaodaiwa" : "Outstanding loan balance"} value={formatMoney(locale, total.outstandingLoans, total.currency)} icon={<CircleDollarSign className="size-4" />} />,
                  <StatCard key={`${total.currency}-repayments`} title={locale === "sw" ? "Marejesho yaliyorekodiwa" : "Recorded loan repayments"} value={formatMoney(locale, total.loanRepayments, total.currency)} icon={<CircleDollarSign className="size-4" />} />,
                  <StatCard key={`${total.currency}-dividends`} title={locale === "sw" ? "Gawio lililopokelewa" : "Dividends received"} value={formatMoney(locale, total.dividendsReceived, total.currency)} icon={<CircleDollarSign className="size-4" />} />,
                  <StatCard key={`${total.currency}-payouts`} title={locale === "sw" ? "Malipo yaliyopokelewa" : "Member payouts received"} value={formatMoney(locale, total.memberPayouts, total.currency)} icon={<CircleDollarSign className="size-4" />} />,
                ])}
              </div>
            )}
          </section>
        </div>
      ) : null}

      {tab === "groups" ? (
        <section className="grid gap-3">
          <h2 className="text-lg font-semibold">{locale === "sw" ? "Vikundi alivyomo" : "Group memberships"}</h2>
          {memberships.length === 0 ? (
            <EmptyPanel title={locale === "sw" ? "Hajajiunga na kikundi" : "No group memberships"} />
          ) : memberships.map((membership) => (
            <Card key={membership.id}>
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <CardTitle>{membership.groupName}</CardTitle>
                  <CardDescription className="mt-1">
                    {labelRole(locale, membership.role)} · {membership.currency}
                  </CardDescription>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline">{labelStatus(locale, membership.membershipStatus)}</Badge>
                  <Badge variant="outline">{labelStatus(locale, membership.groupStatus)}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
                  <Value label={locale === "sw" ? "Namba ya mwanachama" : "Member number"}>{membership.memberNumber ?? "—"}</Value>
                  <Value label={locale === "sw" ? "Tarehe ya kujiunga" : "Joined"}>{formatDate(locale, membership.joinedAt)}</Value>
                  <Value label={locale === "sw" ? "Hali ya taarifa za mwanachama" : "Member profile status"}>
                    {membership.profileStatus ? labelStatus(locale, membership.profileStatus) : "—"}
                  </Value>
                  <Value label={locale === "sw" ? "Anuani iliyohifadhiwa kwa kikundi hiki" : "Address stored for this group"}>
                    {membership.address ?? "—"}
                  </Value>
                  <Value label={locale === "sw" ? "Tarehe ya kuzaliwa iliyohifadhiwa kwa kikundi hiki" : "Date of birth stored for this group"}>
                    {formatDate(locale, membership.dateOfBirth)}
                  </Value>
                </dl>
                <Button asChild variant="outline" size="sm">
                  <Link to={`/groups/controls?groupId=${encodeURIComponent(membership.groupId)}`}>
                    {locale === "sw" ? "Fungua usimamizi wa kikundi" : "Open group controls"}
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </section>
      ) : null}

      {tab === "finance" ? (
        <section className="grid gap-4">
          <div>
            <h2 className="text-lg font-semibold">{locale === "sw" ? "Miamala ya mwanakikundi" : "Member financial records"}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {locale === "sw"
                ? "Miamala iliyokamilika huonyeshwa pamoja na rekodi zake; malipo yaliyoshindikana yanaonekana tofauti."
                : "Completed payments are represented by their recorded financial entry; failed attempts remain visible separately."}
            </p>
          </div>
          {financialRecords.isPending ? <LoadingPanel /> : null}
          {financialRecords.isError ? <ErrorPanel message={errorMessage(financialRecords.error)} onRetry={() => financialRecords.refetch()} /> : null}
          {financialRecords.isSuccess && financialRows.length === 0 ? (
            <EmptyPanel title={locale === "sw" ? "Bado hakuna miamala" : "No financial records"} />
          ) : null}
          {financialRecords.isSuccess && financialRows.length > 0 ? (
            <div className="grid gap-3">
              {financialRows.map((record) => (
                <FinancialRecordCard key={`${record.kind}-${record.id}`} record={record} locale={locale} />
              ))}
              <HistoryPagination
                locale={locale}
                offset={financeOffset}
                hasMore={financialRecords.data.page.hasMore}
                isFetching={financialRecords.isFetching}
                onPrevious={() => setFinanceOffset(Math.max(0, financeOffset - HISTORY_PAGE_SIZE))}
                onNext={() => setFinanceOffset(financeOffset + HISTORY_PAGE_SIZE)}
              />
            </div>
          ) : null}
        </section>
      ) : null}

      {tab === "activity" ? (
        <section className="grid gap-4">
          <div>
            <h2 className="text-lg font-semibold">{locale === "sw" ? "Shughuli za akaunti" : "Account activity"}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {locale === "sw" ? "Historia hii inategemea kumbukumbu zilizopo kwenye mfumo." : "This history includes events recorded by the system."}
            </p>
          </div>
          {activity.isPending ? <LoadingPanel /> : null}
          {activity.isError ? <ErrorPanel message={errorMessage(activity.error)} onRetry={() => activity.refetch()} /> : null}
          {activity.isSuccess && activityRows.length === 0 ? (
            <EmptyPanel title={locale === "sw" ? "Bado hakuna shughuli zilizorekodiwa" : "No recorded activity"} />
          ) : null}
          {activity.isSuccess && activityRows.length > 0 ? (
            <div className="grid gap-3">
              {activityRows.map((event) => (
                <Card key={event.id}>
                  <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="font-medium">{activityLabel(locale, event)}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {event.actorName || actorLabel(locale, event.actorType)}
                      </p>
                    </div>
                    <time className="shrink-0 text-sm text-muted-foreground" dateTime={event.occurredAt}>
                      {formatDate(locale, event.occurredAt, true)}
                    </time>
                  </CardContent>
                </Card>
              ))}
              <HistoryPagination
                locale={locale}
                offset={activityOffset}
                hasMore={activity.data.page.hasMore}
                isFetching={activity.isFetching}
                onPrevious={() => setActivityOffset(Math.max(0, activityOffset - HISTORY_PAGE_SIZE))}
                onNext={() => setActivityOffset(activityOffset + HISTORY_PAGE_SIZE)}
              />
            </div>
          ) : null}
        </section>
      ) : null}

      {tab === "security" ? (
        <section className="grid gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><ShieldCheck className="size-4" />{locale === "sw" ? "Usalama wa akaunti" : "Account security"}</CardTitle>
              <CardDescription>{locale === "sw" ? "Muhtasari wa vipindi na vifaa vilivyosajiliwa." : "Summary of sessions and registered devices."}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-5 sm:grid-cols-2">
              <Value label={locale === "sw" ? "Vipindi vinavyotumika sasa" : "Active sessions"}>
                {security.activeSessionCount}
              </Value>
              <Value label={locale === "sw" ? "Matumizi ya mwisho yaliyorekodiwa" : "Last recorded session use"}>
                {formatDate(locale, user.lastLoginAt, true)}
              </Value>
            </CardContent>
          </Card>
          <div className="flex items-start gap-3 rounded-xl border bg-muted/30 p-4 text-sm text-muted-foreground">
            <Clock3 className="mt-0.5 size-4 shrink-0" />
            <p>
              {locale === "sw"
                ? "Mfumo hauhifadhi historia kamili ya kila kuingia. Tarehe iliyoonyeshwa ni matumizi ya mwisho ya kipindi yaliyorekodiwa."
                : "The system does not store a complete login history. The date shown is the most recent recorded session use."}
            </p>
          </div>
          <div className="grid gap-3">
            <h2 className="text-lg font-semibold">{locale === "sw" ? "Vifaa vilivyosajiliwa" : "Registered devices"}</h2>
            {security.devices.length === 0 ? (
              <EmptyPanel title={locale === "sw" ? "Hakuna kifaa kilichosajiliwa" : "No registered devices"} />
            ) : security.devices.map((device) => (
              <Card key={device.id}>
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="font-medium">{device.name || (locale === "sw" ? "Kifaa" : "Device")}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {device.platform} · {locale === "sw" ? "Mara ya mwisho" : "Last active"} {formatDate(locale, device.lastActiveAt, true)}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {locale === "sw" ? "PIN ya kifaa" : "Device PIN"}: {device.pinConfigured
                        ? locale === "sw" ? "Imewekwa" : "Configured"
                        : locale === "sw" ? "Haijawekwa" : "Not configured"}
                    </p>
                  </div>
                  <Badge variant="outline">{device.revokedAt
                    ? locale === "sw" ? "Kimeondolewa" : "Revoked"
                    : locale === "sw" ? "Kinatambuliwa" : "Registered"}</Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      <Dialog open={statusDialogOpen} onOpenChange={setStatusDialogOpen}>
        <DialogContent>
          <form onSubmit={submitStatusChange} className="grid gap-4">
            <DialogHeader>
              <DialogTitle>
                {targetStatus === "suspended"
                  ? locale === "sw" ? "Simamisha akaunti" : "Suspend account"
                  : locale === "sw" ? "Rejesha akaunti" : "Restore account"}
              </DialogTitle>
              <DialogDescription>
                {locale === "sw"
                  ? "Mabadiliko haya yatarekodiwa. Thibitisha nenosiri lako na ueleze sababu."
                  : "This change will be recorded. Confirm your password and provide a reason."}
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-2">
              <Label htmlFor="status-reason">{locale === "sw" ? "Sababu" : "Reason"}</Label>
              <Input
                id="status-reason"
                required
                minLength={3}
                maxLength={1000}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                autoComplete="off"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="step-up-password">{locale === "sw" ? "Nenosiri lako la msimamizi" : "Your administrator password"}</Label>
              <Input
                id="step-up-password"
                type="password"
                required
                value={stepUpPassword}
                onChange={(event) => setStepUpPassword(event.target.value)}
                autoComplete="current-password"
              />
            </div>
            {statusMutation.isError ? <ErrorPanel message={errorMessage(statusMutation.error)} /> : null}
            <DialogFooter>
              <Button type="button" variant="outline" disabled={statusMutation.isPending} onClick={() => setStatusDialogOpen(false)}>
                {locale === "sw" ? "Ghairi" : "Cancel"}
              </Button>
              <Button type="submit" variant={targetStatus === "suspended" ? "destructive" : "default"} disabled={statusMutation.isPending}>
                {statusMutation.isPending
                  ? locale === "sw" ? "Inahifadhi..." : "Saving..."
                  : locale === "sw" ? "Thibitisha" : "Confirm"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function FinancialRecordCard({
  record,
  locale,
}: {
  record: AdminUserFinancialRecord;
  locale: "sw" | "en";
}) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="font-medium">{labelTransactionKind(locale, record.kind)}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {record.groupName ?? (locale === "sw" ? "Muamala wa akaunti" : "Account transaction")}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatDate(locale, record.createdAt, true)}
            {record.reference ? ` · ${locale === "sw" ? "Namba ya muamala" : "Reference"}: ${record.reference}` : ""}
          </p>
          {record.feeAmount > 0 ? (
            <p className="mt-1 text-sm text-muted-foreground">
              {locale === "sw" ? "Ada" : "Fee"}: {formatMoney(locale, record.feeAmount, record.currency)}
            </p>
          ) : null}
          {record.shares !== null ? (
            <p className="mt-1 text-sm text-muted-foreground">
              {locale === "sw" ? "Idadi ya hisa" : "Number of shares"}: {record.shares}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
          <Badge variant="outline">{labelStatus(locale, record.status)}</Badge>
          <span className="font-semibold">{formatMoney(locale, record.amount, record.currency)}</span>
        </div>
      </CardContent>
    </Card>
  );
}

function HistoryPagination({
  locale,
  offset,
  hasMore,
  isFetching,
  onPrevious,
  onNext,
}: {
  locale: "sw" | "en";
  offset: number;
  hasMore: boolean;
  isFetching: boolean;
  onPrevious: () => void;
  onNext: () => void;
}) {
  return (
    <div className="flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-foreground">
        {locale === "sw" ? `Ukurasa wa ${Math.floor(offset / HISTORY_PAGE_SIZE) + 1}` : `Page ${Math.floor(offset / HISTORY_PAGE_SIZE) + 1}`}
      </p>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" size="sm" disabled={offset === 0 || isFetching} onClick={onPrevious}>
          {locale === "sw" ? "Nyuma" : "Previous"}
        </Button>
        <Button type="button" variant="outline" size="sm" disabled={!hasMore || isFetching} onClick={onNext}>
          {locale === "sw" ? "Mbele" : "Next"}
        </Button>
      </div>
    </div>
  );
}
