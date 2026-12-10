
import { Bell, Globe, Search } from "lucide-react";
import { useLanguage } from "../../../context/LanguageContext";

export default function DashboardNavbar({ user }) {
  const initials =
    user?.full_name
      ?.split(" ")
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "U";

  const { t } = useLanguage();

  return (
    <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-lg sm:px-6 md:px-8">

      <div className="relative w-full max-w-xl">
        <Search
          size={19}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
        />

        <input
          type="search"
          placeholder={t("search")}
          aria-label="Search dashboard"
          className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-11 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
        />
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <button
          type="button"
          aria-label="Select language"
          className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 sm:flex"
        >
          <Globe size={16} />
          EN
        </button>

        <button
          type="button"
          title="Notifications"
          aria-label="Notifications"
          className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
        >
          <Bell size={18} />
        </button>

        <div
          title={user?.full_name || "Personal User"}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-700 to-teal-500 text-sm font-bold text-white"
        >
          {initials}
        </div>
      </div>
    </header>
  );
}
