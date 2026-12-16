import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/page-header";
import { EmptyPanel, ErrorPanel, LoadingPanel } from "@/components/common/state-panels";
import { listGroups } from "@/features/admin/api";
import { errorMessage, isApiConfigured } from "@/lib/api";
import { labelStatus, useLocale } from "@/lib/locale-context";

export function GroupsPage() {
  const { locale, t } = useLocale();
  const groups = useQuery({
    queryKey: ["admin", "groups"],
    queryFn: listGroups,
    enabled: isApiConfigured,
  });
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="VICOBA" title={t.groups} description={locale === "sw" ? "Muhtasari wa vikundi na wanakikundi." : "Group and membership overview."} />
      {groups.isPending ? <LoadingPanel /> : null}
      {groups.isError ? <ErrorPanel message={errorMessage(groups.error)} onRetry={() => groups.refetch()} /> : null}
      {groups.isSuccess && groups.data.length === 0 ? <EmptyPanel title={locale === "sw" ? `Hakuna ${t.groups.toLocaleLowerCase("sw-TZ")}` : "No groups"} /> : null}
      {groups.isSuccess && groups.data.length > 0 ? (
        <Card>
          <CardHeader><CardTitle>{locale === "sw" ? `Orodha ya ${t.groups.toLocaleLowerCase("sw-TZ")}` : "Group directory"}</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader><TableRow><TableHead>{locale === "sw" ? "Jina" : "Name"}</TableHead><TableHead>{locale === "sw" ? "Hali" : "Status"}</TableHead><TableHead>{locale === "sw" ? "Sarafu" : "Currency"}</TableHead><TableHead>{locale === "sw" ? "Wanakikundi" : "Members"}</TableHead></TableRow></TableHeader>
              <TableBody>
                {groups.data.map((group) => (
                  <TableRow key={group.id}>
                    <TableCell className="font-medium">{group.name}</TableCell>
                    <TableCell><Badge variant="outline">{labelStatus(locale, group.status)}</Badge></TableCell>
                    <TableCell>{group.currency}</TableCell>
                    <TableCell>{group.memberCount}</TableCell>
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
