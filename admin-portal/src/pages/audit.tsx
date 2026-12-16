import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/page-header";
import { EmptyPanel, ErrorPanel, LoadingPanel } from "@/components/common/state-panels";
import { listAuditEvents } from "@/features/admin/api";
import { errorMessage, isApiConfigured } from "@/lib/api";
import { useLocale } from "@/lib/locale-context";

export function AuditPage() {
  const { locale } = useLocale();
  const events = useQuery({
    queryKey: ["admin", "audit"],
    queryFn: listAuditEvents,
    enabled: isApiConfigured,
  });
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Usalama" title={locale === "sw" ? "Kumbukumbu" : "Audit log"} description={locale === "sw" ? "Vitendo vyote vya msimamizi vinaonyesha aliyefanya na muda." : "Admin actions show the actor and timestamp."} />
      {events.isPending ? <LoadingPanel /> : null}
      {events.isError ? <ErrorPanel message={errorMessage(events.error)} onRetry={() => events.refetch()} /> : null}
      {events.isSuccess && events.data.length === 0 ? <EmptyPanel title={locale === "sw" ? "Hakuna vitendo" : "No audit events"} /> : null}
      {events.isSuccess && events.data.length > 0 ? (
        <Card>
          <CardHeader><CardTitle>{locale === "sw" ? "Vitendo vya hivi karibuni" : "Recent activity"}</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader><TableRow><TableHead>{locale === "sw" ? "Mtu" : "Actor"}</TableHead><TableHead>{locale === "sw" ? "Kitendo" : "Action"}</TableHead><TableHead>{locale === "sw" ? "Sehemu" : "Resource"}</TableHead><TableHead>{locale === "sw" ? "Muda" : "Time"}</TableHead></TableRow></TableHeader>
              <TableBody>
                {events.data.map((event) => (
                  <TableRow key={event.id}>
                    <TableCell className="font-medium">{event.actor}</TableCell>
                    <TableCell><Badge variant="outline">{event.action}</Badge></TableCell>
                    <TableCell className="text-muted-foreground">{event.resourceType}</TableCell>
                    <TableCell className="text-muted-foreground">{new Date(event.createdAt).toLocaleString()}</TableCell>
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
