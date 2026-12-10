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
  ShieldCheck,
} from "lucide-react";

import DashboardShell from "../../dashboard/components/DashboardShell";
import { logoutUser } from "../../auth/services/authService";
import { useLanguage } from "../../../context/LanguageContext";
import { useTheme } from "../../../context/ThemeContext";
import {
  getPreferences,
  savePreferences as savePreferencesApi,
  updatePassword,
  updateProfile,
} from "../../../services/userService";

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

export default function SettingsPage({ user, onUserUpdate }) {
  const navigate = useNavigate();

  const { language, changeLanguage, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();

  const [fullName, setFullName] = useState(user?.full_name || "");
  const [companyName, setCompanyName] = useState(user?.company_name || "");
  const [industry, setIndustry] = useState(user?.industry || "");
  const [contactNumber, setContactNumber] = useState(user?.contact_number || "");
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    let active = true;
    const loadPrefs = async () => {
      try {
        const prefs = await getPreferences();
        if (!active) return;
        setPreferences({
          ...DEFAULT_PREFERENCES,
          ...prefs,
          notifications: {
            ...DEFAULT_PREFERENCES.notifications,
            ...(prefs.notifications || {}),
          },
        });
        localStorage.setItem("tweetsense_preferences", JSON.stringify(prefs));
      } catch {
        const saved = localStorage.getItem("tweetsense_preferences");
        if (saved && active) {
          const parsed = JSON.parse(saved);
          setPreferences({
            ...DEFAULT_PREFERENCES,
            ...parsed,
            notifications: {
              ...DEFAULT_PREFERENCES.notifications,
              ...(parsed.notifications || {}),
            },
          });
        }
      }
    };
    loadPrefs();
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = () => {
    const type = user?.account_type === "business" ? "business" : "personal";
    logoutUser();
    toast.success("Logged out successfully.");
    navigate(`/login?type=${type}`, { replace: true });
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

  const persistPreferences = async (nextPrefs, successMessage = "Preferences saved successfully.") => {
    setSavingPrefs(true);
    try {
      const res = await savePreferencesApi(nextPrefs);
      const saved = res.preferences || nextPrefs;
      setPreferences(saved);
      localStorage.setItem("tweetsense_preferences", JSON.stringify(saved));
      toast.success(successMessage);
    } catch (error) {
      const detail = error.response?.data?.detail;
      toast.error(typeof detail === "string" ? detail : "Unable to save preferences.");
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleProfileSave = async (event) => {
    event.preventDefault();
    if (savingProfile) return;

    if (fullName.trim().length < 2) {
      toast.error("Please enter a valid full name.");
      return;
    }

    setSavingProfile(true);
    try {
      const payload = { full_name: fullName.trim() };
      if (user?.account_type === "business") {
        payload.company_name = companyName.trim() || undefined;
        payload.industry = industry.trim() || undefined;
        payload.contact_number = contactNumber.trim() || null;
      }
      const res = await updateProfile(payload);
      if (res.user) {
        onUserUpdate?.(res.user);
        if (localStorage.getItem("user")) {
          localStorage.setItem("user", JSON.stringify(res.user));
        }
        if (sessionStorage.getItem("user")) {
          sessionStorage.setItem("user", JSON.stringify(res.user));
        }
      }
      toast.success(res.message || "Profile updated successfully.");
    } catch (error) {
      const detail = error.response?.data?.detail;
      toast.error(typeof detail === "string" ? detail : "Unable to update profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordUpdate = async (event) => {
    event.preventDefault();
    if (savingPassword) return;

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

    setSavingPassword(true);
    try {
      const res = await updatePassword({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      toast.success(res.message || "Password updated successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      const detail = error.response?.data?.detail;
      toast.error(typeof detail === "string" ? detail : "Unable to update password.");
    } finally {
      setSavingPassword(false);
    }
  };

  const accountType =
    user?.account_type === "business" ? "Business Account" : "Personal Account";
  const email = user?.email || "Email unavailable";

  return (
    <DashboardShell activeItem="Settings" user={user}>
      <main className="mx-auto max-w-[1400px] space-y-6 p-4 sm:p-6 md:p-8">
        {/* Page Heading */}
        <section className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
            <ShieldCheck size={23} />
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {t("settings")}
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
              <h2 className="text-base font-semibold">{t("profile")}</h2>
            </div>

            <span className="text-xs text-slate-500">
              {accountType} : {email}
            </span>
          </div>

          <form onSubmit={handleProfileSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  {t("fullName")}
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  maxLength={100}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                  placeholder="Enter your full name"
                />
              </div>

              {user?.account_type === "business" && (
                <>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Company Name
                    </label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(event) => setCompanyName(event.target.value)}
                      maxLength={150}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                      placeholder="Company name"
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Industry
                    </label>
                    <input
                      type="text"
                      value={industry}
                      onChange={(event) => setIndustry(event.target.value)}
                      maxLength={100}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                      placeholder="Industry"
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Contact Number
                    </label>
                    <input
                      type="tel"
                      value={contactNumber}
                      onChange={(event) => setContactNumber(event.target.value)}
                      maxLength={25}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                      placeholder="+91 9876543210"
                    />
                  </div>
                </>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-50"
              >
                <Save size={16} />
                {savingProfile ? "Saving..." : t("save")}
              </button>
            </div>
          </form>
        </section>

        {/* Language Preferences */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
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
                  onClick={() => {
                    changeLanguage(item.value);
                    setPreferences((prev) => ({ ...prev, language: item.value }));
                  }}
                  className={`flex items-center justify-between rounded-xl border p-4 text-left transition ${
                    active
                      ? "border-blue-500 bg-blue-50 ring-2 ring-blue-100"
                      : "border-slate-200 bg-slate-50 hover:border-blue-300"
                  }`}
                >
                  <div>
                    <p className="font-semibold">{item.native}</p>
                    <p className="mt-1 text-xs text-slate-500">{item.label}</p>
                  </div>

                  {active && <Check size={19} className="text-blue-700" />}
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex justify-end">
            <button
              type="button"
              disabled={savingPrefs}
              onClick={() =>
                persistPreferences(
                  { ...preferences, language, theme },
                  "Language preference saved."
                )
              }
              className="rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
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
              {t("notificationPreferences")}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {[
              ["brandMentions", t("brandMentions")],
              ["negativeSpike", t("negativeSpike")],
              ["trendingTopics", t("trending")],
              ["reputationWarnings", t("reputation")],
              ["aiInsights", t("aiInsights")],
            ].map(([key, label]) => (
              <label
                key={key}
                className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 transition hover:border-blue-200"
              >
                <span className="text-sm text-slate-700">{label}</span>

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
                {t("threshold")}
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
                      Math.max(1, Number(event.target.value) || 1)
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
              disabled={savingPrefs}
              onClick={() =>
                persistPreferences({ ...preferences, language, theme })
              }
              className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-50"
            >
              {savingPrefs ? "Saving..." : t("save")}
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

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  toggleTheme("light");
                  persistPreferences(
                    { ...preferences, language, theme: "light" },
                    "Light theme applied."
                  );
                }}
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
                onClick={() => {
                  toggleTheme("dark");
                  persistPreferences(
                    { ...preferences, language, theme: "dark" },
                    "Dark theme applied."
                  );
                }}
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
              <h2 className="text-base font-semibold">{t("password")}</h2>
            </div>

            <form onSubmit={handlePasswordUpdate} className="space-y-3">
              <input
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                placeholder={t("currentPassword")}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
              />

              <input
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder={t("newPassword")}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
              />

              <input
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder={t("confirmPassword")}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
              />

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-50"
                >
                  {savingPassword ? "Updating..." : t("updatePassword")}
                </button>
              </div>
            </form>
          </section>
        </div>

        <footer className="border-t border-slate-200 py-5 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} TweetSense. Social Sentiment Intelligence.
        </footer>
      </main>
    </DashboardShell>
  );
}
