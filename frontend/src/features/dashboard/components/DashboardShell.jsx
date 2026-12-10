import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import DashboardSidebar from "./DashboardSidebar";
import DashboardNavbar from "./DashboardNavbar";
import { logoutUser } from "../../auth/services/authService";
import { getNotifications } from "../../../services/dashboardService";

export default function DashboardShell({
  activeItem,
  user,
  children,
  searchValue,
  onSearchSubmit,
  unreadNotifications: unreadOverride,
}) {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const isBusiness = user?.account_type === "business";

  useEffect(() => {
    if (!isBusiness || typeof unreadOverride === "number") return;
    let active = true;
    (async () => {
      try {
        const data = await getNotifications(1);
        if (active) setUnreadCount(data.unread_count || 0);
      } catch {
        // Ignore silent badge load
      }
    })();
    return () => {
      active = false;
    };
  }, [isBusiness, unreadOverride]);

  const effectiveUnread =
    typeof unreadOverride === "number" ? unreadOverride : unreadCount;

  const handleNavigation = (item) => {
    const personalRoutes = [
      "/dashboard",
      "/analyze-tweet",
      "/analyze-long-post",
      "/analyze-comments",
      "/history",
      "/settings",
      "/ai-assistant",
    ];
    const businessRoutes = [
      ...personalRoutes,
      "/brand-analysis",
      "/analyze-content",
      "/opinion-xray",
      "/competitor-comparison",
      "/trends-insights",
      "/reports-ai",
      "/data-sources",
      "/notifications",
    ];
    const allowedRoutes = isBusiness ? businessRoutes : personalRoutes;

    if (allowedRoutes.includes(item.path)) {
      navigate(item.path);
      return;
    }

    toast(`${item.label} is not available.`);
  };

  const handleLogout = () => {
    const type = isBusiness ? "business" : "personal";
    logoutUser();
    toast.success("Logged out successfully!");
    navigate(`/login?type=${type}`, { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <DashboardSidebar
        activeItem={activeItem}
        onNavigate={handleNavigation}
        user={user}
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        unreadNotifications={effectiveUnread}
      />

      <div className="min-h-screen md:ml-64">
        <DashboardNavbar
          user={user}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          searchValue={searchValue}
          onSearchSubmit={onSearchSubmit}
        />

        {children}
      </div>
    </div>
  );
}
