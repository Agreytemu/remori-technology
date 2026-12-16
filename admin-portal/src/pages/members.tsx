import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/page-header";
import { EmptyPanel, ErrorPanel, LoadingPanel } from "@/components/common/state-panels";
import { listUsers } from "@/features/admin/api";
import { errorMessage, isApiConfigured } from "@/lib/api";
import { labelStatus, useLocale } from "@/lib/locale-context";

export function MembersPage() {
  const { locale, t } = useLocale();
  const [search, setSearch] = useState("");
  const users = useQuery({
    queryKey: ["admin", "users", search],
    queryFn: () => listUsers(search),
    enabled: isApiConfigured,
  });
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="VICOBA" title={t.members} description={locale === "sw" ? "Orodha ya wanakikundi yenye taarifa binafsi zilizofichwa." : "Member directory with privacy-safe values."} />
      <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={locale === "sw" ? "Tafuta jina au namba" : "Search name or phone"} />
      {users.isPending ? <LoadingPanel /> : null}
      {users.isError ? <ErrorPanel message={errorMessage(users.error)} onRetry={() => users.refetch()} /> : null}
      {users.isSuccess && users.data.length === 0 ? <EmptyPanel title={locale === "sw" ? `Hakuna ${t.members.toLocaleLowerCase("sw-TZ")}` : "No members"} /> : null}
      {users.isSuccess && users.data.length > 0 ? (
        <Card>
          <CardHeader><CardTitle>{locale === "sw" ? `Orodha ya ${t.members.toLocaleLowerCase("sw-TZ")}` : "Member directory"}</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader><TableRow><TableHead>{locale === "sw" ? "Jina" : "Name"}</TableHead><TableHead>{locale === "sw" ? "Simu" : "Phone"}</TableHead><TableHead>{locale === "sw" ? "Akaunti" : "Account"}</TableHead><TableHead>{locale === "sw" ? "Uthibitisho wa utambulisho" : "Identity"}</TableHead></TableRow></TableHeader>
              <TableBody>
                {users.data.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.fullName}</TableCell>
                    <TableCell className="text-muted-foreground">{user.maskedPhone}</TableCell>
                    <TableCell><Badge variant="outline">{labelStatus(locale, user.status)}</Badge></TableCell>
                    <TableCell><Badge variant="outline">{labelStatus(locale, user.identityStatus)}</Badge></TableCell>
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
