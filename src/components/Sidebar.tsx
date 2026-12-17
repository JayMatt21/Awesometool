import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Users,
  FileText,
  Receipt,
  Clock,
  FolderOpen,
  CheckSquare,
  BarChart3,
  Sparkles,
  ChevronRight,
  LogOut,
  UserCircle2,
  LayoutDashboard,
} from "lucide-react";
import { clsx } from "clsx";
import { supabase } from "../lib/supabase";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/profile", label: "Profile", icon: UserCircle2 },
  { to: "/clients", label: "Clients", icon: Users },
  { to: "/invoices", label: "Invoices", icon: FileText },
  { to: "/expenses", label: "Expenses", icon: Receipt },
  { to: "/time", label: "Time", icon: Clock },
  { to: "/documents", label: "Documents", icon: FolderOpen },
  { to: "/tasks", label: "Tasks", icon: CheckSquare },
  { to: "/reports", label: "Reports", icon: BarChart3 },
];

export function Sidebar() {
  const navigate = useNavigate();
  const [workspaceName, setWorkspaceName] = useState("Awesome Accounting");
  const [displayName, setDisplayName] = useState("Team lead");

  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active || !user) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, workspace_name, role")
        .eq("id", user.id)
        .maybeSingle();

      if (profile) {
        if (profile.full_name) setDisplayName(profile.full_name);
        if (profile.workspace_name) setWorkspaceName(profile.workspace_name);
        return;
      }

      if (user.user_metadata?.full_name) {
        setDisplayName(user.user_metadata.full_name);
      } else if (user.email) {
        setDisplayName(user.email.split("@")[0]);
      }
    };

    void loadProfile();

    return () => {
      active = false;
    };
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/login", { replace: true });
  };

  return (
    <aside className="sidebar-shell">
      <div className="brand-row">
        <div className="brand-mark">
          <Sparkles className="h-5 w-5" />
        </div>
        <div>
          <div className="brand-kicker">Awesome</div>
          <div className="brand-name">Accounting</div>
        </div>
      </div>

      <div className="workspace-card">
        <div className="flex items-center justify-between">
          <div>
            <p className="workspace-label">Workspace</p>
            <p className="workspace-name">{workspaceName}</p>
            <p className="workspace-user">{displayName}</p>
          </div>
          <ChevronRight className="h-4 w-4 text-[#5a7368]" aria-hidden="true" />
        </div>
      </div>

      <nav className="nav-stack" aria-label="Main navigation">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => clsx("nav-item", isActive && "nav-item-active")}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-metric">
        <p className="sidebar-label">This month</p>
        <div className="mt-2 flex items-end justify-between gap-3">
          <div>
            <div className="text-2xl font-semibold text-[#163d30]">₱84.2k</div>
            <div className="text-xs text-[#4d695d]">Collections</div>
          </div>
          <span className="signal-pill positive">+12.4%</span>
        </div>
      </div>

      <button type="button" className="logout-button" onClick={handleLogout}>
        <LogOut className="h-4 w-4" />
        Sign out
      </button>
    </aside>
  );
}