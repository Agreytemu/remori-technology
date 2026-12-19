import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpRight,
  CheckCircle2,
  LoaderCircle,
  MessageCircle,
  Power,
  QrCode,
  RefreshCw,
  Send,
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
  getWhatsappMessageHistory,
  getWhatsappMonitoring,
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
import { cn } from "@/lib/utils";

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

function StatusDot({ status }: { status: WhatsappConnectionStatus | "unknown" }) {
  const connected = status === "connected";
  const pending = status === "connecting" || status === "reconnecting" || status === "waiting_for_lock";
  const danger = status === "error" || status === "logged_out";
  return (
    <span className="relative flex size-2.5 shrink-0">
      {pending ? <span className="absolute inline-flex size-full animate-ping rounded-full bg-foreground/40" /> : null}
      {connected ? (
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500/40 [animation-duration:2.4s]" />
      ) : null}
      <span
        className={cn(
          "relative inline-flex size-2.5 rounded-full",
          connected && "bg-emerald-500",
          pending && "bg-foreground/50",
          danger && "bg-destructive",
          !connected && !pending && !danger && "bg-muted-foreground/40"
        )}
      />
    </span>
  );
}

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-xl border bg-card p-4 transition-colors hover:bg-muted/30">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function WhatsappPage() {
  const { locale } = useLocale();
  const sw = locale === "sw";
  const queryClient = useQueryClient();
  const [phone, setPhone] = useState("");
  const [kind, setKind] = useState<
    "text" | "transaction" | "announcement" | "contribution" | "shares" | "loan" | "repayment" | "withdrawal"
  >("text");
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
    refetchInterval: 3_000,
    retry: false,
  });

  const history = useQuery({
    queryKey: ["admin", "whatsapp", "history"],
    queryFn: () => getWhatsappMessageHistory(20),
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
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin", "whatsapp", "status"] }),
      queryClient.invalidateQueries({ queryKey: ["admin", "whatsapp", "monitoring"] }),
      queryClient.invalidateQueries({ queryKey: ["admin", "whatsapp", "history"] }),
    ]);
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
      setActionMessage(
        sw
          ? "Muunganisho umefungwa. Kikao kimehifadhiwa kwa kuunganisha tena."
          : "Connection stopped. The saved session was kept for reconnecting."
      );
      await refreshWhatsapp();
    },
  });

  const logout = useMutation({
    mutationFn: logoutWhatsapp,
    onSuccess: async () => {
      setActionMessage(
        sw
          ? "Kikao kimeondolewa. Unaweza kuunganisha akaunti mpya."
          : "Session removed. You can connect a new account."
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin", "whatsapp", "status"] }),
        queryClient.invalidateQueries({ queryKey: ["admin", "whatsapp", "qr"] }),
      ]);
    },
  });

  const switchAccount = useMutation({
    mutationFn: async () => {
      await logoutWhatsapp();
      return startWhatsapp();
    },
    onSuccess: async () => {
      setActionMessage(
        sw
          ? "Kikao cha awali kimeondolewa. Skani QR kuunganisha namba nyingine."
          : "Previous session removed. Scan the QR to connect a different number."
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
          ? sw
            ? "Ujumbe huu tayari ulikuwa kwenye foleni."
            : "This message was already queued."
          : sw
            ? "Ujumbe umewekwa kwenye foleni."
            : "Message queued for delivery."
      );
      setBody("");
      await queryClient.invalidateQueries({ queryKey: ["admin", "whatsapp", "history"] });
    },
  });

  const actionError =
    start.error ?? reconnect.error ?? disconnect.error ?? logout.error ?? switchAccount.error ?? send.error;
  const busy =
    start.isPending ||
    reconnect.isPending ||
    disconnect.isPending ||
    logout.isPending ||
    switchAccount.isPending;
  const s = status.data;
  const readyQr = qr.data?.status === "ready" ? qr.data : null;
  const isConnected = s?.status === "connected";
  const isConnecting = s?.status === "connecting" || s?.status === "reconnecting";
  const isWaiting = s?.status === "waiting_for_lock";
  const canConnect = s?.status === "disconnected" || s?.status === "logged_out" || s?.status === "error";

  const notice =
    s?.status === "logged_out" || s?.lastErrorCode === "401"
      ? sw
        ? "Kikao kimekatika. Ondoa kikao kisha unganisha upya na QR mpya."
        : "Session was logged out. Log out, then connect again and scan a fresh QR code."
      : s?.status === "waiting_for_lock"
        ? sw
          ? "Inasubiri nafasi ya muunganisho. Itajaribu tena yenyewe."
          : "Waiting for the connection lock. It will retry automatically."
        : s?.status === "reconnecting"
          ? sw
            ? "Muunganisho umekatika; huduma inajaribu kuurejesha."
            : "Connection dropped; the service is retrying automatically."
          : s?.status === "error"
            ? sw
              ? "Muunganisho umesimama. Jaribu kuunganisha upya au ondoa kikao."
              : "Connection stopped. Try reconnecting or log out and scan a new QR."
            : null;

  return (
    <div className="grid gap-6 animate-in fade-in duration-500">
      <PageHeader
        eyebrow={sw ? "Mawasiliano" : "Communications"}
        title="WhatsApp"
        description={
          sw
            ? "Unganisha akaunti rasmi na fuatilia ujumbe kwa wanachama."
            : "Connect the official account and track member messages."
        }
        action={
          <div className="flex items-center gap-2">
            {s ? (
              <Badge
                variant={statusTone[s.status]}
                className={cn(
                  "gap-2 px-3 py-1",
                  isConnected && "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                )}
              >
                <StatusDot status={s.status} />
                {labelStatus(locale, s.status)}
              </Badge>
            ) : null}
            <Button variant="outline" size="sm" onClick={() => void refreshWhatsapp()}>
              <RefreshCw className={cn("size-4", status.isFetching && "animate-spin")} />
              {sw ? "Sasisha" : "Refresh"}
            </Button>
          </div>
        }
      />

      {actionError ? <ErrorPanel message={errorMessage(actionError)} /> : null}
      {actionMessage ? (
        <TransientFeedback title={sw ? "Imefanikiwa" : "Success"} message={actionMessage} tone="success" />
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <Card className="overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-500">
          <CardHeader className="border-b bg-muted/20">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    "flex size-11 items-center justify-center rounded-xl border transition-colors duration-500",
                    isConnected
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "bg-background text-muted-foreground"
                  )}
                >
                  {isConnected ? (
                    <CheckCircle2 className="size-5" />
                  ) : isConnecting || isWaiting ? (
                    <LoaderCircle className="size-5 animate-spin" />
                  ) : (
                    <MessageCircle className="size-5" />
                  )}
                </div>
                <div>
                  <CardTitle className="text-lg">
                    {isConnected
                      ? sw
                        ? "Akaunti imeunganishwa"
                        : "Account connected"
                      : isConnecting || isWaiting
                        ? sw
                          ? "Inaunganisha..."
                          : "Connecting..."
                        : sw
                          ? "Akaunti haijaunganishwa"
                          : "Account not connected"}
                  </CardTitle>
                  <CardDescription className="mt-1">
                    {isConnected
                      ? sw
                        ? "WhatsApp iko tayari kutuma ujumbe kwa wanachama."
                        : "WhatsApp is ready to send messages to members."
                      : sw
                        ? "Unganisha simu ya akaunti rasmi ili kuanza kutuma ujumbe."
                        : "Link the official account phone to start sending messages."}
                  </CardDescription>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-5 p-5">
            {status.isPending ? <LoadingPanel /> : null}
            {status.isError ? <ErrorPanel message={errorMessage(status.error)} onRetry={() => status.refetch()} /> : null}

            {s ? (
              <>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="grid gap-1">
                    <span className="text-xs text-muted-foreground">{sw ? "Namba" : "Number"}</span>
                    <span className="font-medium">{s.connectedPhone ?? "—"}</span>
                  </div>
                  <div className="grid gap-1">
                    <span className="text-xs text-muted-foreground">{sw ? "Kikao" : "Session"}</span>
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <ShieldCheck className={cn("size-3.5", s.hasCredentials ? "text-emerald-600" : "text-muted-foreground")} />
                      {s.hasCredentials ? (sw ? "Kimehifadhiwa" : "Saved") : sw ? "Hakipo" : "None"}
                    </span>
                  </div>
                  <div className="grid gap-1">
                    <span className="text-xs text-muted-foreground">{sw ? "Muunganisho wa mwisho" : "Last connected"}</span>
                    <span className="font-medium">{s.lastConnectedAt ? formatDateTime(s.lastConnectedAt) : "—"}</span>
                  </div>
                  <div className="grid gap-1">
                    <span className="text-xs text-muted-foreground">{sw ? "Mara ya mwisho kutenganishwa" : "Last disconnected"}</span>
                    <span className="font-medium">{s.lastDisconnectedAt ? formatDateTime(s.lastDisconnectedAt) : "—"}</span>
                  </div>
                </div>

                {notice ? (
                  <div className="rounded-xl border bg-muted/30 px-4 py-3 text-sm text-muted-foreground animate-in fade-in duration-300">
                    {notice}
                    {s.lastErrorCode ? (
                      <span className="mt-1 block text-xs">Code: {s.lastErrorCode} · {sw ? "Majaribio" : "Retries"}: {s.retryCount}</span>
                    ) : null}
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {canConnect ? (
                    <Button onClick={() => start.mutate()} disabled={busy}>
                      {start.isPending ? <LoaderCircle className="size-4 animate-spin" /> : <Power className="size-4" />}
                      {s.hasCredentials
                        ? sw ? "Rejesha muunganisho" : "Restore session"
                        : sw ? "Unganisha" : "Connect"}
                    </Button>
                  ) : null}
                  {isConnecting || isWaiting ? (
                    <Button variant="outline" disabled>
                      <LoaderCircle className="size-4 animate-spin" />
                      {sw ? "Inaandaa..." : "Preparing..."}
                    </Button>
                  ) : null}
                  {isConnected || s.status === "reconnecting" ? (
                    <Button variant="outline" onClick={() => reconnect.mutate()} disabled={busy}>
                      <RefreshCw className={cn("size-4", reconnect.isPending && "animate-spin")} />
                      {sw ? "Unganisha upya" : "Reconnect"}
                    </Button>
                  ) : null}

                  {s.status !== "disconnected" ? (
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
                              ? "Muunganisho utafungwa lakini kikao kilichohifadhiwa kitabaki."
                              : "This stops the live connection but keeps the saved session."}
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
                      <Button
                        variant="ghost"
                        className="text-muted-foreground hover:text-destructive"
                        disabled={busy || !s.hasCredentials}
                      >
                        {sw ? "Ondoa kikao" : "Log out"}
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>{sw ? "Ondoa kikao?" : "Log out of WhatsApp?"}</AlertDialogTitle>
                        <AlertDialogDescription>
                          {sw
                            ? "Kikao kitafutwa na utahitaji kuskani QR mpya ili kuunganisha tena. Historia ya ujumbe na rekodi za biashara zitabaki."
                            : "This removes the saved session. You will need to scan a new QR code to connect again. Message history and business records remain intact."}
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

                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" className="text-muted-foreground" disabled={busy}>
                        {sw ? "Badilisha namba" : "Switch account"}
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>{sw ? "Badilisha akaunti ya WhatsApp?" : "Switch WhatsApp account?"}</AlertDialogTitle>
                        <AlertDialogDescription>
                          {sw
                            ? "Kikao cha sasa kitaondolewa na QR mpya itaonyeshwa ili uunganishe namba nyingine. Historia na rekodi hazitafutwa."
                            : "The current session will be removed and a fresh QR will be shown so you can connect a different number. History and records are preserved."}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>{sw ? "Ghairi" : "Cancel"}</AlertDialogCancel>
                        <AlertDialogAction onClick={() => switchAccount.mutate()}>
                          {sw ? "Badilisha" : "Switch account"}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </>
            ) : null}
          </CardContent>
        </Card>

        <Card className="overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-500 [animation-delay:80ms]">
          <CardHeader className="border-b bg-muted/20">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl border bg-background text-muted-foreground">
                <QrCode className="size-5" />
              </div>
              <div>
                <CardTitle className="text-lg">{sw ? "Unganisha kifaa" : "Link device"}</CardTitle>
                <CardDescription>
                  {sw ? "Skani QR kwa simu ya akaunti rasmi." : "Scan the QR with the official account phone."}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex min-h-[320px] items-center justify-center p-6">
            {!s ? (
              <p className="text-sm text-muted-foreground">{sw ? "Inasubiri hali..." : "Waiting for status..."}</p>
            ) : isConnected ? (
              <div className="grid justify-items-center gap-4 text-center animate-in fade-in zoom-in-95 duration-500">
                <div className="relative flex size-20 items-center justify-center">
                  <span className="absolute inset-0 rounded-full bg-emerald-500/10 animate-ping [animation-duration:2.6s]" />
                  <span className="relative flex size-20 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300">
                    <CheckCircle2 className="size-10" />
                  </span>
                </div>
                <div className="grid gap-1">
                  <p className="font-semibold">{sw ? "Imeunganishwa kikamilifu" : "Successfully connected"}</p>
                  <p className="text-sm text-muted-foreground">
                    {s.connectedPhone ?? (sw ? "Akaunti iko tayari." : "The account is ready.")}
                  </p>
                </div>
                <p className="text-xs text-muted-foreground">
                  {sw ? "Hakuna hatua nyingine inayohitajika." : "No further action needed."}
                </p>
              </div>
            ) : shouldPollQr && readyQr ? (
              <div className="grid justify-items-center gap-4 animate-in fade-in zoom-in-95 duration-300">
                <div className="rounded-2xl border bg-white p-3 shadow-sm">
                  <img
                    src={readyQr.dataUrl}
                    alt={sw ? "Msimbo wa QR wa WhatsApp" : "WhatsApp QR code"}
                    className="size-56 max-w-full"
                  />
                </div>
                <div className="grid justify-items-center gap-2 text-center">
                  <p className="text-xs text-muted-foreground">
                    {sw ? "Inaisha" : "Expires"}: {formatDateTime(readyQr.expiresAt)}
                  </p>
                  <Button variant="outline" size="sm" onClick={() => void qr.refetch()}>
                    <RefreshCw className={cn("size-4", qr.isFetching && "animate-spin")} />
                    {sw ? "Onyesha QR mpya" : "Refresh QR"}
                  </Button>
                </div>
              </div>
            ) : shouldPollQr && qr.isError ? (
              <div className="grid justify-items-center gap-3 text-center animate-in fade-in duration-300">
                <div className="flex size-14 items-center justify-center rounded-2xl border bg-muted/30 text-muted-foreground">
                  <QrCode className="size-7" />
                </div>
                <div className="grid gap-1">
                  <p className="font-medium">{sw ? "QR haijapatikana" : "QR not available"}</p>
                  <p className="max-w-xs text-sm text-muted-foreground">
                    {sw ? "Jaribu kupata msimbo tena." : "Try fetching the code again."}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={busy || qr.isFetching}
                  onClick={() => void qr.refetch()}
                >
                  {qr.isFetching ? <LoaderCircle className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
                  {sw ? "Jaribu tena" : "Try again"}
                </Button>
              </div>
            ) : shouldPollQr ? (
              <div className="grid justify-items-center gap-3 text-center animate-in fade-in duration-300">
                <div className="flex size-16 items-center justify-center rounded-2xl border bg-muted/30">
                  <LoaderCircle className="size-7 animate-spin text-muted-foreground" />
                </div>
                <div className="grid gap-1">
                  <p className="font-medium">{sw ? "Inaandaa msimbo wa QR..." : "Preparing QR code..."}</p>
                  <p className="text-sm text-muted-foreground">
                    {sw ? "Hii inaweza kuchukua sekunde chache." : "This may take a few seconds."}
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid justify-items-center gap-4 text-center animate-in fade-in duration-300">
                <div className="flex size-16 items-center justify-center rounded-2xl border bg-muted/30 text-muted-foreground">
                  <Smartphone className="size-8" />
                </div>
                <div className="grid gap-1">
                  <p className="font-medium">
                    {s.hasCredentials
                      ? sw
                        ? "Tayari kuunganisha tena"
                        : "Ready to reconnect"
                      : sw
                        ? "Tayari kuunganisha"
                        : "Ready to connect"}
                  </p>
                  <p className="max-w-xs text-sm text-muted-foreground">
                    {s.hasCredentials
                      ? sw
                        ? "Kikao kipo. Bonyeza Unganisha ili kuendelea."
                        : "A saved session exists. Press Connect to restore it."
                      : sw
                        ? "Bonyeza Unganisha, kisha skani QR kwenye simu."
                        : "Press Connect, then scan the QR on your phone."}
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2 text-xs text-muted-foreground">
                  {[
                    sw ? "Fungua WhatsApp" : "Open WhatsApp",
                    sw ? "Vifaa vilivyounganishwa" : "Linked devices",
                    sw ? "Unganisha kifaa" : "Link a device",
                  ].map((step, i) => (
                    <span key={step} className="inline-flex items-center gap-1.5 rounded-full border bg-background px-3 py-1.5">
                      <span className="font-semibold text-foreground">{i + 1}</span> {step}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="animate-in fade-in slide-in-from-bottom-2 duration-500 [animation-delay:120ms]">
        <CardHeader className="pb-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base">{sw ? "Ufuatiliaji" : "Monitoring"}</CardTitle>
              <CardDescription>{sw ? "Muhtasari wa foleni na huduma." : "Queue and service overview."}</CardDescription>
            </div>
            {monitoring.data ? (
              <p className="text-xs text-muted-foreground">
                {sw ? "Imesasishwa" : "Updated"} {formatDateTime(monitoring.data.generatedAt)}
              </p>
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="grid gap-4">
          {monitoring.isPending ? <LoadingPanel /> : null}
          {monitoring.isError ? (
            <ErrorPanel message={errorMessage(monitoring.error)} onRetry={() => monitoring.refetch()} />
          ) : null}
          {monitoring.data ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <Stat
                  label={sw ? "Foleni" : "Queued"}
                  value={monitoring.data.queue.pending}
                  hint={sw ? "Zinasubiri kutumwa" : "Waiting to send"}
                />
                <Stat
                  label={sw ? "Zilizokubaliwa (24h)" : "Accepted (24h)"}
                  value={monitoring.data.queue.sentAcceptedByWhatsAppLast24Hours}
                  hint={sw ? "Zimepokelewa na WhatsApp" : "Accepted by WhatsApp"}
                />
                <Stat
                  label={sw ? "Imeshindwa" : "Failed"}
                  value={monitoring.data.queue.failed + monitoring.data.queue.dead}
                  hint={sw ? "Zinazohitaji umakini" : "Need attention"}
                />
                <Stat
                  label={sw ? "Mazungumzo hai" : "Active chats"}
                  value={monitoring.data.conversations.active}
                  hint={sw ? "Msaidizi wa huduma" : "Support assistant"}
                />
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-2 rounded-xl border bg-muted/20 px-4 py-3 text-xs text-muted-foreground">
                <span>
                  {sw ? "OTP (24h): " : "OTPs (24h): "}
                  <strong className="font-medium text-foreground">{monitoring.data.queue.otpAcceptedByWhatsAppLast24Hours}</strong>
                </span>
                <span>
                  {sw ? "Majibu ya bot (24h): " : "Bot replies (24h): "}
                  <strong className="font-medium text-foreground">
                    {monitoring.data.operationalEvents.inbound_reply_accepted?.last24Hours ?? 0}
                  </strong>
                </span>
                <span>
                  {sw ? "Hitilafu (siku 7): " : "Errors (7d): "}
                  <strong className="font-medium text-foreground">
                    {monitoring.data.operationalEvents.inbound_processing_failure?.last7Days ?? 0}
                  </strong>
                </span>
                <span>
                  {sw ? "Uunganisho upya (siku 7): " : "Reconnects (7d): "}
                  <strong className="font-medium text-foreground">
                    {monitoring.data.operationalEvents.connection_restart?.last7Days ?? 0}
                  </strong>
                </span>
                <span className="ml-auto inline-flex items-center gap-1">
                  <ArrowUpRight className="size-3" />
                  {sw ? "Kukubaliwa si uthibitisho wa kufikishwa." : "Acceptance is not delivery confirmation."}
                </span>
              </div>
            </>
          ) : null}
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <Card className="animate-in fade-in slide-in-from-bottom-2 duration-500 [animation-delay:160ms]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Send className="size-4" />
              {sw ? "Tuma ujumbe wa jaribio" : "Send a test message"}
            </CardTitle>
            <CardDescription>
              {sw ? "Ujumbe utawekwa kwenye foleni salama." : "The message will be placed in the safe delivery queue."}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="wa-phone">{sw ? "Namba ya simu" : "Phone number"}</Label>
              <Input
                id="wa-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0712 345 678"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="wa-kind">{sw ? "Aina" : "Type"}</Label>
              <Select value={kind} onValueChange={(v) => setKind(v as typeof kind)}>
                <SelectTrigger id="wa-kind" className="w-full">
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
            <div className="grid gap-2">
              <Label htmlFor="wa-body">{sw ? "Ujumbe" : "Message"}</Label>
              <Textarea
                id="wa-body"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                maxLength={2000}
                rows={4}
                placeholder={sw ? "Andika ujumbe hapa..." : "Write your message here..."}
              />
              <p className="text-right text-xs text-muted-foreground">{body.length}/2000</p>
            </div>
            <Button
              className="w-full sm:w-auto sm:justify-self-start"
              disabled={!phone.trim() || !body.trim() || send.isPending}
              onClick={() =>
                send.mutate({
                  phone: phone.trim(),
                  kind,
                  fields: { body: body.trim() },
                  idempotencyKey: `wa-admin:${crypto.randomUUID()}`,
                })
              }
            >
              {send.isPending ? <LoaderCircle className="size-4 animate-spin" /> : <Send className="size-4" />}
              {send.isPending ? (sw ? "Inatuma..." : "Sending...") : sw ? "Tuma ujumbe" : "Send message"}
            </Button>
            {!isConnected && s ? (
              <p className="text-xs text-muted-foreground">
                {sw
                  ? "WhatsApp haijaunganishwa; ujumbe utaendelea kusubiri kwenye foleni."
                  : "WhatsApp is not connected; the message will wait safely in the queue."}
              </p>
            ) : null}
          </CardContent>
        </Card>

        <Card className="animate-in fade-in slide-in-from-bottom-2 duration-500 [animation-delay:200ms]">
          <CardHeader>
            <CardTitle className="text-base">{sw ? "Ujumbe wa hivi karibuni" : "Recent messages"}</CardTitle>
            <CardDescription>
              {sw ? "Historia fupi ya foleni ya ujumbe." : "A quick look at the message queue."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {history.isPending ? <LoadingPanel /> : null}
            {history.isError ? (
              <ErrorPanel message={errorMessage(history.error)} onRetry={() => history.refetch()} />
            ) : null}
            {history.isSuccess && history.data.length === 0 ? (
              <EmptyPanel
                title={sw ? "Bado hakuna ujumbe" : "No messages yet"}
                description={sw ? "Ujumbe uliotumwa utaonekana hapa." : "Messages you send will appear here."}
              />
            ) : null}
            {history.isSuccess && history.data.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{sw ? "Mpokeaji" : "Recipient"}</TableHead>
                      <TableHead>{sw ? "Aina" : "Type"}</TableHead>
                      <TableHead>{sw ? "Hali" : "Status"}</TableHead>
                      <TableHead className="hidden sm:table-cell">{sw ? "Jaribio" : "Attempts"}</TableHead>
                      <TableHead className="hidden sm:table-cell">{sw ? "Muda" : "Time"}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {history.data.map((message) => (
                      <TableRow key={message.id} className="animate-in fade-in duration-300">
                        <TableCell className="font-medium">{message.phone}</TableCell>
                        <TableCell className="text-muted-foreground">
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
                            className={cn(
                              message.status === "sent" &&
                                "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                            )}
                          >
                            {labelStatus(locale, message.status)}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden text-muted-foreground sm:table-cell">{message.attempts}</TableCell>
                        <TableCell className="hidden text-muted-foreground sm:table-cell">
                          {formatDateTime(message.createdAt)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
