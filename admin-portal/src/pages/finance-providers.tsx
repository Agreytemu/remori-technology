import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { CheckCircle2, CircleAlert, CreditCard, ExternalLink, Radio } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/common/page-header";
import { ErrorPanel, LoadingPanel } from "@/components/common/state-panels";
import {
  getAdminFinanceProviders,
  getAdminProviderTransactions,
  getHealthDetails,
  saveAblinerConfig,
  setAblinerEnabled,
  testAblinerConnection,
} from "@/features/admin/api";
import { errorMessage, isApiConfigured } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { useLocale } from "@/lib/locale-context";

export function FinanceProvidersPage() {
  const { locale } = useLocale();
  const sw = locale === "sw";
  const queryClient = useQueryClient();
  const [apiKey, setApiKey] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [callbackUrl, setCallbackUrl] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const providers = useQuery({
    queryKey: ["admin", "finance", "providers"],
    queryFn: getAdminFinanceProviders,
    enabled: isApiConfigured,
  });
  const health = useQuery({
    queryKey: ["admin", "finance", "provider-health"],
    queryFn: getHealthDetails,
    enabled: isApiConfigured,
  });
  const transactions = useQuery({
    queryKey: ["admin", "finance", "provider-transactions"],
    queryFn: getAdminProviderTransactions,
    enabled: isApiConfigured,
  });
  const abliner = providers.data?.financialProviders.find((item) => item.id === "abliner");
  const saveConfig = useMutation({
    mutationFn: saveAblinerConfig,
    onSuccess: async () => {
      setApiKey("");
      setWebhookSecret("");
      setActionMessage(sw ? "Mipangilio imehifadhiwa; provider amezimwa hadi jaribio lifanikiwe." : "Configuration saved; provider remains disabled until its connection test succeeds.");
      await queryClient.invalidateQueries({ queryKey: ["admin", "finance", "providers"] });
    },
  });
  const testConnection = useMutation({
    mutationFn: testAblinerConnection,
    onSuccess: async (result) => {
      setActionMessage(`${sw ? "Muunganisho umefanikiwa" : "Connection succeeded"} · ${result.currency} ${result.balance.toLocaleString()}`);
      await queryClient.invalidateQueries({ queryKey: ["admin", "finance", "providers"] });
    },
  });
  const toggleProvider = useMutation({
    mutationFn: setAblinerEnabled,
    onSuccess: async (result) => {
      setActionMessage(result.enabled
        ? (sw ? "Abliner imewezeshwa." : "Abliner is enabled.")
        : (sw ? "Abliner imezimwa." : "Abliner is disabled."));
      await queryClient.invalidateQueries({ queryKey: ["admin", "finance", "providers"] });
    },
  });
  const actionError = saveConfig.error ?? testConnection.error ?? toggleProvider.error;

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow={sw ? "VICOBA · MIUNGANISHO" : "VICOBA · INTEGRATIONS"}
        title={sw ? "Watoa huduma za fedha" : "Financial providers"}
        description={sw
          ? "Thibitisha hali halisi ya watoa huduma wa malipo na mitandao inayotambuliwa na mfumo."
          : "Review the verified status of payment providers and mobile networks recognized by the platform."}
      />

      {providers.isPending || health.isPending ? <LoadingPanel /> : null}
      {providers.isError ? <ErrorPanel message={errorMessage(providers.error)} onRetry={() => providers.refetch()} /> : null}
      {health.isError ? <ErrorPanel message={errorMessage(health.error)} onRetry={() => health.refetch()} /> : null}
      {transactions.isError ? <ErrorPanel message={errorMessage(transactions.error)} onRetry={() => transactions.refetch()} /> : null}

      {providers.data ? (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><CreditCard className="size-5" />Abliner</CardTitle>
              <CardDescription>
                {sw
                  ? "TZS Mobile Money. Funguo huhifadhiwa kwa usimbaji fiche upande wa seva na hazionyeshwi tena baada ya kuhifadhi."
                  : "Tanzania TZS Mobile Money. Credentials are encrypted server-side and are never returned after saving."}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
                <div className="grid gap-1">
                  <p className="font-medium">{abliner?.name ?? "Abliner"}</p>
                  <p className="text-xs text-muted-foreground">
                    {abliner?.credentialsConfigured
                      ? `${sw ? "Webhook URL" : "Webhook URL"}: ${abliner.callbackUrl}`
                      : (sw ? "Haijawekwa" : "Not configured")}
                  </p>
                  {abliner?.lastTestedAt ? (
                    <p className="text-xs text-muted-foreground">
                      {sw ? "Jaribio la mwisho" : "Last connection test"}: {formatDateTime(abliner.lastTestedAt)}
                    </p>
                  ) : null}
                </div>
                <Badge variant={abliner?.enabled ? "default" : "outline"}>
                  {abliner?.enabled ? (sw ? "Imewezeshwa" : "Enabled") : abliner?.credentialsConfigured ? (sw ? "Imezimwa" : "Disabled") : (sw ? "Haijawekwa" : "Not configured")}
                </Badge>
              </div>

              <form
                className="grid gap-3 md:max-w-2xl"
                onSubmit={(event) => {
                  event.preventDefault();
                  setActionMessage("");
                  saveConfig.mutate({
                    ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
                    ...(webhookSecret.trim() ? { webhookSecret: webhookSecret.trim() } : {}),
                    callbackUrl: callbackUrl.trim() || abliner?.callbackUrl || "",
                  });
                }}
              >
                <label className="grid gap-1.5 text-sm">
                  <span>{sw ? "Abliner API key" : "Abliner API key"}</span>
                  <Input
                    type="password"
                    autoComplete="new-password"
                    value={apiKey}
                    onChange={(event) => setApiKey(event.target.value)}
                    placeholder={abliner?.credentialsConfigured ? (sw ? "Acha tupu ili kubakiza key iliyopo" : "Leave blank to keep the stored key") : "tsl_live_…"}
                  />
                </label>
                <label className="grid gap-1.5 text-sm">
                  <span>{sw ? "Webhook signing secret" : "Webhook signing secret"}</span>
                  <Input
                    type="password"
                    autoComplete="new-password"
                    value={webhookSecret}
                    onChange={(event) => setWebhookSecret(event.target.value)}
                    placeholder={abliner?.credentialsConfigured ? (sw ? "Acha tupu ili kubakiza secret iliyopo" : "Leave blank to keep the stored secret") : "whsec_…"}
                  />
                </label>
                <label className="grid gap-1.5 text-sm">
                  <span>HTTPS callback URL</span>
                  <Input
                    type="url"
                    required={!abliner?.callbackUrl}
                    value={callbackUrl || abliner?.callbackUrl || ""}
                    onChange={(event) => setCallbackUrl(event.target.value)}
                    placeholder="https://api.example.com/api/v1/webhooks/abliner"
                  />
                </label>
                <p className="text-xs text-muted-foreground">
                  {sw
                    ? "Weka callback URL hii pia kwenye Abliner Dashboard. Hakuna majaribio ya malipo halisi yatakayofanywa."
                    : "Register this HTTPS URL in the Abliner Dashboard. Connection testing only reads wallet balance; no payment is sent."}
                </p>
                {actionError ? <p className="text-sm text-destructive">{errorMessage(actionError)}</p> : null}
                {actionMessage ? <p role="status" className="text-sm text-primary">{actionMessage}</p> : null}
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" disabled={saveConfig.isPending}>
                    {saveConfig.isPending ? (sw ? "Inahifadhi..." : "Saving…") : (sw ? "Hifadhi mipangilio" : "Save configuration")}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!abliner?.credentialsConfigured || testConnection.isPending}
                    onClick={() => {
                      setActionMessage("");
                      testConnection.mutate();
                    }}
                  >
                    {testConnection.isPending ? (sw ? "Inajaribu..." : "Testing…") : (sw ? "Jaribu muunganisho" : "Test connection")}
                  </Button>
                  <Button
                    type="button"
                    variant={abliner?.enabled ? "destructive" : "secondary"}
                    disabled={
                      !abliner?.credentialsConfigured ||
                      (!abliner.enabled && !abliner.lastTestSucceeded) ||
                      toggleProvider.isPending
                    }
                    onClick={() => {
                      setActionMessage("");
                      toggleProvider.mutate(!abliner?.enabled);
                    }}
                  >
                    {abliner?.enabled ? (sw ? "Zima Abliner" : "Disable Abliner") : (sw ? "Wezesha Abliner" : "Enable Abliner")}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{sw ? "Miamala ya Abliner" : "Abliner transactions"}</CardTitle>
              <CardDescription>
                {sw ? "Miamala ya hivi karibuni; namba za simu na secrets hazionyeshwi." : "Recent provider activity. Phone numbers and credentials are not displayed."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {transactions.isPending ? <LoadingPanel /> : null}
              {transactions.data?.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] text-sm">
                    <thead>
                      <tr className="border-b text-left text-muted-foreground">
                        <th className="p-2">{sw ? "Kikundi" : "Group"}</th>
                        <th className="p-2">{sw ? "Mwanachama" : "Member"}</th>
                        <th className="p-2">{sw ? "Aina" : "Type"}</th>
                        <th className="p-2">{sw ? "Kiasi" : "Amount"}</th>
                        <th className="p-2">{sw ? "Hali" : "Status"}</th>
                        <th className="p-2">{sw ? "Tarehe" : "Created"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.data.map((transaction) => (
                        <tr className="border-b last:border-0" key={transaction.id}>
                          <td className="p-2">{transaction.groupName}</td>
                          <td className="p-2">{transaction.memberName}</td>
                          <td className="p-2">{transaction.kind.replaceAll("_", " ")}</td>
                          <td className="p-2">{transaction.currency} {transaction.amount.toLocaleString()}</td>
                          <td className="p-2"><Badge variant={transaction.status === "completed" ? "default" : "outline"}>{transaction.status}</Badge></td>
                          <td className="p-2">{formatDateTime(transaction.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : !transactions.isPending ? (
                <p className="text-sm text-muted-foreground">{sw ? "Hakuna miamala ya provider bado." : "No provider transactions yet."}</p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Radio className="size-5" />{sw ? "Katalogi ya mitandao ya simu" : "Mobile network catalog"}</CardTitle>
              <CardDescription>
                {sw
                  ? "Mitandao inayotambuliwa kwa usomaji wa voucher; vitendo vya uthibitishaji, malipo na salio vinaonyesha uwezo halisi uliopo."
                  : "Networks recognized for voucher scanning; validation, redemption and balance capabilities reflect the actual integration state."}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-2">
              {providers.data.carrierProviders.map((provider) => {
                const connected = provider.status === "connected";
                const capabilities = [
                  [sw ? "Usomaji wa barcode" : "Barcode scan", provider.capabilities.barcodeScan],
                  [sw ? "Uthibitishaji" : "Validation", provider.capabilities.voucherValidation],
                  [sw ? "Ukombozi wa voucher" : "Redemption", provider.capabilities.redemption],
                  [sw ? "Salio" : "Balance lookup", provider.capabilities.balanceLookup],
                ] as const;
                return (
                  <article key={provider.id} className="grid gap-3 rounded-lg border p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="grid gap-1">
                        <h2 className="font-medium">{provider.name}</h2>
                        <p className="text-xs text-muted-foreground">{provider.products.join(" · ")}</p>
                      </div>
                      <Badge variant={connected ? "default" : "outline"}>
                        {connected ? (sw ? "Imeunganishwa" : "Connected") : (sw ? "Katalogi tu" : "Catalog only")}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {capabilities.map(([label, enabled]) => (
                        <div key={label} className="flex items-center gap-2 text-xs text-muted-foreground">
                          {enabled
                            ? <CheckCircle2 className="size-3.5 text-primary" />
                            : <CircleAlert className="size-3.5" />}
                          <span>{label}: {enabled ? (sw ? "ndiyo" : "yes") : (sw ? "hapana" : "no")}</span>
                        </div>
                      ))}
                    </div>
                    {provider.officialWebsite ? (
                      <a
                        className="inline-flex w-fit items-center gap-1 text-xs text-primary underline-offset-4 hover:underline"
                        href={provider.officialWebsite}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {provider.officialWebsite}<ExternalLink className="size-3" />
                      </a>
                    ) : null}
                  </article>
                );
              })}
            </CardContent>
          </Card>

          {health.data ? (
            <Card>
              <CardHeader>
                <CardTitle>{sw ? "Huduma nyingine zilizounganishwa" : "Other configured services"}</CardTitle>
                <CardDescription>
                  {sw
                    ? "SMS na hifadhi ni huduma za jukwaa; si njia za kupokea au kutuma fedha."
                    : "SMS and evidence storage are platform services, not channels for collecting or disbursing money."}
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2">
                {[
                  [sw ? "Ujumbe wa SMS" : "SMS delivery", health.data.smsMode],
                  [sw ? "Hifadhi ya nyaraka" : "Evidence storage", health.data.evidenceStorage],
                  [sw ? "Hali ya database" : "Database status", health.data.database],
                ].map(([label, value]) => {
                  const configured = value === "production" || value === "connected" || value === "configured";
                  return (
                    <div key={label} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                      <span className="text-sm text-muted-foreground">{label}</span>
                      <Badge variant={configured ? "default" : "outline"}>{value}</Badge>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          ) : null}
          <p className="text-xs text-muted-foreground">
            {sw ? "Imekaguliwa: " : "Checked: "}{formatDateTime(providers.data.checkedAt)}
          </p>
        </>
      ) : null}
    </div>
  );
}
