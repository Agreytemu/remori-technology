import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/page-header";
import { EmptyPanel, ErrorPanel, LoadingPanel } from "@/components/common/state-panels";
import { listSupportReports, updateSupportReport, type SupportReport } from "@/features/admin/api";
import { errorMessage, isApiConfigured } from "@/lib/api";
import { useLocale } from "@/lib/locale-context";

export function SupportPage() {
  const { locale } = useLocale();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("all");
  const reports = useQuery({
    queryKey: ["admin", "support", status],
    queryFn: () => listSupportReports(status === "all" ? undefined : status),
    enabled: isApiConfigured,
  });
  const update = useMutation({
    mutationFn: ({ id, nextStatus }: { id: string; nextStatus: SupportReport["status"] }) =>
      updateSupportReport(id, { status: nextStatus }),
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: ["admin", "support"] }),
  });

  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Msaada" title={locale === "sw" ? "Ripoti za hitilafu" : "Support reports"} description={locale === "sw" ? "Imetoka kwenye app, ikijumuisha app/device metadata." : "Submitted from the app with app and device metadata."} />
      <Select value={status} onValueChange={setStatus}>
        <SelectTrigger className="w-full max-w-xs"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All</SelectItem>
          <SelectItem value="open">Open</SelectItem>
          <SelectItem value="in_progress">In progress</SelectItem>
          <SelectItem value="resolved">Resolved</SelectItem>
          <SelectItem value="closed">Closed</SelectItem>
        </SelectContent>
      </Select>
      {reports.isPending ? <LoadingPanel /> : null}
      {reports.isError ? <ErrorPanel message={errorMessage(reports.error)} onRetry={() => reports.refetch()} /> : null}
      {reports.isSuccess && reports.data.length === 0 ? <EmptyPanel title={locale === "sw" ? "Hakuna ripoti" : "No reports"} /> : null}
      {reports.isSuccess && reports.data.length > 0 ? (
        <Card>
          <CardHeader><CardTitle>{locale === "sw" ? "Foleni ya msaada" : "Support queue"}</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader><TableRow><TableHead>{locale === "sw" ? "Aina" : "Category"}</TableHead><TableHead>{locale === "sw" ? "Maelezo" : "Description"}</TableHead><TableHead>App</TableHead><TableHead>{locale === "sw" ? "Hali" : "Status"}</TableHead><TableHead></TableHead></TableRow></TableHeader>
              <TableBody>
                {reports.data.map((report) => (
                  <TableRow key={report.id}>
                    <TableCell><Badge variant="outline">{report.category}</Badge></TableCell>
                    <TableCell className="max-w-md">{report.description}</TableCell>
                    <TableCell className="text-muted-foreground">{report.appVersion} · {report.platform}</TableCell>
                    <TableCell><Badge variant="outline">{report.status}</Badge></TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={update.isPending}
                        onClick={() => update.mutate({
                          id: report.id,
                          nextStatus: report.status === "open" ? "in_progress" : report.status === "in_progress" ? "resolved" : "closed",
                        })}
                      >
                        {report.status === "open" ? "Start" : report.status === "in_progress" ? "Resolve" : "Close"}
                      </Button>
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
