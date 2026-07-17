import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import useAuthStore from './store/authStore';

// Layout
import AppLayout from './components/layout/AppLayout';

// Auth Pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';

// App Pages
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import ResumePage from './pages/ResumePage';
import JobAnalyzerPage from './pages/JobAnalyzerPage';
import SkillGapsPage from './pages/SkillGapsPage';
import LearningRoadmapPage from './pages/LearningRoadmapPage';
import MockInterviewPage from './pages/MockInterviewPage';
import ResumeIntelligencePage from './pages/ResumeIntelligencePage';
import AnalysisHistoryPage from './pages/AnalysisHistoryPage';
import SettingsPage from './pages/SettingsPage';

// Protected Route Guard
function RequireAuth({ children }) {
  const { user, loading } = useAuthStore();
  if (loading) return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg-base)',
    }}>
      <div style={{ textAlign: 'center' }}>
        <div className="spinner" style={{ width: 40, height: 40, margin: '0 auto 12px' }} />
        <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>Loading...</div>
      </div>
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

// Guest Route Guard (redirect logged-in users away from auth pages)
function GuestOnly({ children }) {
  const { user, loading } = useAuthStore();
  if (loading) return null;
  if (user) return <Navigate to="/dashboard" replace />;
  return children;
}

function AppInitializer({ children }) {
  const { initialize } = useAuthStore();
  useEffect(() => { initialize(); }, []);
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <AppInitializer>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-normal)',
              borderRadius: '12px',
              fontSize: '14px',
              boxShadow: '0 8px 30px rgba(0,0,0,0.4)',
            },
            success: { iconTheme: { primary: '#10b981', secondary: 'white' } },
            error: { iconTheme: { primary: '#ef4444', secondary: 'white' } },
          }}
        />

        <Routes>
          {/* Auth Routes */}
          <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
          <Route path="/register" element={<GuestOnly><RegisterPage /></GuestOnly>} />
          <Route path="/forgot-password" element={<GuestOnly><ForgotPasswordPage /></GuestOnly>} />

          {/* Protected App Routes */}
          <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/resume" element={<ResumePage />} />
            <Route path="/job-analyzer" element={<JobAnalyzerPage />} />
            <Route path="/skill-gaps" element={<SkillGapsPage />} />
            <Route path="/learning-roadmap" element={<LearningRoadmapPage />} />
            <Route path="/mock-interviews" element={<MockInterviewPage />} />
            <Route path="/resume-intelligence" element={<ResumeIntelligencePage />} />
            <Route path="/history" element={<AnalysisHistoryPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>

          {/* Catch All */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AppInitializer>
    </BrowserRouter>
  );
}
