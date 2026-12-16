import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/common/page-header";
import { ErrorPanel, LoadingPanel } from "@/components/common/state-panels";
import { getHealthDetails } from "@/features/admin/api";
import { errorMessage } from "@/lib/api";
import { labelRole, labelStatus, useLocale } from "@/lib/locale-context";
import { useAuth } from "@/features/auth/use-auth";
import { useNavigate } from "react-router-dom";

export function SettingsPage() {
  const { locale } = useLocale();
  const { session, signOut } = useAuth();
  const navigate = useNavigate();
  const health = useQuery({
    queryKey: ["admin", "health"],
    queryFn: getHealthDetails,
  });

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow={locale === "sw" ? "Mfumo" : "System"}
        title={locale === "sw" ? "Mipangilio" : "Settings"}
        description={locale === "sw" ? "Akaunti ya mtumishi na hali ya mfumo." : "Staff account and system status."}
      />
      <Card>
        <CardHeader><CardTitle>{locale === "sw" ? "Akaunti ya mtumishi" : "Staff account"}</CardTitle></CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-4">
          <div className="grid gap-1">
            <span className="font-medium">{session?.user.fullName ?? (locale === "sw" ? "Mtumishi" : "Staff")}</span>
            <span className="text-sm text-muted-foreground">{session?.user.phone}</span>
            <div className="flex flex-wrap gap-2">
              {session?.user.roles.map((role) => <Badge key={role} variant="outline">{labelRole(locale, role)}</Badge>)}
            </div>
          </div>
          <Button variant="destructive" onClick={() => void signOut().then(() => navigate("/login", { replace: true }))}>
            {locale === "sw" ? "Toka" : "Sign out"}
          </Button>
        </CardContent>
      </Card>

      {health.isPending ? <LoadingPanel /> : null}
      {health.isError ? <ErrorPanel message={errorMessage(health.error)} onRetry={() => health.refetch()} /> : null}
      {health.isSuccess ? (
        <Card>
          <CardHeader><CardTitle>{locale === "sw" ? "Hali ya mfumo" : "Environment"}</CardTitle></CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-2">
            {[
              [locale === "sw" ? "Hifadhidata" : "Database", health.data.database],
              [locale === "sw" ? "Hali ya kutuma SMS" : "SMS mode", health.data.smsMode],
              [locale === "sw" ? "Hifadhi ya nyaraka" : "Evidence storage", health.data.evidenceStorage],
              [locale === "sw" ? "Mabadiliko ya mfumo" : "Migrations", health.data.migrationsApplied ? "ready" : "pending"],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between rounded-lg border p-3">
                <span className="text-sm text-muted-foreground">{label}</span>
                <Badge variant="outline">{labelStatus(locale, String(value))}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
