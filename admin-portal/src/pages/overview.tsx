import { Link } from "react-router-dom";
import { ArrowUpRight, BadgeCheck, CircleHelp, CreditCard, Globe2, ShieldCheck, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/common/page-header";
import { useLocale, type Copy } from "@/lib/locale-context";

type ModuleCard = {
  titleKey: keyof Copy;
  to: string;
  icon: typeof BadgeCheck;
  state: "ready" | "partial" | "notConnected";
  detailSw: string;
  detailEn: string;
};

const modules: ModuleCard[] = [
  {
    titleKey: "review",
    to: "/reviews",
    icon: BadgeCheck,
    state: "notConnected",
    detailSw: "Uhakiki wa NIDA, selfie na vitambulisho unahitaji API ya admin kabla ya kuendeshwa.",
    detailEn: "NIDA, selfie and document review needs an admin API before it can run.",
  },
  {
    titleKey: "people",
    to: "/members",
    icon: Users,
    state: "notConnected",
    detailSw: "Orodha ya wanachama, akaunti na vifaa inahitaji endpoint za admin.",
    detailEn: "Member directory, accounts and devices need admin endpoints.",
  },
  {
    titleKey: "groups",
    to: "/groups",
    icon: ShieldCheck,
    state: "partial",
    detailSw: "Vikundi na wanachama vipo kwenye API; usimamizi wa admin bado unajengwa.",
    detailEn: "Groups and memberships exist in the API; admin management is still being built.",
  },
  {
    titleKey: "finance",
    to: "/finance",
    icon: CreditCard,
    state: "notConnected",
    detailSw: "Michango, hisa, mikopo na hesabu bado hazijaunganishwa kwenye portal.",
    detailEn: "Contributions, shares, loans and accounts are not connected to the portal yet.",
  },
  {
    titleKey: "support",
    to: "/support",
    icon: CircleHelp,
    state: "notConnected",
    detailSw: "Ripoti zinatumwa kutoka kwenye app, lakini queue ya usimamizi bado haipo.",
    detailEn: "Reports are submitted from the app, but there is no management queue yet.",
  },
  {
    titleKey: "website",
    to: "/website/projects",
    icon: Globe2,
    state: "ready",
    detailSw: "Miradi na nyaraka vinaweza kuhaririwa kupitia API ya admin iliyopo.",
    detailEn: "Projects and documents can be edited through the existing admin API.",
  },
];

export function OverviewPage() {
  const { t, locale } = useLocale();
  const isSw = locale === "sw";

  function stateLabel(state: ModuleCard["state"]): string {
    if (state === "ready") return isSw ? "Tayari" : "Ready";
    if (state === "partial") return isSw ? "Sehemu" : "Partial";
    return t.notConnected;
  }

  function stateVariant(state: ModuleCard["state"]): "default" | "secondary" | "outline" {
    if (state === "ready") return "default";
    if (state === "partial") return "secondary";
    return "outline";
  }

  return (
    <div className="grid gap-8">
      <PageHeader
        eyebrow={isSw ? "Dashibodi" : "Dashboard"}
        title={t.overview}
        description={
          isSw
            ? "Hali ya moduli na kazi zinazosubiriwa. Takwimu zinaonyeshwa tu zinapotoka kwenye API iliyoidhinishwa."
            : "Module readiness and pending work. Figures are only shown when confirmed by an authorized API."
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>{isSw ? "Karibu kwenye portal ya usimamizi" : "Welcome to the admin portal"}</CardTitle>
          <CardDescription>
            {isSw
              ? "Portal hii inakusanya usimamizi wa VICOBA Kidigitali na maudhui ya tovuti ya Remori mahali pamoja."
              : "This portal brings VICOBA Kidigitali operations and Remori website content together in one place."}
          </CardDescription>
          <CardAction>
            <Button variant="outline" asChild>
              <Link to="/website/projects">
                <Globe2 className="size-4" />
                {t.website}
              </Link>
            </Button>
          </CardAction>
        </CardHeader>
      </Card>

      <section className="grid gap-4">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg font-semibold tracking-tight">
            {isSw ? "Hali ya moduli" : "Module status"}
          </h2>
          <span className="text-sm text-muted-foreground">
            {modules.length} {isSw ? "moduli" : "modules"}
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {modules.map((module) => {
            const Icon = module.icon;
            return (
              <Card key={module.to}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Icon className="size-4 shrink-0 text-muted-foreground" />
                    <span className="truncate">{t[module.titleKey]}</span>
                  </CardTitle>
                  <CardAction>
                    <Badge variant={stateVariant(module.state)}>{stateLabel(module.state)}</Badge>
                  </CardAction>
                </CardHeader>
                <CardContent className="text-sm leading-relaxed text-muted-foreground">
                  {isSw ? module.detailSw : module.detailEn}
                </CardContent>
                <CardFooter>
                  <Button variant="link" asChild className="px-0">
                    <Link to={module.to}>
                      {isSw ? "Fungua" : "Open"}
                      <ArrowUpRight className="size-4" />
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
