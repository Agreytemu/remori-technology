import { AlertCircle, DatabaseZap, Inbox } from "lucide-react";
import type { ReactNode } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useLocale } from "@/lib/locale-context";

export function LoadingPanel() {
  const { t } = useLocale();
  return (
    <div className="space-y-2 rounded-lg border p-4" aria-busy="true" aria-live="polite">
      <span className="sr-only">{t.loading}</span>
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
    </div>
  );
}

export function ErrorPanel({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { t } = useLocale();
  return (
    <Alert variant="destructive">
      <AlertCircle className="size-4" />
      <AlertTitle>{t.error}</AlertTitle>
      <AlertDescription className="flex flex-wrap items-center gap-3">
        <span>{message}</span>
        {onRetry ? (
          <Button variant="outline" size="sm" onClick={onRetry}>
            {t.retry}
          </Button>
        ) : null}
      </AlertDescription>
    </Alert>
  );
}

export function EmptyPanel({ title, description }: { title?: string; description?: string }) {
  const { t } = useLocale();
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-12 text-center">
      <div className="flex size-10 items-center justify-center rounded-lg bg-muted">
        <Inbox className="size-5 text-muted-foreground" />
      </div>
      <p className="font-medium">{title ?? t.empty}</p>
      {description ? <p className="max-w-sm text-sm text-muted-foreground">{description}</p> : null}
    </div>
  );
}

export function NotConnectedPanel({ title, children }: { title: string; children?: ReactNode }) {
  const { t, locale } = useLocale();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <DatabaseZap className="size-4 text-muted-foreground" />
          {title}
        </CardTitle>
        <CardDescription>{t.notConnected}</CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        {children ?? (locale === "sw"
          ? "Sehemu hii inahitaji huduma ya usimamizi kabla ya kutumika. Hakuna takwimu za kubuni zinazoonyeshwa."
          : "This module needs an admin API before it can be used. No sample figures are shown.")}
      </CardContent>
    </Card>
  );
}
