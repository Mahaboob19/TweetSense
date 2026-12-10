import {
  Activity,
  LayoutDashboard,
  MessageSquare,
  Layers,
  ChartColumn,
  History,
  Settings,
  Sparkles,
  LogOut,
  X,
  BarChart3,
  FileText,
  ScanSearch,
  Scale,
  TrendingUp,
  FileBarChart2,
  Database,
  Bell,
} from "lucide-react";
import { useLanguage } from "../../../context/LanguageContext";

const personalMenuItems = [
  { label: "Overview", icon: LayoutDashboard, path: "/dashboard" },
  { label: "Analyze Tweet", icon: MessageSquare, path: "/analyze-tweet" },
  { label: "Analyze Long Post", icon: Layers, path: "/analyze-long-post" },
  { label: "Analyze Multiple Comments", icon: ChartColumn, path: "/analyze-comments" },
  { label: "My History", icon: History, path: "/history" },
  { label: "Settings", icon: Settings, path: "/settings" },
];

const businessMenuItems = [
  { label: "Overview", icon: LayoutDashboard, path: "/dashboard" },
  { label: "Brand Analysis", icon: BarChart3, path: "/brand-analysis" },
  { label: "Analyze Content", icon: FileText, path: "/analyze-content" },
  { label: "Opinion X-Ray", icon: ScanSearch, path: "/opinion-xray" },
  { label: "Competitor Comparison", icon: Scale, path: "/competitor-comparison" },
  { label: "Trends & Insights", icon: TrendingUp, path: "/trends-insights" },
  { label: "Reports & AI", icon: FileBarChart2, path: "/reports-ai" },
  { label: "Data Sources", icon: Database, path: "/data-sources" },
  { label: "My History", icon: History, path: "/history" },
  { label: "Notifications", icon: Bell, path: "/notifications" },
  { label: "Settings", icon: Settings, path: "/settings" },
];

export default function DashboardSidebar({
  activeItem = "Overview",
  onNavigate,
  user,
  onLogout,
  mobileOpen = false,
  onCloseMobile,
  unreadNotifications = 0,
}) {
  const isBusiness = user?.account_type === "business";
  const menuItems = isBusiness ? businessMenuItems : personalMenuItems;

  const initials =
    user?.full_name
      ?.split(" ")
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "U";

  const { t } = useLanguage();

  const translatedLabels = {
    Overview: t("overview"),
    "Analyze Tweet": t("analyzeTweet"),
    "Analyze Long Post": t("analyzeLongPost"),
    "Analyze Multiple Comments": t("analyzeComments"),
    "Analyze Content": t("analyzeContent"),
    "My History": t("history"),
    Notifications: t("notifications"),
    Settings: t("settings"),
  };

  const accountBadge =
    isBusiness
      ? user?.company_name
        ? `Business · ${user.company_name}`
        : "Business Account"
      : t("personalAccount");

  const handleItemClick = (item) => {
    onNavigate?.(item);
    onCloseMobile?.();
  };

  const sidebarContent = (
    <div className="flex h-full w-64 flex-col border-r border-slate-200 bg-white text-slate-800">
      {/* Brand */}
      <div className="flex h-[72px] items-center justify-between gap-3 border-b border-slate-100 px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-700 to-teal-500 text-white shadow-lg shadow-blue-900/15">
            <Activity size={25} />
          </div>

          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Tweet<span className="text-blue-700">Sense</span>
            </h1>
            <p className="text-xs text-slate-500">AI Social Intelligence</p>
          </div>
        </div>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 md:hidden"
          >
            <X size={20} />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const active = activeItem === item.label;
          const showBadge =
            isBusiness && item.label === "Notifications" && unreadNotifications > 0;

          return (
            <button
              key={item.label}
              type="button"
              onClick={() => handleItemClick(item)}
              aria-current={active ? "page" : undefined}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-left text-sm font-semibold transition ${
                active
                  ? "bg-blue-700 text-white shadow-md shadow-blue-700/20"
                  : "text-slate-600 hover:bg-blue-50 hover:text-blue-700"
              }`}
            >
              <Icon size={18} className="shrink-0" />
              <span className="min-w-0 flex-1 truncate">
                {translatedLabels[item.label] || item.label}
              </span>
              {showBadge && (
                <span
                  className={`flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${
                    active ? "bg-white text-blue-700" : "bg-rose-600 text-white"
                  }`}
                >
                  {unreadNotifications > 99 ? "99+" : unreadNotifications}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* AI Assistant */}
      <div
        className={`mx-3 mb-5 rounded-2xl border p-4 text-center ${
          activeItem === "AI Assistant"
            ? "border-blue-400 bg-blue-50 ring-2 ring-blue-200"
            : "border-blue-100 bg-gradient-to-br from-blue-50 to-teal-50"
        }`}
      >
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-white text-blue-700 shadow-sm">
          <Sparkles size={21} />
        </div>

        <h3 className="text-sm font-semibold text-slate-900">{t("askAI")}</h3>

        <p className="mt-1 text-xs leading-5 text-slate-500">
          Get instant insights from your data.
        </p>

        <button
          type="button"
          onClick={() =>
            handleItemClick({
              label: "AI Assistant",
              path: "/ai-assistant",
            })
          }
          className="mt-4 w-full rounded-xl bg-blue-700 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-800"
        >
          {t("openAI")} →
        </button>
      </div>

      {/* Profile */}
      <div className="flex items-center gap-3 border-t border-slate-100 px-4 py-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-700 to-teal-500 text-sm font-bold text-white">
          {initials}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-900">
            {user?.full_name || "User"}
          </p>
          <p className="truncate text-xs text-teal-700">{accountBadge}</p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          title={t("logout")}
          aria-label={t("logout")}
          className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-blue-700"
        >
          <LogOut size={18} />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden md:flex">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
