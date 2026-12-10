import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck, Globe, Menu, Search } from "lucide-react";
import toast from "react-hot-toast";

import { useLanguage } from "../../../context/LanguageContext";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../../../services/dashboardService";
import { savePreferences } from "../../../services/userService";

const LANGUAGES = [
  { value: "en", short: "EN", label: "English" },
  { value: "te", short: "TE", label: "తెలుగు" },
  { value: "hi", short: "HI", label: "हिन्दी" },
  { value: "kn", short: "KN", label: "ಕನ್ನಡ" },
];

export default function DashboardNavbar({
  user,
  onOpenMobileMenu,
  searchValue,
  onSearchSubmit,
}) {
  const navigate = useNavigate();
  const { language, changeLanguage, t } = useLanguage();

  const [query, setQuery] = useState(searchValue || "");
  const [prevSearchValue, setPrevSearchValue] = useState(searchValue);
  const [langOpen, setLangOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  if (searchValue !== prevSearchValue) {
    setPrevSearchValue(searchValue);
    setQuery(searchValue || "");
  }

  const langRef = useRef(null);
  const notifRef = useRef(null);

  const initials =
    user?.full_name
      ?.split(" ")
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "U";

  const loadNotifications = async () => {
    try {
      const data = await getNotifications(15);
      setNotifications(data.items || []);
      setUnreadCount(data.unread_count || 0);
    } catch {
      // Fail silently for background notification polling
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await getNotifications(15);
        if (active) {
          setNotifications(data.items || []);
          setUnreadCount(data.unread_count || 0);
        }
      } catch {
        // Fail silently
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (langRef.current && !langRef.current.contains(event.target)) {
        setLangOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearchFormSubmit = (event) => {
    event.preventDefault();
    if (onSearchSubmit) {
      onSearchSubmit(query);
      return;
    }
    const trimmed = query.trim();
    navigate(trimmed ? `/history?search=${encodeURIComponent(trimmed)}` : "/history");
  };

  const handleLanguageSelect = async (langCode) => {
    changeLanguage(langCode);
    setLangOpen(false);
    try {
      const saved = JSON.parse(localStorage.getItem("tweetsense_preferences") || "{}");
      const nextPrefs = {
        language: langCode,
        theme: saved.theme || localStorage.getItem("tweetsense_theme") || "light",
        negativeThreshold: saved.negativeThreshold || 15,
        notifications: saved.notifications || {
          brandMentions: true,
          negativeSpike: true,
          trendingTopics: true,
          reputationWarnings: true,
          aiInsights: true,
        },
      };
      localStorage.setItem("tweetsense_preferences", JSON.stringify(nextPrefs));
      await savePreferences(nextPrefs);
    } catch {
      // Local change still applies
    }
  };

  const handleOpenNotif = async (notif) => {
    if (!notif.is_read) {
      try {
        await markNotificationRead(notif.id);
        setNotifications((prev) =>
          prev.map((item) => (item.id === notif.id ? { ...item, is_read: true } : item))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        // Ignore
      }
    }
    setNotifOpen(false);
    if (notif.analysis_id) {
      navigate(`/results/${notif.analysis_id}`);
    }
  };

  const handleReadAll = async () => {
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((item) => ({ ...item, is_read: true })));
      setUnreadCount(0);
      toast.success("All notifications marked as read.");
    } catch {
      toast.error("Unable to update notifications.");
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-lg sm:px-6 md:px-8">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 md:hidden"
        >
          <Menu size={20} />
        </button>

        <form onSubmit={handleSearchFormSubmit} className="relative w-full max-w-xl">
          <Search
            size={18}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("search")}
            aria-label="Search dashboard"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
          />
        </form>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        {/* Language Switcher */}
        <div ref={langRef} className="relative">
          <button
            type="button"
            onClick={() => setLangOpen((prev) => !prev)}
            aria-label="Select language"
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 sm:px-3 sm:text-sm"
          >
            <Globe size={16} />
            <span>{language.toUpperCase()}</span>
          </button>

          {langOpen && (
            <div className="absolute right-0 mt-2 w-40 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.value}
                  type="button"
                  onClick={() => handleLanguageSelect(lang.value)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition ${
                    language === lang.value
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span>{lang.label}</span>
                  <span className="text-[10px] font-bold text-slate-400">{lang.short}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => {
              const next = !notifOpen;
              setNotifOpen(next);
              if (next) loadNotifications();
            }}
            title={t("notifications")}
            aria-label={t("notifications")}
            className="relative rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl">
              <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  {t("notifications")}
                </h3>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleReadAll}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
                  >
                    <CheckCheck size={14} />
                    Mark all read
                  </button>
                )}
              </div>

              {notifications.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  No alerts yet. Negative spikes and batch completions will appear here.
                </p>
              ) : (
                <div className="max-h-72 space-y-1.5 overflow-y-auto">
                  {notifications.map((notif) => (
                    <button
                      key={notif.id}
                      type="button"
                      onClick={() => handleOpenNotif(notif)}
                      className={`w-full rounded-xl border p-2.5 text-left transition ${
                        notif.is_read
                          ? "border-slate-100 bg-slate-50/70"
                          : "border-blue-100 bg-blue-50/70"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-900">
                          {notif.title}
                        </p>
                        {!notif.is_read && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                        )}
                      </div>
                      <p className="mt-1 text-xs leading-4 text-slate-600">
                        {notif.message}
                      </p>
                    </button>
                  ))}
                </div>
              )}

              {user?.account_type === "business" && (
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    navigate("/notifications");
                  }}
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 py-2 text-center text-xs font-semibold text-blue-700 transition hover:bg-blue-50"
                >
                  View all notifications →
                </button>
              )}
            </div>
          )}
        </div>

        {/* User Avatar */}
        <button
          type="button"
          onClick={() => navigate("/settings")}
          title={user?.full_name || "Account Settings"}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-700 to-teal-500 text-sm font-bold text-white transition hover:opacity-90"
        >
          {initials}
        </button>
      </div>
    </header>
  );
}
