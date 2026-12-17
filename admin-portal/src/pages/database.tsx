import { useMemo, useState } from "react";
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

const SENSITIVE_KEYS = new Set([
  "content",
  "password_hash",
  "password",
  "code_digest",
  "national_id_ciphertext",
  "api_key_encrypted",
  "webhook_secret_encrypted",
  "refresh_token_hash",
  "code",
]);

function displayValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Ndiyo" : "Hapana";
  if (typeof value === "object") {
    try {
      return JSON.stringify(value);
    } catch {
      return "[object]";
    }
  }
  return String(value);
}

function asRows(value: unknown): Array<Record<string, unknown>> {
  if (!Array.isArray(value)) return [];
  return value.filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === "object");
}

export function DatabasePage() {
  const { locale } = useLocale();
  const [table, setTable] = useState("");
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const tables = useQuery({
    queryKey: ["admin", "data-tables"],
    queryFn: listDataTableDefinitions,
    enabled: isApiConfigured,
  });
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

  const tableRows = useMemo(() => asRows(rows.data?.data), [rows.data]);
  const total = typeof rows.data?.meta?.total === "number" ? rows.data.meta.total : tableRows.length;
  const columns = useMemo(() => {
    const first = tableRows[0];
    if (!first) return [];
    return Object.keys(first)
      .filter((key) => !SENSITIVE_KEYS.has(key))
      .slice(0, 8);
  }, [tableRows]);

  const selectedTable = tables.data?.find((definition) => definition.key === table);

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow={locale === "sw" ? "Mfumo" : "System"}
        title={locale === "sw" ? "Rekodi za hifadhidata" : "Database records"}
        description={locale === "sw"
          ? "Tazama rekodi halisi kutoka kwenye meza zilizoidhinishwa. Sehemu nyeti zimefichwa na hakuna uhariri wa moja kwa moja."
          : "Inspect real records from allowlisted tables. Sensitive fields are hidden and no direct edits are allowed."}
      />

      {tables.isPending ? <LoadingPanel /> : null}
      {tables.isError ? <ErrorPanel message={errorMessage(tables.error)} onRetry={() => tables.refetch()} /> : null}

      <Card>
        <CardHeader>
          <CardTitle>{locale === "sw" ? "Chagua jedwali" : "Select table"}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] md:items-end">
          <label className="grid gap-1.5 text-sm">
            <span className="text-muted-foreground">{locale === "sw" ? "Jedwali" : "Table"}</span>
            <select
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              value={table}
              onChange={(event) => {
                setTable(event.target.value);
                setOffset(0);
                setSearch("");
                setSelectedId(null);
              }}
            >
              <option value="">{locale === "sw" ? "Chagua jedwali..." : "Select a table..."}</option>
              {(tables.data ?? []).map((definition) => (
                <option key={definition.key} value={definition.key}>
                  {definition.label}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-1.5 text-sm">
            <span className="text-muted-foreground">{locale === "sw" ? "Tafuta" : "Search"}</span>
            <Input
              placeholder={locale === "sw" ? "Andika neno la kutafuta..." : "Type to search..."}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setOffset(0);
              }}
              disabled={!table}
            />
          </label>

          <div className="flex items-center gap-2 md:pb-1">
            <Badge variant="outline" className="h-10 px-3">
              {total.toLocaleString()} {locale === "sw" ? "rekodi" : "records"}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {!table ? (
        <EmptyPanel
          title={locale === "sw" ? "Chagua jedwali kwanza" : "Select a table first"}
          description={locale === "sw"
            ? "Baada ya kuchagua jedwali, rekodi zitaonekana hapa."
            : "Records will appear here after you select a table."}
        />
      ) : (
        <Card>
          <CardHeader className="gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>{selectedTable?.label ?? table}</CardTitle>
              {selectedTable ? <Badge variant="secondary">{selectedTable.table}</Badge> : null}
            </div>
            <p className="text-sm text-muted-foreground">
              {locale === "sw"
                ? "Bofya mstari kuona rekodi kamili. Sehemu nyeti zinafichwa."
                : "Click a row to view the full record. Sensitive fields are masked."}
            </p>
          </CardHeader>
          <CardContent className="grid gap-4">
            {rows.isPending ? <LoadingPanel /> : null}
            {rows.isError ? <ErrorPanel message={errorMessage(rows.error)} onRetry={() => rows.refetch()} /> : null}
            {rows.isSuccess && tableRows.length === 0 ? (
              <EmptyPanel title={locale === "sw" ? "Hakuna rekodi" : "No records"} />
            ) : null}
            {rows.isSuccess && tableRows.length > 0 ? (
              <div className="overflow-x-auto rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {columns.map((column) => (
                        <TableHead key={column} className="whitespace-nowrap">{column}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tableRows.map((row, index) => {
                      const idValue = typeof row.id === "string" ? row.id : "";
                      return (
                        <TableRow
                          key={idValue || `${index}`}
                          className={idValue ? "cursor-pointer" : undefined}
                          onClick={() => {
                            if (idValue) setSelectedId(idValue);
                          }}
                        >
                          {columns.map((column) => (
                            <TableCell key={column} className="max-w-[260px] truncate whitespace-nowrap">
                              {displayValue(row[column])}
                            </TableCell>
                          ))}
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button
                variant="outline"
                size="sm"
                disabled={offset === 0 || rows.isFetching}
                onClick={() => setOffset((value) => Math.max(0, value - 50))}
              >
                {locale === "sw" ? "Nyuma" : "Previous"}
              </Button>
              <span className="text-sm text-muted-foreground">
                {total === 0 ? 0 : offset + 1}–{Math.min(offset + tableRows.length, total)} / {total}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={rows.isFetching || offset + 50 >= total}
                onClick={() => setOffset((value) => value + 50)}
              >
                {locale === "sw" ? "Mbele" : "Next"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Dialog open={Boolean(selectedId)} onOpenChange={(open) => !open && setSelectedId(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{locale === "sw" ? "Rekodi" : "Record"}</DialogTitle>
          </DialogHeader>
          {record.isPending ? <LoadingPanel /> : null}
          {record.isError ? <ErrorPanel message={errorMessage(record.error)} /> : null}
          {record.data && typeof record.data === "object" ? (
            <div className="grid max-h-[65vh] gap-2 overflow-y-auto pr-1 text-sm">
              {Object.entries(record.data as Record<string, unknown>).map(([key, value]) => (
                <div key={key} className="grid grid-cols-[minmax(120px,220px)_minmax(0,1fr)] gap-3 border-b py-2 last:border-b-0">
                  <span className="font-medium text-muted-foreground">{key}</span>
                  <span className="break-words whitespace-pre-wrap">
                    {SENSITIVE_KEYS.has(key) ? "••••••" : displayValue(value)}
                  </span>
                </div>
              ))}
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedId(null)}>
              {locale === "sw" ? "Funga" : "Close"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
