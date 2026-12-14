import { Link, useLocation } from "react-router-dom";
import { FileText, FolderKanban } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/locale-context";

export function WebsiteTabs() {
  const { pathname } = useLocation();
  const { t } = useLocale();

  const tabs = [
    { to: "/website/projects", label: t.projects, icon: FolderKanban },
    { to: "/website/documents", label: t.documents, icon: FileText },
  ];

  return (
    <nav className="flex flex-wrap items-center gap-2 border-b pb-3" aria-label={t.website}>
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const active = pathname.startsWith(tab.to);
        return (
          <Button key={tab.to} variant={active ? "default" : "ghost"} size="sm" asChild>
            <Link to={tab.to} aria-current={active ? "page" : undefined}>
              <Icon className="size-4" />
              {tab.label}
            </Link>
          </Button>
        );
      })}
    </nav>
  );
}
