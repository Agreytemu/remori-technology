import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  CircleAlert,
  LoaderCircle,
  MessageCircle,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Unplug,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/common/page-header";
import { EmptyPanel, ErrorPanel, LoadingPanel } from "@/components/common/state-panels";
import { TransientFeedback } from "@/components/common/transient-feedback";
import {
  disconnectWhatsapp,
  getWhatsappMonitoring,
  getWhatsappMessageHistory,
  getWhatsappQr,
  getWhatsappStatus,
  logoutWhatsapp,
  reconnectWhatsapp,
  sendWhatsappMessage,
  startWhatsapp,
  type WhatsappConnectionStatus,
} from "@/features/admin/api";
import { isApiConfigured, errorMessage } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { labelStatus, useLocale } from "@/lib/locale-context";

const statusTone: Record<WhatsappConnectionStatus, "default" | "secondary" | "destructive" | "outline"> = {
  connected: "default",
  connecting: "secondary",
  disconnected: "outline",
  reconnecting: "secondary",
  logged_out: "destructive",
  error: "destructive",
  waiting_for_lock: "secondary",
};

const messageKindLabels: Record<string, { sw: string; en: string }> = {
  announcement: { sw: "Tangazo", en: "Announcement" },
  contribution: { sw: "Mchango", en: "Contribution" },
  loan: { sw: "Mkopo", en: "Loan" },
  otp: { sw: "Msimbo wa usalama", en: "Security code" },
  repayment: { sw: "Marejesho", en: "Repayment" },
  shares: { sw: "Hisa", en: "Shares" },
  text: { sw: "Ujumbe", en: "Message" },
  transaction: { sw: "Muamala", en: "Transaction" },
  withdrawal: { sw: "Kutoa fedha", en: "Withdrawal" },
};

