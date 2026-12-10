
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  UserRound,
  Globe,
  Bell,
  Palette,
  LockKeyhole,
  LogOut,
  Save,
  Check,
  Download,
  ShieldCheck,
} from "lucide-react";

import DashboardSidebar from "../../dashboard/components/DashboardSidebar";
import DashboardNavbar from "../../dashboard/components/DashboardNavbar";
import { logoutUser } from "../../auth/services/authService";
import { useLanguage } from "../../../context/LanguageContext";
import { useTheme } from "../../../context/ThemeContext";

const DEFAULT_PREFERENCES = {
  language: "en",
  notifications: {
    brandMentions: true,
    negativeSpike: true,
    trendingTopics: true,
    reputationWarnings: true,
    aiInsights: true,
  },
  negativeThreshold: 15,
  theme: "light",
};

const languages = [
  { value: "en", native: "English", label: "English" },
  { value: "te", native: "తెలుగు", label: "Telugu" },
  { value: "hi", native: "हिन्दी", label: "Hindi" },
  { value: "kn", native: "ಕನ್ನಡ", label: "Kannada" },
];

export default function SettingsPage({ user }) {
  const navigate = useNavigate();

  const { language, changeLanguage, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();

  const [fullName, setFullName] = useState(user?.full_name || "");
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("tweetsense_preferences");

      if (saved) {
        const parsed = JSON.parse(saved);

        setPreferences({
          ...DEFAULT_PREFERENCES,
          ...parsed,
          notifications: {
            ...DEFAULT_PREFERENCES.notifications,
            ...parsed.notifications,
          },
        });
      }
    } catch {
      toast.error("Unable to load saved preferences.");
    }
  }, []);

  const handleNavigation = (item) => {
    const routes = {
      "/dashboard": "/dashboard",
      "/analyze-tweet": "/analyze-tweet",
      "/analyze-long-post": "/analyze-long-post",
      "/analyze-comments": "/analyze-comments",
      "/history": "/history",
      "/settings": "/settings",
    };

    const destination = routes[item.path];

    if (destination) {
      navigate(destination);
      return;
    }

    if (item.path === "/ai-assistant") {
      navigate("/ai-assistant");
      return;
    }

    toast.info(`${item.label} is coming soon.`);
  };

  const handleLogout = () => {
    logoutUser();
    toast.success("Logged out successfully.");

    navigate("/login?type=personal", {
      replace: true,
    });
  };

  const updateNotification = (key, value) => {
    setPreferences((previous) => ({
      ...previous,
      notifications: {
        ...previous.notifications,
        [key]: value,
      },
    }));
  };

  const savePreferences = () => {
    try {
      localStorage.setItem(
        "tweetsense_preferences",
        JSON.stringify(preferences)
      );

      toast.success("Preferences saved successfully.");
    } catch {
      toast.error("Unable to save preferences.");
    }
  };

  const handleProfileSave = (event) => {
    event.preventDefault();

    if (fullName.trim().length < 2) {
      toast.error("Please enter a valid full name.");
      return;
    }

    toast("Profile update API is not connected yet.", {
      icon: "ℹ️",
    });
  };

  const handlePasswordUpdate = (event) => {
    event.preventDefault();

    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error("Please complete all password fields.");
      return;
    }

    if (newPassword.length < 8) {
      toast.error("New password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match.");
      return;
    }

    toast("Password update API is not connected yet.", {
      icon: "ℹ️",
    });
  };

  const accountType =
    user?.account_type === "business"
      ? "Business Account"
      : "Personal Account";

  const email = user?.email || "Email unavailable";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">

      {/* Sidebar */}
      <DashboardSidebar
        activeItem="Settings"
        onNavigate={handleNavigation}
        user={user}
        onLogout={handleLogout}
      />

      {/* Main Content */}
      <div className="min-h-screen md:ml-64">

        <DashboardNavbar user={user} />

        <main className="mx-auto max-w-[1400px] space-y-6 p-4 sm:p-6 md:p-8">

          {/* Page Heading */}
          <section className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <ShieldCheck size={23} />
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Settings
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Manage your account, preferences and security.
              </p>
            </div>
          </section>

          {/* Profile & Account */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <UserRound size={20} className="text-blue-700" />

                <h2 className="text-base font-semibold">
                  My Profile & Account Information
                </h2>
              </div>

              <span className="text-xs text-slate-500">
                {accountType} : {email}
              </span>
            </div>

            <form onSubmit={handleProfileSave}>
              <div className="max-w-xl">
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Full Name
                </label>

                <input
                  type="text"
                  value={fullName}
                  onChange={(event) =>
                    setFullName(event.target.value)
                  }
                  maxLength={100}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                  placeholder="Enter your full name"
                />
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800"
                >
                  <Save size={16} />
                  Save Changes
                </button>
              </div>
            </form>
          </section>

          {/* Language Preferences */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-base font-semibold">
                <Globe size={20} className="text-teal-600" />
                {t("language")}
                </h2>

            <span className="text-xs text-slate-500">
            {t("currentLanguage")}:{" "}
            {languages.find((item) => item.value === language)?.label}
            </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {languages.map((item) => {
                const active = language === item.value;

                return (
                    <button
                    key={item.value}
                    type="button"
                    onClick={() => changeLanguage(item.value)}
                    className={`flex items-center justify-between rounded-xl border p-4 text-left transition ${
                        active
                        ? "border-blue-500 bg-blue-50 ring-2 ring-blue-100"
                        : "border-slate-200 bg-slate-50 hover:border-blue-300"
                    }`}
                    >
                    <div>
                        <p className="font-semibold">{item.native}</p>
                        <p className="mt-1 text-xs text-slate-500">
                        {item.label}
                        </p>
                    </div>

                    {active && <Check size={19} className="text-blue-700" />}
                    </button>
                );
                })}
            </div>

            <div className="mt-5 flex justify-end">
                <button
                type="button"
                onClick={() => toast.success("Language applied successfully.")}
                className="rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-700"
                >
                {t("saveLanguage")}
                </button>
            </div>
            </section>

          {/* Notification Preferences */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center gap-2">
              <Bell size={20} className="text-amber-500" />

              <h2 className="text-base font-semibold">
                Notification Preferences
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">

              {[
                ["brandMentions", "New brand mentions & comments"],
                ["negativeSpike", "Negative sentiment spike alerts"],
                ["trendingTopics", "Trending topic detection"],
                ["reputationWarnings", "Reputation risk warnings"],
                ["aiInsights", "Important AI insights"],
              ].map(([key, label]) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 transition hover:border-blue-200"
                >
                  <span className="text-sm text-slate-700">
                    {label}
                  </span>

                  <input
                    type="checkbox"
                    checked={preferences.notifications[key]}
                    onChange={(event) =>
                      updateNotification(key, event.target.checked)
                    }
                    className="h-4 w-4 accent-blue-700"
                  />
                </label>
              ))}

              {/* Negative Spike Threshold */}
              <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <label
                  htmlFor="negative-threshold"
                  className="text-sm text-slate-700"
                >
                  Negative Spike Threshold (%)
                </label>

                <input
                  id="negative-threshold"
                  type="number"
                  min="1"
                  max="100"
                  value={preferences.negativeThreshold}
                  onChange={(event) =>
                    setPreferences((previous) => ({
                      ...previous,
                      negativeThreshold: Math.min(
                        100,
                        Math.max(1, Number(event.target.value))
                      ),
                    }))
                  }
                  className="w-20 rounded-lg border border-slate-200 bg-white px-3 py-2 text-center text-sm outline-none focus:border-blue-400"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={savePreferences}
                className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800"
              >
                Save Changes
              </button>
            </div>
          </section>

          {/* Theme and Password */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">

            {/* Theme Preferences */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-5 flex items-center gap-2">
                    <Palette size={20} className="text-blue-700" />
                    <h2 className="text-base font-semibold">{t("theme")}</h2>
                </div>

                <div className="grid grid-cols-2 gap-3">

                    <button
                    type="button"
                    onClick={() => toggleTheme("light")}
                    className={`rounded-xl border-2 p-4 text-center transition ${
                        theme === "light"
                        ? "border-blue-500 bg-blue-50"
                        : "border-slate-200 bg-slate-50"
                    }`}
                    >
                    {theme === "light" && (
                        <Check size={19} className="mx-auto mb-2 text-blue-700" />
                    )}

                    <p className="text-sm font-semibold">{t("light")}</p>

                    <p className="mt-1 text-xs text-slate-500">
                        {theme === "light" ? t("currentTheme") : " "}
                    </p>
                    </button>

                    <button
                    type="button"
                    onClick={() => toggleTheme("dark")}
                    className={`rounded-xl border-2 p-4 text-center transition ${
                        theme === "dark"
                        ? "border-blue-500 bg-blue-50"
                        : "border-slate-200 bg-slate-50"
                    }`}
                    >
                    {theme === "dark" && (
                        <Check size={19} className="mx-auto mb-2 text-blue-700" />
                    )}

                    <p className="text-sm font-semibold">{t("dark")}</p>

                    <p className="mt-1 text-xs text-slate-500">
                        {theme === "dark" ? t("currentTheme") : " "}
                    </p>
                    </button>

                </div>

                <div className="mt-6 border-t border-slate-100 pt-5">
                    <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-600 hover:bg-rose-100"
                    >
                    <LogOut size={17} />
                    {t("logout")}
                    </button>
                </div>
            </section>

            {/* Password & Security */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex items-center gap-2">
                <LockKeyhole size={20} className="text-rose-600" />

                <h2 className="text-base font-semibold">
                  Password & Security
                </h2>
              </div>

              <form
                onSubmit={handlePasswordUpdate}
                className="space-y-3"
              >
                <input
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(event) =>
                    setCurrentPassword(event.target.value)
                  }
                  placeholder="Current Password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                />

                <input
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(event) =>
                    setNewPassword(event.target.value)
                  }
                  placeholder="New Password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                />

                <input
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) =>
                    setConfirmPassword(event.target.value)
                  }
                  placeholder="Confirm New Password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                />

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800"
                  >
                    Update Password
                  </button>
                </div>
              </form>
            </section>
          </div>


          <footer className="border-t border-slate-200 py-5 text-center text-xs text-slate-400">
            © {new Date().getFullYear()} TweetSense.
            Personal Sentiment Intelligence.
          </footer>

        </main>
      </div>
    </div>
  );
}
