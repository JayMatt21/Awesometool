import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Sidebar } from "./components/Sidebar";
import { CommandPalette } from "./components/CommandPalette";
import { ClientsPage } from "./pages/ClientsPage";
import { InvoicesPage } from "./pages/InvoicesPage";
import { ExpensesPage } from "./pages/ExpensesPage";
import { TimePage } from "./pages/TimePage";
import { DocumentsPage } from "./pages/DocumentsPage";
import { TasksPage } from "./pages/TasksPage";
import { ReportsPage } from "./pages/ReportsPage";
import { ProfilePage } from "./pages/ProfilePage";
import { AuthPage } from "./pages/AuthPage";
import { DashboardPage } from "./pages/DashboardPage";
import { supabase } from "./lib/supabase";

const queryClient = new QueryClient();

function DashboardLayout() {
  const [displayName, setDisplayName] = useState("there");

  useEffect(() => {
    let active = true;

    const loadUserName = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active) return;

      if (user?.user_metadata?.full_name) {
        setDisplayName(user.user_metadata.full_name);
      } else if (user?.email) {
        setDisplayName(user.email.split("@")[0]);
      }
    };

    void loadUserName();

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="futuristic-shell">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <Sidebar />
      <main className="page-shell">
        <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
          <header className="topbar mb-6">
            <div className="flex items-center gap-3">
              <span className="status-dot" aria-hidden="true" />
              <div>
                <p className="eyebrow">Overview</p>
                <h1 className="heading-main">Good morning, {displayName}</h1>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="signal-pill neutral">System live</span>
              <button type="button" className="btn-ghost">
                Export
              </button>
              <button type="button" className="btn-primary">
                New invoice
              </button>
            </div>
          </header>

          <div id="main-content" tabIndex={-1}>
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}

function AppRoutes() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let active = true;

    const updateAuth = (session: { user?: { email_confirmed_at?: string | null } } | null) => {
      if (!active) return;

      const hasVerifiedEmail = Boolean(session?.user?.email_confirmed_at);
      setIsAuthenticated(Boolean(session) && hasVerifiedEmail);
      setIsReady(true);
    };

    supabase.auth.getSession().then(({ data }) => updateAuth(data.session)).catch(() => setIsReady(true));

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      updateAuth(session);
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  if (!isReady) {
    return <div className="auth-loading" role="status" aria-live="polite">Securing your workspace...</div>;
  }

  return (
    <>
      <Routes>
        <Route path="/login" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <AuthPage mode="login" />} />
        <Route path="/signup" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <AuthPage mode="signup" />} />
        <Route path="/forgot-password" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <AuthPage mode="forgot-password" />} />
        <Route path="/reset-password" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <AuthPage mode="reset-password" />} />

        <Route element={isAuthenticated ? <DashboardLayout /> : <Navigate to="/login" replace />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/clients" element={<ClientsPage />} />
          <Route path="/invoices" element={<InvoicesPage />} />
          <Route path="/expenses" element={<ExpensesPage />} />
          <Route path="/time" element={<TimePage />} />
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="/reports" element={<ReportsPage />} />
        </Route>
      </Routes>
      {isAuthenticated && <CommandPalette />}
    </>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </QueryClientProvider>
  );
}