import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { CheckCircle2, CircleAlert, CreditCard, ExternalLink, Radio } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/common/page-header";
import { ErrorPanel, LoadingPanel } from "@/components/common/state-panels";
import { TransientFeedback } from "@/components/common/transient-feedback";
import { Switch } from "@/components/ui/switch";
import {
  getAdminFinanceProviders,
  getAdminProviderTransactions,
  getHealthDetails,
  setAblinerEnabled,
  testAblinerConnection,
} from "@/features/admin/api";
import { errorMessage, isApiConfigured } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { labelStatus, labelTransactionKind, useLocale } from "@/lib/locale-context";

export function FinanceProvidersPage() {
  const { locale } = useLocale();
  const sw = locale === "sw";
  const queryClient = useQueryClient();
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
  const missingEnvironmentVariables = abliner?.missingEnvironmentVariables ?? [];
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
  const actionError = testConnection.error ?? toggleProvider.error;
  const clearActionFeedback = () => {
    setActionMessage("");
    testConnection.reset();
    toggleProvider.reset();
  };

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
                  ? "Huduma ya pesa kwa simu ya TZS. Taarifa za siri husomwa kwenye seva pekee; hazitumwi wala kuonyeshwa hapa."
                  : "Tanzania TZS Mobile Money. Credentials are loaded only from the backend environment and are never sent to or shown in this portal."}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
                <div className="grid gap-1">
                  <p className="font-medium">{abliner?.name ?? "Abliner"}</p>
                  <p className="text-xs text-muted-foreground">
                    {abliner?.credentialsConfigured
                      ? `${sw ? "Anwani ya taarifa za malipo" : "Webhook URL"}: ${abliner.callbackUrl}`
                      : (sw ? "Haijawekwa" : "Not configured")}
                  </p>
                  {abliner?.lastTestedAt ? (
                    <p className="text-xs text-muted-foreground">
                      {sw ? "Jaribio la mwisho" : "Last connection test"}: {formatDateTime(abliner.lastTestedAt)}
                    </p>
                  ) : null}
                </div>
                <Badge variant={abliner?.credentialsConfigured && abliner.enabled ? "default" : "outline"}>
                  {!abliner?.credentialsConfigured
                    ? (sw ? "Haijawekwa" : "Not configured")
                    : abliner.enabled
                      ? (sw ? "Imewezeshwa" : "Enabled")
                      : (sw ? "Imezimwa" : "Disabled")}
                </Badge>
              </div>

              <div className="grid gap-3 rounded-lg border p-4 md:max-w-2xl">
                <p className="text-sm">
                  {abliner?.credentialsConfigured
                    ? (sw ? "Taarifa za muunganisho zimesomwa kutoka kwenye mipangilio ya seva." : "Provider credentials are loaded from the backend environment.")
                    : (sw ? "Weka vigezo vifuatavyo kwenye mipangilio ya seva, kisha anzisha upya huduma." : "Set the following variables in the backend environment, then restart the service.")}
                </p>
                {!abliner?.credentialsConfigured && missingEnvironmentVariables.length ? (
                  <ul className="list-inside list-disc text-sm text-muted-foreground">
                    {missingEnvironmentVariables.map((variable) => <li key={variable}>{variable}</li>)}
                  </ul>
                ) : null}
                <p className="text-xs text-muted-foreground">
                  {sw
                    ? "Weka anwani ya taarifa za malipo kwenye dashibodi ya Abliner. Jaribio la muunganisho si lazima; hukagua salio pekee na halitumi malipo."
                    : "Register the HTTPS callback URL in the Abliner Dashboard. Connection testing is optional, reads wallet balance only, and does not send a payment."}
                </p>
                <TransientFeedback
                  title={sw ? "Imeshindikana" : "Action failed"}
                  message={actionError ? errorMessage(actionError) : null}
                />
                <TransientFeedback
                  title={sw ? "Imefaulu" : "Success"}
                  message={actionMessage || null}
                  tone="success"
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!abliner?.credentialsConfigured || testConnection.isPending}
                    onClick={() => {
                      clearActionFeedback();
                      testConnection.mutate();
                    }}
                  >
                    {testConnection.isPending ? (sw ? "Inajaribu..." : "Testing…") : (sw ? "Jaribu muunganisho" : "Test connection")}
                  </Button>
                  <label className="flex min-h-9 items-center gap-3 rounded-md border px-3">
                    <span className="text-sm font-medium">
                      {sw ? "Abliner imewezeshwa" : "Abliner enabled"}
                    </span>
                    <Switch
                      className="data-checked:bg-destructive"
                      checked={Boolean(abliner?.enabled)}
                      disabled={
                        toggleProvider.isPending ||
                        (!abliner?.credentialsConfigured && !abliner?.enabled)
                      }
                      aria-label={sw ? "Washa au zima Abliner" : "Enable or disable Abliner"}
                      onCheckedChange={(enabled) => {
                        clearActionFeedback();
                        toggleProvider.mutate(enabled);
                      }}
                    />
                  </label>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{sw ? "Miamala ya Abliner" : "Abliner transactions"}</CardTitle>
              <CardDescription>
                {sw ? "Miamala ya hivi karibuni; namba za simu na taarifa za siri hazionyeshwi." : "Recent provider activity. Phone numbers and credentials are not displayed."}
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
                        <th className="p-2">{sw ? "Mwanakikundi" : "Member"}</th>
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
                          <td className="p-2">{labelTransactionKind(locale, transaction.kind)}</td>
                          <td className="p-2">{transaction.currency} {transaction.amount.toLocaleString()}</td>
                          <td className="p-2"><Badge variant={transaction.status === "completed" ? "default" : "outline"}>{labelStatus(locale, transaction.status)}</Badge></td>
                          <td className="p-2">{formatDateTime(transaction.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : !transactions.isPending ? (
                <p className="text-sm text-muted-foreground">{sw ? "Bado hakuna miamala ya mtoa huduma." : "No provider transactions yet."}</p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Radio className="size-5" />{sw ? "Katalogi ya mitandao ya simu" : "Mobile network catalog"}</CardTitle>
              <CardDescription>
                {sw
                  ? "Mitandao inayotambuliwa kwa kusoma vocha; uthibitishaji, malipo na ukaguzi wa salio vinaonyesha huduma zinazopatikana."
                  : "Networks recognized for voucher scanning; validation, redemption and balance capabilities reflect the actual integration state."}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-2">
              {providers.data.carrierProviders.map((provider) => {
                const connected = provider.status === "connected";
                const capabilities = [
                  [sw ? "Usomaji wa msimbo pau" : "Barcode scan", provider.capabilities.barcodeScan],
                  [sw ? "Uthibitishaji" : "Validation", provider.capabilities.voucherValidation],
                  [sw ? "Ulipaji wa vocha" : "Redemption", provider.capabilities.redemption],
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
                  [sw ? "Hali ya hifadhidata" : "Database status", health.data.database],
                ].map(([label, value]) => {
                  const configured = value === "production" || value === "connected" || value === "configured";
                  return (
                    <div key={label} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                      <span className="text-sm text-muted-foreground">{label}</span>
                      <Badge variant={configured ? "default" : "outline"}>{labelStatus(locale, String(value))}</Badge>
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