export function WhatsappPage() {
  const { locale } = useLocale();
  const sw = locale === "sw";
  const queryClient = useQueryClient();
  const [phone, setPhone] = useState("");
  const [kind, setKind] = useState<"text" | "transaction" | "announcement" | "contribution" | "shares" | "loan" | "repayment" | "withdrawal">("text");
  const [body, setBody] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  const status = useQuery({
    queryKey: ["admin", "whatsapp", "status"],
    queryFn: getWhatsappStatus,
    enabled: isApiConfigured,
    refetchInterval: 5_000,
  });

  const shouldPollQr =
    status.data?.status === "connecting" || status.data?.status === "reconnecting";
  const qr = useQuery({
    queryKey: ["admin", "whatsapp", "qr"],
    queryFn: getWhatsappQr,
    enabled: isApiConfigured && shouldPollQr,
    refetchInterval: 10_000,
    retry: false,
  });

  const history = useQuery({
    queryKey: ["admin", "whatsapp", "history"],
    queryFn: () => getWhatsappMessageHistory(50),
    enabled: isApiConfigured,
  });

  const monitoring = useQuery({
    queryKey: ["admin", "whatsapp", "monitoring"],
    queryFn: getWhatsappMonitoring,
    enabled: isApiConfigured,
    refetchInterval: 15_000,
  });

  useEffect(() => {
    if (status.data?.status === "connected") {
      void queryClient.invalidateQueries({ queryKey: ["admin", "whatsapp", "qr"] });
    }
  }, [status.data?.status, queryClient]);

  const refreshWhatsapp = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin", "whatsapp", "status"] });
  };

  const start = useMutation({
    mutationFn: startWhatsapp,
    onSuccess: async () => {
      setActionMessage(sw ? "Muunganisho umeanzishwa." : "Connection started.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin", "whatsapp", "status"] }),
        queryClient.invalidateQueries({ queryKey: ["admin", "whatsapp", "qr"] }),
      ]);
    },
  });

  const reconnect = useMutation({
    mutationFn: reconnectWhatsapp,
    onSuccess: async () => {
      setActionMessage(sw ? "WhatsApp inaunganisha upya." : "WhatsApp is reconnecting.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin", "whatsapp", "status"] }),
        queryClient.invalidateQueries({ queryKey: ["admin", "whatsapp", "qr"] }),
      ]);
    },
  });

  const disconnect = useMutation({
    mutationFn: disconnectWhatsapp,
    onSuccess: async () => {
      setActionMessage(sw ? "WhatsApp imetenganishwa." : "WhatsApp disconnected.");
      await refreshWhatsapp();
    },
  });

  const logout = useMutation({
    mutationFn: async () => {
      await logoutWhatsapp();
      return startWhatsapp();
    },
    onSuccess: async () => {
      setActionMessage(
        sw
          ? "Kikao kimeondolewa; QR mpya inaandaliwa. Skani msimbo utakapoonekana."
          : "Session removed; a new QR code is being prepared. Scan it when it appears."
      );
    },
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin", "whatsapp", "status"] }),
        queryClient.invalidateQueries({ queryKey: ["admin", "whatsapp", "qr"] }),
      ]);
    },
  });

  const send = useMutation({
    mutationFn: sendWhatsappMessage,
    onSuccess: async (result) => {
      setActionMessage(
        result.duplicate
          ? (sw ? "Ujumbe tayari uliwasilishwa kwa keyi hii." : "This message was already submitted.")
          : (sw ? "Ujumbe umewekwa kwenye foleni." : "Message queued for delivery.")
      );
      setBody("");
      await queryClient.invalidateQueries({ queryKey: ["admin", "whatsapp", "history"] });
    },
  });

  const actionError =
    start.error ?? reconnect.error ?? disconnect.error ?? logout.error ?? send.error;
  const busy =
    start.isPending || reconnect.isPending || disconnect.isPending || logout.isPending;
  const isConnected = status.data?.status === "connected";
  const isConnecting =
    status.data?.status === "connecting" || status.data?.status === "reconnecting";
  const ConnectionIcon = isConnected
    ? CheckCircle2
    : isConnecting
      ? LoaderCircle
      : CircleAlert;
  const connectionLabel = status.data
    ? labelStatus(locale, status.data.status)
    : status.isError
      ? (sw ? "Huduma haipatikani" : "Service unavailable")
      : (sw ? "Inakagua..." : "Checking...");
  const reconnectNotice =
    status.data?.status === "logged_out" || status.data?.lastErrorCode === "401"
      ? (sw
        ? "Kikao kimekataliwa. Chagua “Ondoa kikao”, kisha unganisha tena na skani QR mpya."
        : "The session was logged out. Choose “Log out”, then connect again and scan a fresh QR code.")
      : status.data?.status === "waiting_for_lock"
        ? (sw
          ? "WhatsApp inasubiri nafasi ya muunganisho. Huduma itajaribu tena yenyewe."
          : "WhatsApp is waiting for the connection lock. The service will retry automatically.")
        : status.data?.status === "reconnecting"
          ? (sw
            ? "Muunganisho umekatika; huduma inajaribu tena. Ikifika kikomo, itaanzisha socket upya na kuendelea."
            : "The connection dropped; the service is retrying. After its retry limit, it restarts the socket and keeps trying.")
          : status.data?.status === "error"
            ? (sw
              ? "WhatsApp imesimamisha kuunganisha tena. Kagua akaunti; huenda ukahitaji kuondoa kikao na kuskani QR mpya."
              : "WhatsApp stopped reconnecting. Check the account; you may need to log out and scan a fresh QR code.")
            : null;

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow={sw ? "KITUO CHA MAWASILIANO" : "COMMUNICATIONS CENTER"}
        title="WhatsApp Business"
        description={sw
          ? "Simamia akaunti rasmi, arifa za wanachama na ujumbe wa VICOBA sehemu moja."
          : "Manage the official account, member notifications, and VICOBA messages in one place."}
        action={
          <Button variant="outline" size="sm" onClick={() => void refreshWhatsapp()}>
            <RefreshCw className="size-4" />
            {sw ? "Pakia upya" : "Refresh"}
          </Button>
        }
      />

      <Card className="overflow-hidden border-emerald-700/20 bg-gradient-to-br from-emerald-600 via-green-600 to-emerald-700 text-white shadow-lg shadow-emerald-950/10">
        <CardContent className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div className="flex min-w-0 items-start gap-4">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20">
              <MessageCircle className="size-8" />
            </div>
            <div className="grid gap-2">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/75">
                VICOBA KIDIGITALI · OFFICIAL ACCOUNT
              </p>
              <h2 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
                {sw ? "Kituo rasmi cha WhatsApp" : "Official WhatsApp channel"}
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed text-white/80">
                {sw
                  ? "Tuma OTP salama na taarifa za michango, hisa na huduma moja kwa moja kwa wanachama."
                  : "Send secure verification codes and contribution, share, and service updates to members."}
              </p>
            </div>
          </div>
          <div
            className={`inline-flex w-fit items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-sm font-semibold ${
              isConnected ? "bg-white/20" : "bg-black/10"
            }`}
          >
            <ConnectionIcon className={`size-4 ${isConnecting ? "animate-spin" : ""}`} />
            {connectionLabel}
          </div>
          <div className="grid gap-3 border-t border-white/20 pt-5 sm:grid-cols-3 lg:col-span-2">
            <div className="grid gap-1">
              <span className="text-xs text-white/70">{sw ? "Namba iliyounganishwa" : "Connected number"}</span>
              <span className="text-sm font-semibold">{status.data?.connectedPhone ?? "—"}</span>
            </div>
            <div className="grid gap-1">
              <span className="text-xs text-white/70">{sw ? "Kikao kilichohifadhiwa" : "Saved session"}</span>
              <span className="text-sm font-semibold">
                {status.data?.hasCredentials ? (sw ? "Ndiyo" : "Available") : (sw ? "Bado" : "Not linked")}
              </span>
            </div>
            <div className="grid gap-1">
              <span className="text-xs text-white/70">{sw ? "Muunganisho wa mwisho" : "Last connected"}</span>
              <span className="text-sm font-semibold">
                {status.data?.lastConnectedAt ? formatDateTime(status.data.lastConnectedAt) : "—"}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-emerald-500/20">
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-3">
            <MessageCircle className="size-5 text-emerald-600" />
            {sw ? "Msaidizi wa huduma kwa wateja" : "Customer support assistant"}
            <Badge variant={isConnected ? "default" : "secondary"}>
              {isConnected
                ? (sw ? "Inatumika" : "Active")
                : (sw ? "Inasubiri muunganisho" : "Waiting for connection")}
            </Badge>
          </CardTitle>
          <CardDescription>
            {sw
              ? "Hujibu ujumbe wa moja kwa moja kwa Kiswahili au Kiingereza kuhusu michango, hisa, mikopo, akaunti na msaada wa kikundi."
              : "Automatically answers direct messages in Swahili or English about contributions, shares, loans, accounts, and group support."}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
          <p>
            {sw
              ? "Tumia MENU kuona machaguo. Bot haitumii AI ya nje, haisomi ujumbe wa vikundi, wala haihifadhi maudhui ya ujumbe."
              : "Reply MENU to see options. The bot uses no external AI, does not read group messages, and does not store message content."}
          </p>
          <p>
            {sw
              ? "Maamuzi ya akaunti, mikopo na kanuni za kikundi huelekezwa kwa msimamizi; bot haiidhinishi maombi."
              : "Account decisions, loans, and group rules are referred to an administrator; the bot cannot approve requests."}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{sw ? "Ufuatiliaji wa huduma" : "Service monitoring"}</CardTitle>
          <CardDescription>
            {sw
              ? "Vipimo vya foleni, msaidizi na matukio ya uendeshaji. Ujumbe uliokubaliwa na WhatsApp si uthibitisho wa kufikishwa."
              : "Queue, assistant, and operational metrics. Acceptance by WhatsApp is not confirmation of delivery."}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {monitoring.isPending ? <LoadingPanel /> : null}
          {monitoring.isError ? (
            <ErrorPanel
              message={errorMessage(monitoring.error)}
              onRetry={() => monitoring.refetch()}
            />
          ) : null}
          {monitoring.data ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  [sw ? "Foleni inayosubiri" : "Pending queue", monitoring.data.queue.pending],
                  [sw ? "Inachakatwa" : "Processing", monitoring.data.queue.processing],
                  [sw ? "Imeshindwa / imekataliwa" : "Failed / dead", monitoring.data.queue.failed + monitoring.data.queue.dead],
                  [sw ? "Mazungumzo hai" : "Active conversations", monitoring.data.conversations.active],
                  [sw ? "Yanasubiri PIN" : "Awaiting PIN", monitoring.data.conversations.awaitingPin],
                  [sw ? "Ombi la msaada" : "Support flow", monitoring.data.conversations.supportFlow],
                  [sw ? "Ujumbe uliokubaliwa · saa 24" : "Outbound accepted · 24h", monitoring.data.queue.sentAcceptedByWhatsAppLast24Hours],
                  [sw ? "OTP zilizokubaliwa · saa 24" : "OTPs accepted · 24h", monitoring.data.queue.otpAcceptedByWhatsAppLast24Hours],
                  [sw ? "Majibu ya bot yaliyokubaliwa · saa 24" : "Bot replies accepted · 24h", monitoring.data.operationalEvents.inbound_reply_accepted?.last24Hours ?? 0],
                ].map(([label, value]) => (
                  <div className="rounded-xl border bg-muted/20 p-4" key={String(label)}>
                    <p className="text-sm text-muted-foreground">{label}</p>
                    <p className="mt-1 text-2xl font-semibold">{value}</p>
                  </div>
                ))}
              </div>
              <div className="grid gap-2 rounded-xl border p-4 text-sm sm:grid-cols-3">
                <p>
                  {sw ? "Ujumbe unaorudiwa · saa 24: " : "Duplicate inbound · 24h: "}
                  {monitoring.data.operationalEvents.inbound_duplicate?.last24Hours ?? 0}
                </p>
                <p>
                  {sw ? "Hitilafu za msaidizi · siku 7: " : "Assistant failures · 7d: "}
                  {monitoring.data.operationalEvents.inbound_processing_failure?.last7Days ?? 0}
                </p>
                <p>
                  {sw ? "Socket zilizowashwa upya · siku 7: " : "Socket restarts · 7d: "}
                  {monitoring.data.operationalEvents.connection_restart?.last7Days ?? 0}
                </p>
                <p>
                  {sw ? "Mabadiliko ya muunganisho · siku 7: " : "Connection transitions · 7d: "}
                  {monitoring.data.operationalEvents.connection_transition?.last7Days ?? 0}
                </p>
              </div>
              {monitoring.data.conversations.unreadable > 0 ? (
                <p className="text-sm text-amber-700 dark:text-amber-300" role="status">
                  {sw
                    ? `Mazungumzo ${monitoring.data.conversations.unreadable} hayawezi kusomwa kwa vipimo.`
                    : `${monitoring.data.conversations.unreadable} conversations could not be read for metrics.`}
                </p>
              ) : null}
              <p className="text-xs text-muted-foreground">
                {sw
                  ? `Imesasishwa: ${formatDateTime(monitoring.data.generatedAt)} · WhatsApp haithibitishi kufikishwa kwa ujumbe katika vipimo hivi.`
                  : `Updated: ${formatDateTime(monitoring.data.generatedAt)} · WhatsApp delivery receipts are not available in these metrics.`}
              </p>
            </>
          ) : null}
        </CardContent>
      </Card>

      {status.isPending ? <LoadingPanel /> : null}
      {status.isError ? <ErrorPanel message={errorMessage(status.error)} onRetry={() => status.refetch()} /> : null}

      {actionError ? (
        <ErrorPanel message={errorMessage(actionError)} />
      ) : null}

      {actionMessage ? (
        <TransientFeedback title={sw ? "Taarifa" : "Status"} message={actionMessage} tone="success" />
      ) : null}

      {status.data ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(300px,0.72fr)]">
          <Card className="overflow-hidden">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                  <QrCode className="size-5" />
                </span>
                <span>{sw ? "Unganisha kifaa" : "Link a device"}</span>
              </CardTitle>
              <CardDescription>
                {sw
                  ? "Unganisha simu ya akaunti rasmi kwa kuskani msimbo wa QR."
                  : "Connect the official account phone by scanning its QR code."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {status.data.status === "connected" ? (
                <div className="flex min-h-72 flex-col items-center justify-center gap-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-6 text-center">
                  <span className="flex size-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="size-8" />
                  </span>
                  <div className="grid gap-1">
                    <p className="text-lg font-semibold">
                      {sw ? "Akaunti iko tayari" : "Account is ready"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {status.data.connectedPhone ?? (sw ? "Namba haijapatikana" : "Phone not available")}
                    </p>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    <ShieldCheck className="mr-1 inline size-3.5" />
                    {sw ? "Kikao kimehifadhiwa kwa usalama." : "Session is securely saved."}
                  </p>
                </div>
              ) : status.data.status === "disconnected" ? (
                <div className="grid min-h-72 content-center justify-items-center gap-5 rounded-2xl border border-dashed bg-muted/30 p-6 text-center">
                  <span className="flex size-16 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                    <Smartphone className="size-8" />
                  </span>
                  <div className="grid max-w-lg gap-2">
                    <h3 className="text-lg font-semibold">
                      {status.data.hasCredentials
                        ? (sw ? "Rejesha akaunti yako" : "Restore your account")
                        : (sw ? "Unganisha WhatsApp yako" : "Connect your WhatsApp")}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {status.data.hasCredentials
                        ? (sw
                          ? "Kikao salama kipo. Bonyeza Anzisha muunganisho ili kukirejesha."
                          : "A saved session is available. Start the connection to restore it.")
                        : (sw
                          ? "Anzisha muunganisho, kisha skani QR kwa simu yenye akaunti rasmi."
                          : "Start the connection, then scan the QR code with the phone that owns the account.")}
                    </p>
                  </div>
                  <div className="grid w-full max-w-xl gap-3 text-left sm:grid-cols-3">
                    {[
                      sw ? "Fungua WhatsApp" : "Open WhatsApp",
                      sw ? "Vifaa vilivyounganishwa" : "Linked devices",
                      sw ? "Unganisha kifaa" : "Link a device",
                    ].map((step, index) => (
                      <div className="flex items-center gap-2 rounded-xl border bg-background p-3 text-xs" key={step}>
                        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 font-semibold text-emerald-700 dark:text-emerald-300">
                          {index + 1}
                        </span>
                        <span>{step}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : qr.fetchStatus === "fetching" ? (
                <div className="grid min-h-72 place-content-center justify-items-center gap-3 rounded-2xl border bg-muted/20 p-6 text-center">
                  <LoaderCircle className="size-8 animate-spin text-emerald-600" />
                  <p className="font-medium">{sw ? "Inatafuta msimbo salama..." : "Preparing a secure QR code..."}</p>
                  <p className="text-sm text-muted-foreground">
                    {sw ? "Subiri kidogo, kisha skani kwa simu." : "This may take a moment. Scan it with your phone when it appears."}
                  </p>
                </div>
              ) : qr.isError ? (
                <div className="grid justify-items-center gap-3">
                  <EmptyPanel
                    title={sw ? "Msimbo wa QR haujapatikana" : "QR code is not available"}
                    description={sw
                      ? "Socket inaweza kuwa imekwama. Anzisha upya pairing ili kutengeneza QR mpya."
                      : "The socket may be stuck. Restart pairing to generate a fresh QR code."}
                  />
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() => reconnect.mutate()}
                  >
                    {reconnect.isPending
                      ? (sw ? "Inaanzisha upya..." : "Restarting...")
                      : (sw ? "Tengeneza QR mpya" : "Generate new QR")}
                  </Button>
                </div>
              ) : qr.data ? (
                <div className="grid justify-items-center gap-3">
                  <img
                    src={qr.data.dataUrl}
                    alt={sw ? "Msimbo wa QR wa WhatsApp" : "WhatsApp QR code"}
                    className="size-72 max-w-full rounded-2xl border bg-white p-3 shadow-sm"
                  />
                  <p className="text-xs text-muted-foreground">
                    {sw ? "Unamalizika" : "Expires"}: {formatDateTime(qr.data.expiresAt)}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void qr.refetch()}
                  >
                    {sw ? "Onyesha msimbo mpya" : "Refresh QR"}
                  </Button>
                </div>
              ) : (
                <EmptyPanel
                  title={labelStatus(locale, status.data.status)}
                  description={sw
                    ? "Angalia hali ya muunganisho au jaribu tena baada ya muda mfupi."
                    : "Check the connection status or try again in a moment."}
                />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="size-5 text-emerald-600" />
                {sw ? "Hali ya akaunti" : "Account health"}
              </CardTitle>
              <CardDescription>
                {sw ? "Hali ya moja kwa moja ya akaunti na kikao." : "Live connection and session details."}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-muted-foreground">{sw ? "Muunganisho" : "Connection"}</span>
                <Badge variant={statusTone[status.data.status]}>
                  {labelStatus(locale, status.data.status)}
                </Badge>
              </div>
              {reconnectNotice ? (
                <div
                  className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-sm"
                  role="status"
                >
                  <CircleAlert className="mt-0.5 size-4 shrink-0 text-amber-600" />
                  <p className="leading-relaxed">{reconnectNotice}</p>
                </div>
              ) : null}
              <div className="grid gap-1 text-sm">
                <span className="text-muted-foreground">{sw ? "Namba ya akaunti" : "Account number"}</span>
                <span>{status.data.connectedPhone ?? "—"}</span>
              </div>
              <div className="grid gap-1 text-sm">
                <span className="text-muted-foreground">{sw ? "Kikao salama" : "Saved session"}</span>
                <span>
                  {status.data.hasCredentials
                    ? (sw ? "Kimehifadhiwa" : "Available")
                    : (sw ? "Hakijahifadhiwa" : "Not available")}
                </span>
              </div>
              <div className="grid gap-1 text-sm">
                <span className="text-muted-foreground">{sw ? "Majaribio ya kuunganisha" : "Reconnect attempts"}</span>
                <span>{status.data.retryCount}</span>
              </div>
              <div className="grid gap-1 text-sm">
                <span className="text-muted-foreground">{sw ? "Mara ya mwisho kutenganishwa" : "Last disconnected"}</span>
                <span>{status.data.lastDisconnectedAt ? formatDateTime(status.data.lastDisconnectedAt) : "—"}</span>
              </div>
              <div className="grid gap-2">
                {isConnected ? (
                  <Button variant="outline" disabled={busy} onClick={() => reconnect.mutate()}>
                    <RefreshCw className="size-4" />
                    {sw ? "Unganisha upya" : "Reconnect"}
                  </Button>
                ) : isConnecting ? (
                  <Button variant="outline" disabled>
                    <LoaderCircle className="size-4 animate-spin" />
                    {sw ? "Inaandaa muunganisho..." : "Preparing connection..."}
                  </Button>
                ) : (
                  <Button disabled={busy} onClick={() => start.mutate()}>
                    {start.isPending
                      ? (sw ? "Inaanzisha..." : "Starting...")
                      : (sw ? "Unganisha WhatsApp" : "Connect WhatsApp")}
                  </Button>
                )}

                {status.data.status !== "disconnected" ? (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="outline" disabled={busy}>
                        <Unplug className="size-4" />
                        {sw ? "Tenganisha" : "Disconnect"}
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>{sw ? "Tenganisha WhatsApp?" : "Disconnect WhatsApp?"}</AlertDialogTitle>
                        <AlertDialogDescription>
                          {sw
                            ? "Kikao kitafungwa lakini taarifa zake zitaendelea kuhifadhiwa."
                            : "The live session will stop while its saved credentials remain available."}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>{sw ? "Ghairi" : "Cancel"}</AlertDialogCancel>
                        <AlertDialogAction onClick={() => disconnect.mutate()}>
                          {sw ? "Tenganisha" : "Disconnect"}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                ) : null}

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" disabled={busy || !status.data.hasCredentials}>
                      {sw ? "Ondoa kikao" : "Log out"}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>{sw ? "Ondoa kikao cha WhatsApp?" : "Log out WhatsApp?"}</AlertDialogTitle>
                      <AlertDialogDescription>
                        {sw
                          ? "Kikao kilichohifadhiwa kitafutwa na QR mpya itaanzishwa ili uunganishe tena."
                          : "The saved session will be removed and a fresh QR pairing will start immediately."}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>{sw ? "Ghairi" : "Cancel"}</AlertDialogCancel>
                      <AlertDialogAction variant="destructive" onClick={() => logout.mutate()}>
                        {sw ? "Ondoa kikao" : "Log out"}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageCircle className="size-5" />
            {sw ? "Tuma ujumbe wa jaribio" : "Send test message"}
          </CardTitle>
          <CardDescription>
            {sw
              ? "Ujumbe unaenda kwenye foleni ya kudumu; kifedha hakiingiliani na matokeo ya WhatsApp."
              : "Messages enter the durable queue; WhatsApp delivery never affects financial operations."}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="wa-phone">{sw ? "Namba ya simu" : "Phone number"}</Label>
              <Input
                id="wa-phone"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="0712345678"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="wa-kind">{sw ? "Aina ya ujumbe" : "Message type"}</Label>
              <Select
                value={kind}
                onValueChange={(value) => setKind(value as typeof kind)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[
                    ["text", sw ? "Ujumbe" : "Text"],
                    ["transaction", sw ? "Muamala" : "Transaction"],
                    ["announcement", sw ? "Tangazo" : "Announcement"],
                    ["contribution", sw ? "Mchango" : "Contribution"],
                    ["shares", sw ? "Hisa" : "Shares"],
                    ["loan", sw ? "Mkopo" : "Loan"],
                    ["repayment", sw ? "Marejesho" : "Repayment"],
                    ["withdrawal", sw ? "Kutoa" : "Withdrawal"],
                  ].map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="wa-body">{sw ? "Maandishi" : "Message"}</Label>
            <Textarea
              id="wa-body"
              value={body}
              onChange={(event) => setBody(event.target.value)}
              maxLength={2000}
              placeholder={sw ? "Andika ujumbe..." : "Write a message..."}
            />
          </div>
          <div>
            <Button
              disabled={!phone.trim() || !body.trim() || send.isPending}
              onClick={() => send.mutate({
                phone: phone.trim(),
                kind,
                fields: { body: body.trim() },
                idempotencyKey: `wa-admin:${crypto.randomUUID()}`,
              })}
            >
              {send.isPending
                ? (sw ? "Inatuma..." : "Queueing...")
                : (sw ? "Weka kwenye foleni" : "Queue message")}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{sw ? "Historia ya ujumbe" : "Message history"}</CardTitle>
          <CardDescription>
            {sw ? "Hali ya foleni na ujumbe wa mwisho." : "Recent queue and delivery results."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {history.isPending ? <LoadingPanel /> : null}
          {history.isError ? <ErrorPanel message={errorMessage(history.error)} onRetry={() => history.refetch()} /> : null}
          {history.isSuccess && history.data.length === 0 ? (
            <EmptyPanel
              title={sw ? "Hakuna ujumbe" : "No messages"}
              description={sw ? "Bado hakuna ujumbe ulioingizwa kwenye foleni." : "No messages have been queued yet."}
            />
          ) : null}
          {history.isSuccess && history.data.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{sw ? "Simu" : "Phone"}</TableHead>
                    <TableHead>{sw ? "Aina" : "Kind"}</TableHead>
                    <TableHead>{sw ? "Hali" : "Status"}</TableHead>
                    <TableHead>{sw ? "Jaribio" : "Attempts"}</TableHead>
                    <TableHead>{sw ? "Tarehe" : "Created"}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {history.data.map((message) => (
                    <TableRow key={message.id}>
                      <TableCell>{message.phone}</TableCell>
                      <TableCell>
                        {messageKindLabels[message.kind]?.[locale] ?? message.kind}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            message.status === "sent"
                              ? "default"
                              : message.status === "failed"
                                ? "destructive"
                                : "secondary"
                          }
                        >
                          {labelStatus(locale, message.status)}
                        </Badge>
                      </TableCell>
                      <TableCell>{message.attempts}</TableCell>
                      <TableCell>{formatDateTime(message.createdAt)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
