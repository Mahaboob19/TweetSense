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

import BusinessRoute from "./features/business/components/BusinessRoute";
import BrandAnalysisPage from "./features/business/pages/BrandAnalysisPage";
import OpinionXRayPage from "./features/business/pages/OpinionXRayPage";
import CompetitorComparisonPage from "./features/business/pages/CompetitorComparisonPage";
import TrendsInsightsPage from "./features/business/pages/TrendsInsightsPage";
import ReportsAiPage from "./features/business/pages/ReportsAiPage";
import DataSourcesPage from "./features/business/pages/DataSourcesPage";
import NotificationsPage from "./features/business/pages/NotificationsPage";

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

            {/* Analyze Content (Unified Business Mode & Personal modes) */}
            <Route
              path="/analyze-content"
              element={
                <ProtectedRoute>
                  <AnalyzeContentPage key="unified" mode="single" unified />
                </ProtectedRoute>
              }
            />

            {/* Business Suite Routes */}
            <Route
              path="/brand-analysis"
              element={
                <ProtectedRoute>
                  <BusinessRoute>
                    <BrandAnalysisPage />
                  </BusinessRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/opinion-xray"
              element={
                <ProtectedRoute>
                  <BusinessRoute>
                    <OpinionXRayPage />
                  </BusinessRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/competitor-comparison"
              element={
                <ProtectedRoute>
                  <BusinessRoute>
                    <CompetitorComparisonPage />
                  </BusinessRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/trends-insights"
              element={
                <ProtectedRoute>
                  <BusinessRoute>
                    <TrendsInsightsPage />
                  </BusinessRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/reports-ai"
              element={
                <ProtectedRoute>
                  <BusinessRoute>
                    <ReportsAiPage />
                  </BusinessRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/data-sources"
              element={
                <ProtectedRoute>
                  <BusinessRoute>
                    <DataSourcesPage />
                  </BusinessRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <BusinessRoute>
                    <NotificationsPage />
                  </BusinessRoute>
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
