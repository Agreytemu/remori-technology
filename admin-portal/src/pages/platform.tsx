import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/page-header";
import { EmptyPanel, ErrorPanel, LoadingPanel } from "@/components/common/state-panels";
import { getHealthDetails, listProviders } from "@/features/admin/api";
import { errorMessage } from "@/lib/api";
import { labelStatus, useLocale } from "@/lib/locale-context";

export function PlatformPage() {
  const { locale } = useLocale();
  const providers = useQuery({
    queryKey: ["admin", "providers"],
    queryFn: listProviders,
  });
  const health = useQuery({
    queryKey: ["admin", "health"],
    queryFn: getHealthDetails,
  });

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow={locale === "sw" ? "Jukwaa" : "Platform"}
        title={locale === "sw" ? "Huduma za jukwaa" : "Platform services"}
        description={locale === "sw" ? "Hali ya huduma na orodha ya watoa huduma." : "Service health and provider catalog."}
      />

      {health.isPending ? <LoadingPanel /> : null}
      {health.isError ? <ErrorPanel message={errorMessage(health.error)} onRetry={() => health.refetch()} /> : null}
      {health.isSuccess ? (
        <Card>
          <CardHeader>
            <CardTitle>{locale === "sw" ? "Hali ya mfumo" : "System status"}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-2">
            {[
              [locale === "sw" ? "Hifadhidata" : "Database", health.data.database],
              [locale === "sw" ? "Ujumbe wa SMS" : "SMS", health.data.smsMode],
              [locale === "sw" ? "Hifadhi ya nyaraka" : "Evidence storage", health.data.evidenceStorage],
              [locale === "sw" ? "Muunganisho wa mitandao" : "Carrier", health.data.carrierIntegration],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between rounded-lg border p-3">
                <span className="text-sm text-muted-foreground">{label}</span>
                <Badge variant={value === "connected" || value === "configured" ? "default" : "outline"}>{labelStatus(locale, String(value))}</Badge>
              </div>
            ))}
            <div className="md:col-span-2 text-xs text-muted-foreground">
              {locale === "sw" ? "Imeangaliwa" : "Checked"}: {new Date(health.data.checkedAt).toLocaleString()}
            </div>
          </CardContent>
        </Card>
      ) : null}

      {providers.isPending ? <LoadingPanel /> : null}
      {providers.isError ? <ErrorPanel message={errorMessage(providers.error)} onRetry={() => providers.refetch()} /> : null}
      {providers.isSuccess && providers.data.providers.length === 0 ? (
        <EmptyPanel title={locale === "sw" ? "Hakuna watoa huduma" : "No providers"} />
      ) : null}
      {providers.isSuccess && providers.data.providers.length > 0 ? (
        <Card>
          <CardHeader><CardTitle>{locale === "sw" ? "Watoa huduma" : "Provider catalog"}</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{locale === "sw" ? "Jina" : "Name"}</TableHead>
                  <TableHead>{locale === "sw" ? "Tovuti" : "Website"}</TableHead>
                  <TableHead>{locale === "sw" ? "Vocha" : "Voucher"}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {providers.data.providers.map((provider) => (
                  <TableRow key={provider.id}>
                    <TableCell className="font-medium">{provider.name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {provider.officialWebsite ? (
                        <a className="underline underline-offset-4" href={provider.officialWebsite} target="_blank" rel="noreferrer">
                          {provider.officialWebsite}
                        </a>
                      ) : "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={provider.capabilities.redemption ? "default" : "outline"}>
                        {provider.capabilities.redemption
                          ? locale === "sw" ? "Inapatikana" : "Available"
                          : locale === "sw" ? "Muunganisho wa mtandao haupatikani" : "Carrier integration unavailable"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
