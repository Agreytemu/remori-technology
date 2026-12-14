import { ListTodo } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { NotConnectedPanel } from "@/components/common/state-panels";
import { useLocale } from "@/lib/locale-context";

export function ModulePlaceholderPage({
  titleKey,
  capabilities,
}: {
  titleKey: "overview" | "review" | "people" | "groups" | "finance" | "community" | "support" | "platform" | "audit" | "settings";
  capabilities: string[];
}) {
  const { t, locale } = useLocale();

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow={t.adminPortal}
        title={t[titleKey]}
        description={
          locale === "sw"
            ? "Moduli hii imepangwa kwenye ADMIN_PORTAL_PRD.md. Haionyeshi data ya majaribio."
            : "This module is specified in ADMIN_PORTAL_PRD.md. No sample data is shown."
        }
      />
      <NotConnectedPanel title={t[titleKey]}>
        {capabilities.length ? (
          <ul className="grid gap-2">
            {capabilities.map((item) => (
              <li key={item} className="flex items-start gap-2 rounded-lg border bg-background p-3">
                <ListTodo className="mt-0.5 size-4 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </NotConnectedPanel>
    </div>
  );
}
