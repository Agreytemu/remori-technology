import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/page-header";
import { EmptyPanel, ErrorPanel, LoadingPanel } from "@/components/common/state-panels";
import { listUsers } from "@/features/admin/api";
import { errorMessage, isApiConfigured } from "@/lib/api";
import { labelStatus, useLocale } from "@/lib/locale-context";

const PAGE_SIZE = 50;

export function MembersPage() {
  const { locale, t } = useLocale();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [identityStatus, setIdentityStatus] = useState("");
  const [offset, setOffset] = useState(0);
  const users = useQuery({
    queryKey: ["admin", "users", search, status, identityStatus, offset],
    queryFn: () => listUsers(search, {
      status: status || undefined,
      identityStatus: identityStatus || undefined,
      limit: PAGE_SIZE + 1,
      offset,
    }),
    enabled: isApiConfigured,
  });
  const shownUsers = users.data?.slice(0, PAGE_SIZE) ?? [];
  const hasNextPage = (users.data?.length ?? 0) > PAGE_SIZE;
  const pageNumber = Math.floor(offset / PAGE_SIZE) + 1;
  const updateSearch = (value: string) => {
    setSearch(value);
    setOffset(0);
  };
  const updateStatus = (value: string) => {
    setStatus(value);
    setOffset(0);
  };
  const updateIdentityStatus = (value: string) => {
    setIdentityStatus(value);
    setOffset(0);
  };

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="VICOBA"
        title={t.members}
        description={locale === "sw"
          ? "Tafuta mwanakikundi, kagua hali ya akaunti na fungua taarifa zake."
          : "Search members, filter account status and open a member's profile."}
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(16rem,1fr)_14rem_14rem]">
        <Input
          value={search}
          onChange={(event) => updateSearch(event.target.value)}
          placeholder={locale === "sw" ? "Tafuta jina au namba ya simu" : "Search name or phone"}
          aria-label={locale === "sw" ? "Tafuta mwanakikundi" : "Search members"}
        />
        <select
          className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"
          value={status}
          onChange={(event) => updateStatus(event.target.value)}
          aria-label={locale === "sw" ? "Chuja hali ya akaunti" : "Filter account status"}
        >
          <option value="">{locale === "sw" ? "Hali zote za akaunti" : "All account statuses"}</option>
          {["active", "pending_verification", "suspended", "deletion_pending"].map((item) => (
            <option key={item} value={item}>{labelStatus(locale, item)}</option>
          ))}
        </select>
        <select
          className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"
          value={identityStatus}
          onChange={(event) => updateIdentityStatus(event.target.value)}
          aria-label={locale === "sw" ? "Chuja uthibitisho wa utambulisho" : "Filter identity verification"}
        >
          <option value="">{locale === "sw" ? "Hali zote za utambulisho" : "All identity statuses"}</option>
          {["unverified", "pending_review", "verified", "rejected"].map((item) => (
            <option key={item} value={item}>{labelStatus(locale, item)}</option>
          ))}
        </select>
      </div>
      {users.isPending ? <LoadingPanel /> : null}
      {users.isError ? <ErrorPanel message={errorMessage(users.error)} onRetry={() => users.refetch()} /> : null}
      {users.isSuccess && shownUsers.length === 0 ? (
        <EmptyPanel
          title={locale === "sw" ? `Hakuna ${t.members.toLocaleLowerCase("sw-TZ")}` : "No members"}
          description={locale === "sw" ? "Badilisha utafutaji au vichujio ujaribu tena." : "Adjust the search or filters and try again."}
        />
      ) : null}
      {users.isSuccess && shownUsers.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>{locale === "sw" ? `Orodha ya ${t.members.toLocaleLowerCase("sw-TZ")}` : "Member directory"}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 lg:hidden">
              {shownUsers.map((user) => (
                <article key={user.id} className="rounded-xl border p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{user.fullName}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{user.maskedPhone}</p>
                    </div>
                    <Button asChild size="sm" variant="outline">
                      <Link to={`/members/${encodeURIComponent(user.id)}`}>
                        {locale === "sw" ? "Taarifa" : "Details"}
                      </Link>
                    </Button>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Badge variant="outline">{labelStatus(locale, user.status)}</Badge>
                    <Badge variant="outline">{labelStatus(locale, user.identityStatus)}</Badge>
                  </div>
                </article>
              ))}
            </div>
            <div className="hidden overflow-x-auto lg:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{locale === "sw" ? "Jina" : "Name"}</TableHead>
                    <TableHead>{locale === "sw" ? "Simu" : "Phone"}</TableHead>
                    <TableHead>{locale === "sw" ? "Akaunti" : "Account"}</TableHead>
                    <TableHead>{locale === "sw" ? "Utambulisho" : "Identity"}</TableHead>
                    <TableHead className="text-right">{locale === "sw" ? "Taarifa" : "Profile"}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shownUsers.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">{user.fullName}</TableCell>
                      <TableCell className="text-muted-foreground">{user.maskedPhone}</TableCell>
                      <TableCell><Badge variant="outline">{labelStatus(locale, user.status)}</Badge></TableCell>
                      <TableCell><Badge variant="outline">{labelStatus(locale, user.identityStatus)}</Badge></TableCell>
                      <TableCell className="text-right">
                        <Button asChild size="sm" variant="outline">
                          <Link to={`/members/${encodeURIComponent(user.id)}`}>
                            {locale === "sw" ? "Fungua" : "Open"}
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                {locale === "sw" ? `Ukurasa wa ${pageNumber}` : `Page ${pageNumber}`}
              </p>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={offset === 0 || users.isFetching}
                  onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
                >
                  {locale === "sw" ? "Nyuma" : "Previous"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!hasNextPage || users.isFetching}
                  onClick={() => setOffset(offset + PAGE_SIZE)}
                >
                  {locale === "sw" ? "Mbele" : "Next"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
