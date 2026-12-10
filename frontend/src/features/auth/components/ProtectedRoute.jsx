import { useEffect, useState, cloneElement } from "react";
import { Navigate } from "react-router-dom";
import toast from "react-hot-toast";

import { getStoredToken } from "../../../services/api";
import { getCurrentUser, logoutUser } from "../services/authService";
import { useLanguage } from "../../../context/LanguageContext";
import { useTheme } from "../../../context/ThemeContext";

export default function ProtectedRoute({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { changeLanguage } = useLanguage();
  const { toggleTheme } = useTheme();

  useEffect(() => {
    let isMounted = true;

    const verifySession = async () => {
      const token = getStoredToken();

      if (!token) {
        if (isMounted) {
          setLoading(false);
        }
        return;
      }

      try {
        const currentUser = await getCurrentUser();

        if (!isMounted) return;

        setUser(currentUser);

        if (currentUser?.preferences) {
          if (currentUser.preferences.language) {
            changeLanguage(currentUser.preferences.language);
          }
          if (currentUser.preferences.theme) {
            toggleTheme(currentUser.preferences.theme);
          }
          localStorage.setItem(
            "tweetsense_preferences",
            JSON.stringify(currentUser.preferences)
          );
        }
      } catch {
        logoutUser();

        if (isMounted) {
          setUser(null);
          toast.error("Your session has expired. Please log in again.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    verifySession();

    return () => {
      isMounted = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-700" />
          <p className="mt-4 text-sm font-medium text-slate-600">
            Verifying your session...
          </p>
          <p className="mt-1 text-xs text-slate-400">Please wait.</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login?type=personal" replace />;
  }

  return cloneElement(children, {
    user,
    onUserUpdate: setUser,
  });
}
