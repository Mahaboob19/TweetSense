import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck } from "lucide-react";
import toast from "react-hot-toast";

import DashboardShell from "../../dashboard/components/DashboardShell";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../../../services/dashboardService";

export default function NotificationsPage({ user }) {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await getNotifications(100);
        if (active) {
          setNotifications(data.items || []);
          setUnreadCount(data.unread_count || 0);
        }
      } catch {
        if (active) toast.error("Unable to load notifications.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleMarkRead = async (notif) => {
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
    if (notif.analysis_id) {
      navigate(`/results/${notif.analysis_id}`);
    }
  };

  const handleMarkAll = async () => {
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((item) => ({ ...item, is_read: true })));
      setUnreadCount(0);
      toast.success("All notifications marked as read.");
    } catch {
      toast.error("Unable to mark notifications as read.");
    }
  };

  const visible =
    filter === "unread"
      ? notifications.filter((n) => !n.is_read)
      : notifications;

  return (
    <DashboardShell
      activeItem="Notifications"
      user={user}
      unreadNotifications={unreadCount}
    >
      <main className="mx-auto max-w-[1400px] space-y-6 p-4 sm:p-5 md:p-8">
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              <Bell size={26} className="text-blue-700" />
              Notifications
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Negative sentiment spike alerts, reputation risk warnings, and batch import notifications.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-xl border border-slate-200 bg-white p-1">
              {[
                { id: "all", label: `All (${notifications.length})` },
                { id: "unread", label: `Unread (${unreadCount})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    filter === tab.id
                      ? "bg-blue-700 text-white"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
              >
                <CheckCheck size={15} />
                Mark all read
              </button>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-20 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          ) : visible.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-10 text-center text-sm text-slate-500">
              {filter === "unread"
                ? "No unread notifications."
                : "No alerts yet. Negative spikes, brand mention imports, and reputation warnings will appear here."}
            </div>
          ) : (
            <div className="space-y-3">
              {visible.map((notif) => (
                <button
                  key={notif.id}
                  type="button"
                  onClick={() => handleMarkRead(notif)}
                  className={`flex w-full items-start justify-between gap-4 rounded-xl border p-4 text-left transition ${
                    notif.is_read
                      ? "border-slate-200 bg-slate-50/70 hover:border-blue-200"
                      : "border-blue-200 bg-blue-50/70 hover:border-blue-300"
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      {!notif.is_read && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-blue-700" />
                      )}
                      <h2 className="text-sm font-semibold text-slate-900">
                        {notif.title}
                      </h2>
                    </div>
                    <p className="text-xs leading-5 text-slate-600">{notif.message}</p>
                  </div>

                  <span className="shrink-0 text-[11px] text-slate-400">
                    {notif.created_at ? new Date(notif.created_at).toLocaleString() : ""}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        <footer className="border-t border-slate-200 py-5 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} TweetSense. AI Social Intelligence.
        </footer>
      </main>
    </DashboardShell>
  );
}
