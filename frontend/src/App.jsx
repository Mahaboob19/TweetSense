import { Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";

import LandingPage from "./features/landing/LandingPage";
import RegisterPage from "./features/auth/pages/RegisterPage";
import LoginPage from "./features/auth/pages/LoginPage";
import ForgotPasswordPage from "./features/auth/pages/ForgotPasswordPage";

import OverviewPage from "./features/dashboard/pages/OverviewPage";
import AnalyzeContentPage from "./features/analysis/pages/AnalyzeContentPage";
import AnalysisResultPage from "./features/analysis/pages/AnalysisResultPage";
import HistoryPage from "./features/history/pages/HistoryPage";
import SettingsPage from "./features/settings/pages/SettingsPage";
import AiAssistantPage from "./features/assistant/pages/AiAssistantPage";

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
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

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
                  <AnalyzeContentPage key="single" mode="single" />
                </ProtectedRoute>
              }
            />

            {/* Analyze Long Post */}
            <Route
              path="/analyze-long-post"
              element={
                <ProtectedRoute>
                  <AnalyzeContentPage key="long" mode="long" />
                </ProtectedRoute>
              }
            />

            {/* Analyze Multiple Comments */}
            <Route
              path="/analyze-comments"
              element={
                <ProtectedRoute>
                  <AnalyzeContentPage key="multiple" mode="multiple" />
                </ProtectedRoute>
              }
            />

            {/* Analysis Results Detail */}
            <Route
              path="/results/:id"
              element={
                <ProtectedRoute>
                  <AnalysisResultPage />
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

            {/* AI Assistant */}
            <Route
              path="/ai-assistant"
              element={
                <ProtectedRoute>
                  <AiAssistantPage />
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
