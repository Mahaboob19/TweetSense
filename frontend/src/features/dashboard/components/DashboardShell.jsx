import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import DashboardSidebar from "./DashboardSidebar";
import DashboardNavbar from "./DashboardNavbar";
import { logoutUser } from "../../auth/services/authService";

export default function DashboardShell({
  activeItem,
  user,
  children,
  searchValue,
  onSearchSubmit,
}) {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavigation = (item) => {
    const allowedRoutes = [
      "/dashboard",
      "/analyze-tweet",
      "/analyze-long-post",
      "/analyze-comments",
      "/history",
      "/settings",
      "/ai-assistant",
    ];

    if (allowedRoutes.includes(item.path)) {
      navigate(item.path);
      return;
    }

    toast(`${item.label} is not available.`);
  };

  const handleLogout = () => {
    const type = user?.account_type === "business" ? "business" : "personal";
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
