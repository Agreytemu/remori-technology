import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, FileCheck2, LockKeyhole, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/page-header";
import { EmptyPanel, ErrorPanel, LoadingPanel } from "@/components/common/state-panels";
import { listGroups } from "@/features/admin/api";
import { errorMessage, isApiConfigured } from "@/lib/api";
import { labelStatus, useLocale } from "@/lib/locale-context";

function formatDate(value: string | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString();
}

export function GroupsPage() {
  const { locale, t } = useLocale();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const groups = useQuery({
    queryKey: ["admin", "groups"],
    queryFn: listGroups,
    enabled: isApiConfigured,
  });

  const visibleGroups = useMemo(() => {
    const rows = groups.data ?? [];
    const needle = search.trim().toLocaleLowerCase();
    return rows.filter((group) => {
      const matchesSearch = !needle || group.name.toLocaleLowerCase().includes(needle);
      const matchesStatus = status === "all" || group.status === status;
      return matchesSearch && matchesStatus;
    });
  }, [groups.data, search, status]);

  const statusCounts = useMemo(() => {
    const rows = groups.data ?? [];
    return {
      all: rows.length,
      active: rows.filter((group) => group.status === "active").length,
      suspended: rows.filter((group) => group.status === "suspended").length,
    };
  }, [groups.data]);

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="VICOBA"
        title={t.groups}
        description={locale === "sw"
          ? "Tazama vikundi vyote, kisha fungua udhibiti wa msimbo, mialiko, wanakikundi na hali ya kikundi."
          : "Review all groups, then open controls for codes, invitations, members and group status."}
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Card
          className="cursor-pointer transition hover:border-primary/60 hover:shadow-sm"
          onClick={() => navigate("/group-applications")}
        >
          <CardHeader className="gap-1 pb-3">
            <FileCheck2 className="size-5 text-primary" />
            <CardTitle className="text-base">
              {locale === "sw" ? "Maombi ya vikundi" : "Group applications"}
            </CardTitle>
            <CardDescription className="text-sm">
              {locale === "sw" ? "Kagua nyaraka na uamue kuanzisha kikundi." : "Review documents and approve activation."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="ghost" size="sm" className="px-0">
              {locale === "sw" ? "Fungua maombi" : "Open applications"}
              <ArrowRight className="ml-2 size-4" />
            </Button>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer transition hover:border-primary/60 hover:shadow-sm"
          onClick={() => navigate("/groups/controls")}
        >
          <CardHeader className="gap-1 pb-3">
            <LockKeyhole className="size-5 text-primary" />
            <CardTitle className="text-base">
              {locale === "sw" ? "Udhibiti wa vikundi" : "Group controls"}
            </CardTitle>
            <CardDescription className="text-sm">
              {locale === "sw" ? "Misimbo, mialiko, uhakiki na kusimamisha." : "Codes, invitations, verification and suspension."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="ghost" size="sm" className="px-0">
              {locale === "sw" ? "Fungua udhibiti" : "Open controls"}
              <ArrowRight className="ml-2 size-4" />
            </Button>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer transition hover:border-primary/60 hover:shadow-sm"
          onClick={() => navigate("/database")}
        >
          <CardHeader className="gap-1 pb-3">
            <Users className="size-5 text-primary" />
            <CardTitle className="text-base">
              {locale === "sw" ? "Rekodi za mfumo" : "System records"}
            </CardTitle>
            <CardDescription className="text-sm">
              {locale === "sw" ? "Angalia meza halisi bila uhariri usio na kumbukumbu." : "Inspect real tables without unaudited edits."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="ghost" size="sm" className="px-0">
              {locale === "sw" ? "Fungua database" : "Open database"}
              <ArrowRight className="ml-2 size-4" />
            </Button>
          </CardContent>
        </Card>
      </div>

      {groups.isPending ? <LoadingPanel /> : null}
      {groups.isError ? <ErrorPanel message={errorMessage(groups.error)} onRetry={() => groups.refetch()} /> : null}

      <Card>
        <CardHeader className="gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>{locale === "sw" ? "Orodha ya vikundi" : "Group directory"}</CardTitle>
            <div className="flex flex-wrap gap-1">
              {(["all", "active", "suspended"] as const).map((value) => (
                <Badge
                  key={value}
                  variant={status === value ? "default" : "secondary"}
                  className="cursor-pointer"
                  onClick={() => setStatus(value)}
                >
                  {value === "all" ? (locale === "sw" ? "Vyote" : "All") : labelStatus(locale, value)}
                  {" "}
                  {statusCounts[value]}
                </Badge>
              ))}
            </div>
          </div>
          <Input
            className="max-w-sm"
            placeholder={locale === "sw" ? "Tafuta kikundi..." : "Search groups..."}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </CardHeader>
        <CardContent>
          {groups.isSuccess && visibleGroups.length === 0 ? (
            <EmptyPanel
              title={locale === "sw" ? "Hakuna vikundi vinavyolingana" : "No matching groups"}
              description={locale === "sw"
                ? "Badilisha utafutaji au hali, au idhinisha ombi jipya."
                : "Change the search or status, or approve a new application."}
            />
          ) : null}
          {groups.isSuccess && visibleGroups.length > 0 ? (
            <div className="overflow-x-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{locale === "sw" ? "Jina" : "Name"}</TableHead>
                    <TableHead>{locale === "sw" ? "Hali" : "Status"}</TableHead>
                    <TableHead>{locale === "sw" ? "Sarafu" : "Currency"}</TableHead>
                    <TableHead>{locale === "sw" ? "Wanakikundi" : "Members"}</TableHead>
                    <TableHead>{locale === "sw" ? "Kuundwa" : "Created"}</TableHead>
                    <TableHead className="text-right">{locale === "sw" ? "Hatua" : "Action"}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibleGroups.map((group) => (
                    <TableRow
                      key={group.id}
                      className="cursor-pointer"
                      onClick={() => navigate(`/groups/controls?groupId=${group.id}`)}
                    >
                      <TableCell className="font-medium">{group.name}</TableCell>
                      <TableCell><Badge variant="outline">{labelStatus(locale, group.status)}</Badge></TableCell>
                      <TableCell>{group.currency}</TableCell>
                      <TableCell>{group.memberCount}</TableCell>
                      <TableCell>{formatDate(group.createdAt)}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm">
                          {locale === "sw" ? "Simamia" : "Manage"}
                          <ArrowRight className="ml-1 size-3.5" />
                        </Button>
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
  );
}
