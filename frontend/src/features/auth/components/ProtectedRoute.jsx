
import { useEffect, useState, cloneElement } from "react";
import { Navigate } from "react-router-dom";
import toast from "react-hot-toast";

import {
  getCurrentUser,
  logoutUser,
} from "../services/authService";

export default function ProtectedRoute({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const verifySession = async () => {
      const token = sessionStorage.getItem("access_token");

      if (!token) {
        if (isMounted) {
          setLoading(false);
        }
        return;
      }

      try {
        const currentUser = await getCurrentUser();

        if (!isMounted) return;

        if (currentUser.account_type !== "personal") {
          logoutUser();
          setUser(null);
        } else {
          setUser(currentUser);
        }
      } catch {
        logoutUser();

        if (isMounted) {
          setUser(null);
          toast.error(
            "Your session has expired. Please log in again."
          );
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

  // Loading state
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-700" />

          <p className="mt-4 text-sm font-medium text-slate-600">
            Verifying your session...
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Please wait.
          </p>
        </div>
      </div>
    );
  }

  // Redirect if not authenticated
  if (!user) {
    return (
      <Navigate
        to="/login?type=personal"
        replace
      />
    );
  }

  // Allow authenticated personal user
  return cloneElement(children, { user });
}
