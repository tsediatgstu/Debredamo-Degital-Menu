import React, { useState } from "react";
import { Menu } from "lucide-react";
import HotelSidebar from "./HotelSidebar";
import UserManagementPanel from "./UserManagementPanel";
import AdminPage from "../pages/AdminPage";

export default function AppShell({
  currentUser = "Admin · Administrator",
  onSwitchUser,
  badges = {},
}) {
  const [activeView, setActiveView] = useState("admin");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[#F6F3EB] text-[#132A22] overflow-x-hidden">
      {/* Left vertical sidebar (replaces the old top horizontal nav bar) */}
      <HotelSidebar
        activeView={activeView}
        onSelectView={setActiveView}
        currentUser={currentUser}
        onSwitchUser={onSwitchUser}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        badges={badges}
      />

      {/* Main right column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Slim top bar: mobile menu button + view title only (no nav pills) */}
        <header className="sticky top-0 z-20 bg-[#F6F3EB]/95 backdrop-blur border-b border-[#E3DCC8] px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-[#132A22] text-[#F6F3EB]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#8C6A2E] font-semibold">
                Debredamo Hotel
              </p>
              <h1 className="text-sm sm:text-base font-semibold capitalize truncate">
                {activeView.replace("-", " ")}
              </h1>
            </div>
          </div>

          <span className="text-xs text-[#5B6B63] hidden sm:inline">
            {currentUser}
          </span>
        </header>

        {/* Active view body */}
        <main className="flex-1 min-w-0 p-4 sm:p-6">
          {activeView === "users" && <UserManagementPanel />}

          {activeView === "admin" && (
            <AdminPage
              currentUser={currentUser}
              onSwitchUser={onSwitchUser}
            />
          )}

          {activeView !== "admin" && activeView !== "users" && (
            <StationPlaceholder
              view={activeView}
              onBackToAdmin={() => setActiveView("admin")}
            />
          )}
        </main>
      </div>
    </div>
  );
}

function StationPlaceholder({ view, onBackToAdmin }) {
  const labels = {
    cashier: "Cashier & Billing Station",
    waiter: "Waiter Table Service",
    reception: "Reception & Room Dining",
    kitchen: "Kitchen Display Queue",
    "qr-codes": "Table & Room QR Generator",
    orders: "Live Orders & Tickets",
    menu: "Menu & Pricing Editor",
    reports: "Sales & Analytics Graphs",
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E3DCC8] p-6 max-w-3xl space-y-3">
      <h2 className="text-lg font-semibold text-[#132A22]">
        {labels[view] || view}
      </h2>
      <p className="text-sm text-[#5B6B63]">
        Mount your dedicated <code className="text-[#132A22]">{view}</code> component
        here so it shares the same left sidebar and PostgreSQL/SSE feed.
      </p>
      <button
        type="button"
        onClick={onBackToAdmin}
        className="px-4 py-2 rounded-xl bg-[#132A22] text-[#F6F3EB] text-xs font-semibold"
      >
        Back to Admin Dashboard
      </button>
    </div>
  );
}