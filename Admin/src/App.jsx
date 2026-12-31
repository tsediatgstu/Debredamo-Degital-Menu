import React, { useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  NavLink,
  useNavigate,
} from "react-router-dom";
import {
  ShieldCheck,
  Wallet,
  ConciergeBell,
  DoorOpen,
  ChefHat,
  QrCode,
  Users,
  Repeat,
  Menu,
  X,
} from "lucide-react";
import CompanyLoginPage from "./pages/CompanyLoginPage";
import UserSelectPage from "./pages/UserSelectPage";
import AdminDashboard from "./pages/AdminDashboard";
import AdminQRGenerator from "./pages/AdminQRGenerator";
import RoleWorkspacePage from "./pages/RoleWorkspacePage";
import UserManagementPanel from "./components/UserManagementPanel";
function getActiveStaff() {
  try {
    return JSON.parse(localStorage.getItem("activeStaff") || "null");
  } catch {
    return null;
  }
}

export function getHomeRouteForStaff(staff) {
  const identity = `${staff?.id || ""} ${staff?.name || ""} ${staff?.role || ""}`.toLowerCase();
  if (identity.includes("cashier") || identity.includes("billing") || identity.includes("pos")) {
    return "/cashier";
  }
  if (identity.includes("waiter") || identity.includes("service")) {
    return "/waiter";
  }
  if (identity.includes("reception") || identity.includes("front desk")) {
    return "/reception";
  }
  if (identity.includes("kitchen") || identity.includes("prep")) {
    return "/kitchen";
  }
  return "/dashboard";
}

function RequireCompany({ children }) {
  const companyToken = localStorage.getItem("companyToken");
  return companyToken ? children : <Navigate to="/" replace />;
}

const SIDEBAR_LINKS = [
  { to: "/dashboard", label: "Admin Dashboard", icon: ShieldCheck },
  { to: "/cashier", label: "Cashier", icon: Wallet },
  { to: "/waiter", label: "Waiter", icon: ConciergeBell },
  { to: "/reception", label: "Reception", icon: DoorOpen },
  { to: "/kitchen", label: "Kitchen", icon: ChefHat },
  { to: "/qr", label: "QR Codes", icon: QrCode },
  { to: "/users", label: "User Management", icon: Users },
];

function StaffLayout({ children, allowedRoles = [] }) {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const activeStaff = getActiveStaff();
  const homeRoute = getHomeRouteForStaff(activeStaff);
  const isPrivileged = homeRoute === "/dashboard";

  const handleSwitchUser = () => {
    localStorage.removeItem("staffToken");
    localStorage.removeItem("activeStaff");
    navigate("/select-user");
  };

  if (
    allowedRoles.length > 0 &&
    !isPrivileged &&
    !allowedRoles.includes(homeRoute)
  ) {
    return <Navigate to={homeRoute} replace />;
  }

  const visibleLinks = isPrivileged
    ? SIDEBAR_LINKS
    : SIDEBAR_LINKS.filter((item) => item.to === homeRoute);

  const navClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
      isActive
        ? "bg-[#C89D54] text-[#132A22] font-semibold shadow-xs"
        : "text-[#E8E2D5] hover:bg-white/10 hover:text-white"
    }`;

  return (
    <div className="min-h-screen bg-[#F6F3EB] text-[#132A22] flex overflow-x-hidden">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/45 lg:hidden no-print"
        />
      )}

      {/* Left Vertical Sidebar (top to bottom) */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 w-64 shrink-0 bg-[#132A22] text-[#F6F3EB] border-r border-[#244439] flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="overflow-y-auto">
          <div className="flex items-center justify-between gap-3 px-5 py-5 border-b border-white/10">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src="/logo.png"
                alt="Debredamo Logo"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
                className="h-9 w-9 shrink-0 rounded-lg bg-white object-contain p-0.5"
              />
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#C89D54] font-semibold">
                  Debredamo Hotel
                </p>
                <p className="text-sm font-bold truncate">Operations Portal</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden rounded-lg p-1.5 hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="p-3">
            <p className="px-3.5 pb-2 text-[11px] uppercase tracking-wider text-[#9FB3A9]">
              Navigation
            </p>
            <nav className="flex flex-col space-y-1">
              {visibleLinks.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={navClass}
                  onClick={() => setSidebarOpen(false)}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        </div>

        <div className="p-3.5 border-t border-white/10 bg-[#0F221B] space-y-2.5">
          {activeStaff && (
            <div className="px-1">
              <p className="text-[11px] text-[#9FB3A9]">Active Staff</p>
              <p className="text-xs font-semibold text-amber-300 truncate">
                {activeStaff.name} · {activeStaff.role}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={handleSwitchUser}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-[#C89D54]/60 bg-[#18352B] px-3 py-2.5 text-xs font-semibold text-[#E9C98B] hover:bg-[#C89D54]/15 transition cursor-pointer"
          >
            <Repeat className="h-3.5 w-3.5" />
            Switch User
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print sticky top-0 z-20 bg-[#F6F3EB]/95 backdrop-blur border-b border-[#E3DCC8] px-4 py-3 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-xl bg-[#132A22] p-2 text-[#F6F3EB]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold text-[#132A22] truncate">
              Debredamo Hotel · Hospitality Command
            </span>
          </div>

          {activeStaff && (
            <span className="hidden sm:inline-flex rounded-full bg-[#132A22]/10 border border-[#132A22]/15 px-3 py-1 text-xs font-semibold text-[#132A22]">
              {activeStaff.name} · {activeStaff.role}
            </span>
          )}
        </header>

        <main className="w-full max-w-7xl mx-auto flex-1 p-4 sm:p-6 lg:p-8 min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}

function RequireStaff({ children, allowedRoles = [] }) {
  const companyToken = localStorage.getItem("companyToken");
  const staffToken = localStorage.getItem("staffToken");

  if (!companyToken) return <Navigate to="/" replace />;
  if (!staffToken) return <Navigate to="/select-user" replace />;

  return <StaffLayout allowedRoles={allowedRoles}>{children}</StaffLayout>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<CompanyLoginPage />} />
        <Route
          path="/select-user"
          element={
            <RequireCompany>
              <UserSelectPage />
            </RequireCompany>
          }
        />
        <Route
          path="/dashboard"
          element={
            <RequireStaff allowedRoles={["/dashboard"]}>
              <AdminDashboard />
            </RequireStaff>
          }
        />
        <Route
          path="/users"
          element={
            <RequireStaff allowedRoles={["/dashboard"]}>
              <UserManagementPanel />
            </RequireStaff>
          }
        />
        <Route
          path="/cashier"
          element={
            <RequireStaff allowedRoles={["/cashier"]}>
              <RoleWorkspacePage roleMode="cashier" />
            </RequireStaff>
          }
        />
        <Route
          path="/waiter"
          element={
            <RequireStaff allowedRoles={["/waiter"]}>
              <RoleWorkspacePage roleMode="waiter" />
            </RequireStaff>
          }
        />
        <Route
          path="/reception"
          element={
            <RequireStaff allowedRoles={["/reception"]}>
              <RoleWorkspacePage roleMode="reception" />
            </RequireStaff>
          }
        />
        <Route
          path="/kitchen"
          element={
            <RequireStaff allowedRoles={["/kitchen"]}>
              <RoleWorkspacePage roleMode="kitchen" />
            </RequireStaff>
          }
        />
        <Route
          path="/qr"
          element={
            <RequireStaff allowedRoles={["/dashboard"]}>
              <AdminQRGenerator />
            </RequireStaff>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}