import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageCircle, Phone, QrCode, RefreshCw, Unplug } from "lucide-react";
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
      await refreshWhatsapp();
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
    mutationFn: logoutWhatsapp,
    onSuccess: async () => {
      setActionMessage(sw ? "WhatsApp imeondoa kikao kilichohifadhiwa." : "WhatsApp session logged out.");
      await refreshWhatsapp();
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

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow={sw ? "USIMAMIZI · WHATSAPP" : "OPERATIONS · WHATSAPP"}
        title={sw ? "Muunganisho wa WhatsApp" : "WhatsApp connection"}
        description={sw
          ? "Unganisha WhatsApp ya VICOBA kwa kukagua msimbo wa QR na simu ya msimamizi."
          : "Connect the VICOBA WhatsApp account by scanning the QR code with an administrator phone."}
        action={
          <Button variant="outline" size="sm" onClick={() => void refreshWhatsapp()}>
            <RefreshCw className="size-4" />
            {sw ? "Pakia upya" : "Refresh"}
          </Button>
        }
      />

      {status.isPending ? <LoadingPanel /> : null}
      {status.isError ? <ErrorPanel message={errorMessage(status.error)} onRetry={() => status.refetch()} /> : null}

      {actionError ? (
        <ErrorPanel message={errorMessage(actionError)} />
      ) : null}

      {actionMessage ? (
        <TransientFeedback title={sw ? "Taarifa" : "Status"} message={actionMessage} tone="success" />
      ) : null}

      {status.data ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <QrCode className="size-5" />
                {status.data.status === "connected"
                  ? (sw ? "WhatsApp imeunganishwa" : "WhatsApp connected")
                  : (sw ? "Unganisha kwa QR" : "Connect with QR")}
              </CardTitle>
              <CardDescription>
                {status.data.status === "connected"
                  ? (sw
                    ? "Kikao kimeunganishwa na kinahifadhiwa kwenye hifadhidata."
                    : "The session is connected and stored in PostgreSQL.")
                  : status.data.status === "disconnected"
                    ? (sw
                      ? "WhatsApp haijaunganishwa bado. Bonyeza Unganisha WhatsApp; QR itaonekana kisha uskanie kwa simu."
                      : "WhatsApp is not connected yet. Click Connect WhatsApp; then scan the QR code with your phone.")
                    : (sw
                    ? "Fungua WhatsApp, nenda Linked Devices, kisha skani msimbo hapa."
                    : "Open WhatsApp, go to Linked Devices, and scan the code here.")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {status.data.status === "connected" ? (
                <div className="flex min-h-72 flex-col items-center justify-center gap-3 rounded-lg border p-6 text-center">
                  <Phone className="size-10 text-muted-foreground" />
                  <p className="font-medium">{status.data.connectedPhone ?? (sw ? "Namba haijapatikana" : "Phone not available")}</p>
                  <p className="text-sm text-muted-foreground">
                    {sw ? "Muunganisho wa mwisho" : "Last connected"}:{" "}
                    {status.data.lastConnectedAt ? formatDateTime(status.data.lastConnectedAt) : "—"}
                  </p>
                </div>
              ) : status.data.status === "disconnected" ? (
                <EmptyPanel
                  title={status.data.hasCredentials
                    ? (sw ? "Kikao kinasubiri kuunganishwa" : "Saved session is waiting to connect")
                    : (sw ? "WhatsApp haijaunganishwa" : "WhatsApp is not linked")}
                  description={status.data.hasCredentials
                    ? (sw
                      ? "Bonyeza Unganisha WhatsApp; huduma itajaribu kutumia kikao kilichohifadhiwa."
                      : "Click Connect WhatsApp; the service will try to restore the saved session.")
                    : (sw
                      ? "Bonyeza Unganisha WhatsApp ili kupata QR mpya."
                      : "Click Connect WhatsApp to generate a QR code.")}
                />
              ) : qr.fetchStatus === "fetching" ? (
                <LoadingPanel />
              ) : qr.isError ? (
                <EmptyPanel
                  title={sw ? "Msimbo wa QR bado haupo" : "QR code is not available"}
                  description={sw
                    ? "Anzisha muunganisho; msimbo utatengenezwa na WhatsApp service."
                    : "Start the connection; WhatsApp service will generate a fresh code."}
                />
              ) : qr.data ? (
                <div className="grid justify-items-center gap-3">
                  <img
                    src={qr.data.dataUrl}
                    alt={sw ? "Msimbo wa QR wa WhatsApp" : "WhatsApp QR code"}
                    className="size-72 max-w-full rounded-lg border bg-white p-3"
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
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{sw ? "Hali" : "Status"}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-muted-foreground">{sw ? "Muunganisho" : "Connection"}</span>
                <Badge variant={statusTone[status.data.status]}>
                  {labelStatus(locale, status.data.status)}
                </Badge>
              </div>
              <div className="grid gap-1 text-sm">
                <span className="text-muted-foreground">{sw ? "Namba" : "Phone"}</span>
                <span>{status.data.connectedPhone ?? "—"}</span>
              </div>
              <div className="grid gap-1 text-sm">
                <span className="text-muted-foreground">{sw ? "Mara ya mwisho kutenganishwa" : "Last disconnected"}</span>
                <span>{status.data.lastDisconnectedAt ? formatDateTime(status.data.lastDisconnectedAt) : "—"}</span>
              </div>
              <div className="grid gap-2">
                {status.data.status !== "connected" ? (
                  <Button disabled={busy} onClick={() => start.mutate()}>
                    {start.isPending
                      ? (sw ? "Inaanzisha..." : "Starting...")
                      : (sw ? "Unganisha WhatsApp" : "Connect WhatsApp")}
                  </Button>
                ) : (
                  <Button variant="outline" disabled={busy} onClick={() => reconnect.mutate()}>
                    <RefreshCw className="size-4" />
                    {sw ? "Unganisha upya" : "Reconnect"}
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
                          ? "Kitendo hiki kitabatilisha kikao kilichohifadhiwa na kuhitaji QR mpya."
                          : "This permanently invalidates the saved session and requires a new QR scan."}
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
                      <TableCell>{message.kind}</TableCell>
                      <TableCell>
                        <Badge variant={message.status === "sent" ? "default" : "outline"}>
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
