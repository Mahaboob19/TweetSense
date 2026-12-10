
import { Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";

import LandingPage from "./features/landing/LandingPage";
import RegisterPage from "./features/auth/pages/RegisterPage";
import LoginPage from "./features/auth/pages/LoginPage";

import OverviewPage from "./features/dashboard/pages/OverviewPage";
import AnalyzeContentPage from "./features/analysis/pages/AnalyzeContentPage";
import HistoryPage from "./features/history/pages/HistoryPage";
import SettingsPage from "./features/settings/pages/SettingsPage";

import { LanguageProvider } from "./context/LanguageContext";
import { ThemeProvider } from "./context/ThemeContext";

import ProtectedRoute from "./features/auth/components/ProtectedRoute";


function App() {
  return (
    <LanguageProvider>
      <ThemeProvider>
        <>
          <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            borderRadius: "12px",
            background: "#172554",
            color: "#ffffff",
          },
        }}
      />

      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<LoginPage />} />

        {/* Dashboard */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <OverviewPage />
            </ProtectedRoute>
          }
        />

        {/* Analyze Tweet */}
        <Route
          path="/analyze-tweet"
          element={
            <ProtectedRoute>
              <AnalyzeContentPage mode="single" />
            </ProtectedRoute>
          }
        />

        {/* Analyze Long Post */}
        <Route
          path="/analyze-long-post"
          element={
            <ProtectedRoute>
              <AnalyzeContentPage mode="long" />
            </ProtectedRoute>
          }
        />

        {/* Analyze Multiple Comments */}
        <Route
          path="/analyze-comments"
          element={
            <ProtectedRoute>
              <AnalyzeContentPage mode="multiple" />
            </ProtectedRoute>
          }
        />

        {/* My History */}
        <Route
          path="/history"
          element={
            <ProtectedRoute>
              <HistoryPage />
            </ProtectedRoute>
          }
        />

        {/* Settings */}
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <SettingsPage />
            </ProtectedRoute>
          }
        />
      </Routes>
        </>
      </ThemeProvider>
    </LanguageProvider>
  );
}


export default App;
