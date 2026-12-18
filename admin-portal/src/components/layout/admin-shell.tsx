import { Fragment, useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Activity,
  BadgeCheck,
  ChevronsUpDown,
  CircleHelp,
  Database,
  FileCheck2,
  FileText,
  FolderKanban,
  Globe2,
  CreditCard,
  LogOut,
  Moon,
  MessageCircle,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  Users,
  Wallet,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { useAuth } from "@/features/auth/use-auth";
import { useLocale, type Copy, type Locale } from "@/lib/locale-context";

type NavItem = {
  label: string;
  to: string;
  icon: typeof BadgeCheck;
};

type NavSection = {
  group?: string;
  items: NavItem[];
};

const navigation: NavSection[] = [
  {
    group: "vicoba",
    items: [
      { label: "overview", to: "/overview", icon: Activity },
      { label: "groupApplications", to: "/group-applications", icon: FileCheck2 },
      { label: "review", to: "/reviews", icon: BadgeCheck },
      { label: "people", to: "/members", icon: Users },
      { label: "groups", to: "/groups", icon: ShieldCheck },
      { label: "controls", to: "/groups/controls", icon: ShieldCheck },
      { label: "katiba", to: "/katiba", icon: FileText },
      { label: "finance", to: "/finance", icon: Wallet },
      { label: "financeProviders", to: "/finance/providers", icon: CreditCard },
    ],
  },
  {
    group: "operations",
    items: [
      { label: "support", to: "/support", icon: CircleHelp },
      { label: "platform", to: "/platform", icon: Settings },
      { label: "whatsapp", to: "/whatsapp", icon: MessageCircle },
    ],
  },
  {
    group: "website",
    items: [
      { label: "projects", to: "/website/projects", icon: FolderKanban },
      { label: "documents", to: "/website/documents", icon: FileText },
    ],
  },
  {
    group: "system",
    items: [
      { label: "database", to: "/database", icon: Database },
      { label: "audit", to: "/audit", icon: Activity },
      { label: "settings", to: "/settings", icon: Settings },
    ],
  },
];

const groupLabels: Record<string, Record<Locale, string>> = {
  vicoba: { sw: "VICOBA", en: "VICOBA" },
  operations: { sw: "Usimamizi", en: "Operations" },
  website: { sw: "Tovuti ya Remori", en: "Remori website" },
  system: { sw: "Mfumo", en: "System" },
};

const routeLabels: Record<string, string> = {
  overview: "overview",
  "group-applications": "groupApplications",
  reviews: "review",
  members: "people",
  groups: "groups",
  controls: "controls",
  katiba: "katiba",
  database: "database",
  finance: "finance",
  providers: "financeProviders",
  support: "support",
  platform: "platform",
  whatsapp: "whatsapp",
  website: "website",
  projects: "projects",
  documents: "documents",
  audit: "audit",
  settings: "settings",
};

const itemLabels: Record<string, keyof Copy> = {
  overview: "overview",
  groupApplications: "groupApplications",
  review: "review",
  people: "people",
  groups: "groups",
  controls: "controls",
  katiba: "katiba",
  database: "database",
  finance: "finance",
  financeProviders: "financeProviders",
  support: "support",
  platform: "platform",
  whatsapp: "whatsapp",
  projects: "projects",
  documents: "documents",
  audit: "audit",
  settings: "settings",
};

function translate(value: string, t: Copy): string {
  return t[value as keyof Copy] ?? value;
}

export function AdminShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { session, signOut } = useAuth();
  const { locale, setLocale, t } = useLocale();
  const [commandOpen, setCommandOpen] = useState(false);
  const [dark, setDark] = useState(
    () => typeof document !== "undefined" && document.documentElement.classList.contains("dark")
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((open) => !open);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const segments = location.pathname.split("/").filter(Boolean);
  const crumbs = segments.map((segment, index) => ({
    to: `/${segments.slice(0, index + 1).join("/")}`,
    label: segments[index - 1] === "members"
      ? locale === "sw" ? "Taarifa" : "Details"
      : translate(routeLabels[segment] ?? segment, t),
  }));
  const initials = (session?.user.fullName ?? "Staff")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const allItems = navigation.flatMap((section) => section.items);

  async function handleSignOut() {
    await signOut();
    navigate("/login", { replace: true });
  }

  const darkLabel = dark
    ? locale === "sw" ? "Hali nyeupe" : "Light mode"
    : locale === "sw" ? "Hali nyeusi" : "Dark mode";

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader className="border-b">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" asChild tooltip={t.adminPortal}>
                <Link to="/overview">
                  <div className="flex aspect-square size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sm font-semibold text-sidebar-primary-foreground">
                    V
                  </div>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-semibold tracking-tight">{t.adminPortal}</span>
                    <span className="truncate text-xs text-muted-foreground">VICOBA &middot; Remori</span>
                  </div>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>

        <SidebarContent>
          {navigation.map((section, index) => (
            <SidebarGroup key={section.group ?? `group-${index}`}>
              {section.group ? (
                <SidebarGroupLabel>
                  {groupLabels[section.group]?.[locale] ?? section.group}
                </SidebarGroupLabel>
              ) : null}
              <SidebarGroupContent>
                <SidebarMenu>
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    const active = location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
                    const label = t[itemLabels[item.label] ?? "projects"];
                    return (
                      <SidebarMenuItem key={item.to}>
                        <SidebarMenuButton asChild isActive={active} tooltip={label}>
                          <Link to={item.to}>
                            <Icon className="size-4 shrink-0" />
                            <span className="truncate">{label}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>

        <SidebarFooter className="border-t">
          <SidebarMenu>
            <SidebarMenuItem>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <SidebarMenuButton
                    size="lg"
                    className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                  >
                    <Avatar className="size-8 rounded-lg">
                      <AvatarFallback className="rounded-lg text-xs">{initials}</AvatarFallback>
                    </Avatar>
                    <div className="grid flex-1 text-left text-sm leading-tight">
                      <span className="truncate font-semibold">
                        {session?.user.fullName ?? "Staff"}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        {session?.user.roles.length ? session.user.roles.join(", ") : "Staff"}
                      </span>
                    </div>
                    <ChevronsUpDown className="ml-auto size-4 shrink-0" />
                  </SidebarMenuButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent side="right" align="end" className="w-56">
                  <DropdownMenuLabel className="grid">
                    <span className="truncate">
                      {session?.user.fullName ?? "Staff"}
                    </span>
                    <span className="truncate text-xs font-normal text-muted-foreground">
                      {session?.user.roles.length ? session.user.roles.join(", ") : "Staff"}
                    </span>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => navigate("/settings")}>
                    <Settings className="size-4" />
                    {t.settings}
                  </DropdownMenuItem>
                  <DropdownMenuItem variant="destructive" onSelect={handleSignOut}>
                    <LogOut className="size-4" />
                    {t.signOut}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>

        <SidebarRail />
      </Sidebar>

      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4 md:px-6">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mx-2 h-4" />
          {crumbs.length ? (
            <Breadcrumb className="hidden min-w-0 md:flex">
              <BreadcrumbList>
                {crumbs.map((crumb, index) => (
                  <Fragment key={`${crumb.to}-${index}`}>
                    {index > 0 ? <BreadcrumbSeparator /> : null}
                    <BreadcrumbItem>
                      {index === crumbs.length - 1 ? (
                        <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                      ) : (
                        <BreadcrumbLink asChild>
                          <Link to={crumb.to}>{crumb.label}</Link>
                        </BreadcrumbLink>
                      )}
                    </BreadcrumbItem>
                  </Fragment>
                ))}
              </BreadcrumbList>
            </Breadcrumb>
          ) : null}

          <div className="ml-auto flex items-center gap-1">
            <Button variant="ghost" size="icon" aria-label={t.search} onClick={() => setCommandOpen(true)}>
              <Search className="size-4" />
            </Button>
            <Button variant="ghost" size="icon" aria-label={darkLabel} onClick={() => setDark((value) => !value)}>
              {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm">
                  <Globe2 className="size-4" />
                  <span className="hidden sm:inline">{locale === "sw" ? "SW" : "EN"}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {(["sw", "en"] as Locale[]).map((value) => (
                  <DropdownMenuItem key={value} onSelect={() => setLocale(value)}>
                    {value === "sw" ? "Kiswahili" : "English"}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 md:p-8">{children}</main>
      </SidebarInset>

      <CommandDialog open={commandOpen} onOpenChange={setCommandOpen}>
        <CommandInput placeholder={t.search} />
        <CommandList>
          <CommandEmpty>{t.empty}</CommandEmpty>
          <CommandGroup heading={t.adminPortal}>
            {allItems.map((item) => {
              const Icon = item.icon;
              const label = t[itemLabels[item.label] ?? "projects"];
              return (
                <CommandItem
                  key={item.to}
                  value={`${label} ${item.to}`}
                  onSelect={() => {
                    navigate(item.to);
                    setCommandOpen(false);
                  }}
                >
                  <Icon className="size-4" />
                  {label}
                </CommandItem>
              );
            })}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </SidebarProvider>
  );
}
