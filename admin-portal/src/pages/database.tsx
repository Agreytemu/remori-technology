import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/page-header";
import { EmptyPanel, ErrorPanel, LoadingPanel } from "@/components/common/state-panels";
import {
  listDataTableDefinitions,
  readDataTable,
  readDataTableRecord,
} from "@/features/admin/api";
import { errorMessage, isApiConfigured } from "@/lib/api";
import { useLocale } from "@/lib/locale-context";

const SENSITIVE_KEYS = new Set(["content", "password_hash", "password", "code_digest", "national_id_ciphertext", "api_key_encrypted", "webhook_secret_encrypted", "refresh_token_hash", "code"]);

function displayValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export function DatabasePage() {
  const { locale } = useLocale();
  const [table, setTable] = useState("");
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const tables = useQuery({ queryKey: ["admin", "data-tables"], queryFn: listDataTableDefinitions, enabled: isApiConfigured });
  const rows = useQuery({
    queryKey: ["admin", "data-table", table, search, offset],
    queryFn: () => readDataTable(table, { search: search || undefined, limit: 50, offset }),
    enabled: Boolean(table) && isApiConfigured,
  });
  const record = useQuery({
    queryKey: ["admin", "data-record", table, selectedId],
    queryFn: () => readDataTableRecord(table, selectedId!),
    enabled: Boolean(table && selectedId) && isApiConfigured,
  });

  const columns = rows.data?.data.length
    ? Object.keys(rows.data.data[0]).filter((key) => !SENSITIVE_KEYS.has(key)).slice(0, 10)
    : [];

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow={locale === "sw" ? "Mfumo" : "System"}
        title={locale === "sw" ? "Rekodi za hifadhidata" : "Database records"}
        description={locale === "sw"
          ? "Kuangalia rekodi halisi kutoka kwenye meza zilizoidhinishwa. Hakuna kuhariri bila kipengele maalum na kumbukumbu ya ukaguzi."
          : "Inspect real records from allowlisted tables. No arbitrary edits are permitted without a dedicated audited workflow."}
      />
      {tables.isPending ? <LoadingPanel /> : null}
      {tables.isError ? <ErrorPanel message={errorMessage(tables.error)} onRetry={() => tables.refetch()} /> : null}
      <Card>
        <CardHeader><CardTitle>{locale === "sw" ? "Chagua jedwali" : "Select table"}</CardTitle></CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
          <select
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
            value={table}
            onChange={(event) => { setTable(event.target.value); setOffset(0); setSearch(""); }}
          >
            <option value="">{locale === "sw" ? "— Chagua —" : "— Select —"}</option>
            {tables.data?.map((definition) => (
              <option key={definition.key} value={definition.key}>{definition.label} ({definition.table})</option>
            ))}
          </select>
          <Input
            placeholder={locale === "sw" ? "Tafuta..." : "Search..."}
            value={search}
            onChange={(event) => { setSearch(event.target.value); setOffset(0); }}
          />
          <Badge variant="outline">{rows.data?.meta.total ?? 0} {locale === "sw" ? "rekodi" : "records"}</Badge>
        </CardContent>
      </Card>

      {table ? (
        <Card>
          <CardHeader><CardTitle>{tables.data?.find((definition) => definition.key === table)?.label ?? table}</CardTitle></CardHeader>
          <CardContent className="grid gap-4">
            {rows.isPending ? <LoadingPanel /> : null}
            {rows.isError ? <ErrorPanel message={errorMessage(rows.error)} onRetry={() => rows.refetch()} /> : null}
            {rows.isSuccess && rows.data.data.length === 0 ? (
              <EmptyPanel title={locale === "sw" ? "Hakuna rekodi" : "No records"} />
            ) : null}
            {rows.isSuccess && rows.data.data.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader><TableRow>{columns.map((column) => <TableHead key={column}>{column}</TableHead>)}</TableRow></TableHeader>
                  <TableBody>
                    {rows.data.data.map((row, index) => {
                      const idValue = String(row.id ?? row.rowid ?? "");
                      return (
                        <TableRow
                          key={idValue || index}
                          className={idValue ? "cursor-pointer" : undefined}
                          onClick={() => idValue && setSelectedId(idValue)}
                        >
                          {columns.map((column) => <TableCell key={column} className="max-w-64 truncate">{displayValue(row[column])}</TableCell>)}
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            ) : null}
            <div className="flex items-center justify-between">
              <Button variant="outline" size="sm" disabled={offset === 0} onClick={() => setOffset((value) => Math.max(0, value - 50))}>
                {locale === "sw" ? "Nyuma" : "Previous"}
              </Button>
              <span className="text-sm text-muted-foreground">{offset + 1}–{Math.min(offset + 50, rows.data?.meta.total ?? 0)}</span>
              <Button
                variant="outline"
                size="sm"
                disabled={!rows.data || offset + 50 >= rows.data.meta.total}
                onClick={() => setOffset((value) => value + 50)}
              >
                {locale === "sw" ? "Mbele" : "Next"}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Dialog open={Boolean(selectedId)} onOpenChange={(open) => !open && setSelectedId(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader><DialogTitle>{locale === "sw" ? "Rekodi" : "Record"}</DialogTitle></DialogHeader>
          {record.isPending ? <LoadingPanel /> : null}
          {record.isError ? <ErrorPanel message={errorMessage(record.error)} /> : null}
          {record.data ? (
            <div className="grid max-h-[65vh] gap-2 overflow-y-auto text-sm">
              {Object.entries(record.data).map(([key, value]) => (
                <div key={key} className="grid grid-cols-[minmax(120px,1fr)_3fr] gap-3 border-b py-2">
                  <span className="font-medium text-muted-foreground">{key}</span>
                  <span className="break-all">{SENSITIVE_KEYS.has(key) ? "••••" : displayValue(value)}</span>
                </div>
              ))}
            </div>
          ) : null}
          <DialogFooter><Button variant="outline" onClick={() => setSelectedId(null)}>{locale === "sw" ? "Funga" : "Close"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
