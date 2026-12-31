import React, { useMemo, useState } from "react";
import {
  LayoutDashboard,
  ClipboardList,
  UtensilsCrossed,
  QrCode,
  Users,
  BarChart3,
  Database,
  Menu,
  X,
  Bell,
  Download,
  FileText,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  CartesianGrid,
} from "recharts";

const NAV_ITEMS = [
  { id: "overview", label: "Overview & Graphs", icon: LayoutDashboard },
  { id: "orders", label: "Active Orders", icon: ClipboardList, badge: 5 },
  { id: "catalog", label: "Menu & Categories", icon: UtensilsCrossed },
  { id: "qr", label: "Tables & QR Codes", icon: QrCode },
  { id: "staff", label: "Employee Access", icon: Users },
  { id: "reports", label: "Sales Reports (ETB)", icon: BarChart3 },
  { id: "system", label: "DB & Shift Log", icon: Database },
];

const REVENUE_DATA = [
  { day: "Mon", total: 18400, room: 6200 },
  { day: "Tue", total: 21900, room: 7800 },
  { day: "Wed", total: 19600, room: 5900 },
  { day: "Thu", total: 26400, room: 9100 },
  { day: "Fri", total: 34800, room: 12400 },
  { day: "Sat", total: 41200, room: 15100 },
  { day: "Sun", total: 31500, room: 10800 },
];

const VENUE_DATA = [
  { venue: "Restaurant", orders: 42 },
  { venue: "Room Dining", orders: 27 },
  { venue: "VIP Bar", orders: 19 },
];

export default function AdminDashboard({
  revenueETB = 0,
  activeOrdersCount = 5,
  availableDishes = 4,
  totalDishes = 5,
  activeStaff = 6,
  dbConnected = false,
  onExportCsv,
  onTestQr,
  onSwitchUser,
  children,
}) {
  const [activeTab, setActiveTab] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const kpis = useMemo(
    () => [
      { label: "Revenue", value: `${Number(revenueETB).toLocaleString()} ETB` },
      { label: "Active Orders", value: activeOrdersCount },
      { label: "Available Dishes", value: `${availableDishes} / ${totalDishes}` },
      { label: "Active Staff", value: activeStaff },
    ],
    [revenueETB, activeOrdersCount, availableDishes, totalDishes, activeStaff]
  );

  return (
    <div className="min-h-screen bg-[#F7F4EC] text-[#132A22] overflow-x-hidden">
      <div className="flex min-h-screen">
        {/* Mobile backdrop */}
        {sidebarOpen && (
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          />
        )}

        {/* Left Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-64 shrink-0 bg-[#132A22] text-[#F7F4EC] flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div>
            <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#C89D54]">
                  Debredamo Hotel
                </p>
                <h1 className="text-base font-semibold truncate">
                  Operations Portal
                </h1>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="lg:hidden p-1.5 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="p-3 space-y-1">
              {NAV_ITEMS.map(({ id, label, icon: Icon, badge }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setActiveTab(id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                      active
                        ? "bg-[#C89D54] text-[#132A22]"
                        : "text-[#E7E2D6] hover:bg-white/10"
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{label}</span>
                    </span>
                    {badge ? (
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full ${
                          active
                            ? "bg-[#132A22] text-[#F7F4EC]"
                            : "bg-[#C89D54]/20 text-[#E5C27E]"
                        }`}
                      >
                        {badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="p-4 border-t border-white/10 space-y-2">
            <div className="text-xs text-[#C8D4CE]">
              Role: <span className="text-white font-medium">Administrator</span>
            </div>
            <button
              type="button"
              onClick={onSwitchUser}
              className="w-full py-2 px-3 rounded-xl text-xs font-medium border border-[#C89D54]/50 text-[#E5C27E] hover:bg-[#C89D54]/15"
            >
              Switch User / Shift
            </button>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="flex-1 min-w-0 flex flex-col">
          <header className="sticky top-0 z-20 bg-[#F7F4EC]/95 backdrop-blur border-b border-[#E5DEC9] px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-xl bg-[#132A22] text-[#F7F4EC]"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold truncate">
                    {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
                  </span>
                  <span
                    className={`text-[11px] px-2.5 py-0.5 rounded-full font-medium ${
                      dbConnected
                        ? "bg-emerald-900/10 text-emerald-900"
                        : "bg-amber-900/10 text-amber-900"
                    }`}
                  >
                    {dbConnected ? "Neon DB Live" : "Local Cache · Retry DB"}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setActiveTab("orders")}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#C89D54] text-[#132A22] text-xs font-semibold"
              >
                <Bell className="w-4 h-4" />
                Orders ({activeOrdersCount})
              </button>
              <button
                type="button"
                onClick={onTestQr}
                className="px-3.5 py-2 rounded-xl bg-[#132A22] text-[#F7F4EC] text-xs font-medium"
              >
                + Test QR Scan
              </button>
              <button
                type="button"
                onClick={onExportCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#132A22]/20 bg-white text-xs font-medium"
              >
                <Download className="w-4 h-4" />
                CSV
              </button>
            </div>
          </header>

          <main className="p-4 sm:p-6 space-y-6 max-w-7xl w-full mx-auto">
            {/* KPI Row */}
            <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {kpis.map((kpi) => (
                <div
                  key={kpi.label}
                  className="bg-white rounded-2xl border border-[#E5DEC9] p-4 min-w-0"
                >
                  <p className="text-xs uppercase tracking-wider text-[#5A6B63]">
                    {kpi.label}
                  </p>
                  <p className="text-2xl font-semibold text-[#132A22] mt-1 tabular-nums truncate">
                    {kpi.value}
                  </p>
                </div>
              ))}
            </section>

            {activeTab === "overview" && (
              <section className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                <div className="xl:col-span-2 bg-white rounded-2xl border border-[#E5DEC9] p-5 min-w-0">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 className="text-sm font-semibold">
                        Weekly Revenue (ETB)
                      </h2>
                      <p className="text-xs text-[#5A6B63]">
                        Total sales vs. in-room dining
                      </p>
                    </div>
                  </div>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={REVENUE_DATA}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ECE6D8" />
                        <XAxis dataKey="day" stroke="#5A6B63" fontSize={12} />
                        <YAxis stroke="#5A6B63" fontSize={12} />
                        <Tooltip />
                        <Area
                          type="monotone"
                          dataKey="total"
                          stroke="#132A22"
                          fill="#C89D54"
                          fillOpacity={0.28}
                        />
                        <Area
                          type="monotone"
                          dataKey="room"
                          stroke="#C89D54"
                          fill="#132A22"
                          fillOpacity={0.12}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-[#E5DEC9] p-5 min-w-0">
                  <h2 className="text-sm font-semibold mb-1">Orders by Venue</h2>
                  <p className="text-xs text-[#5A6B63] mb-4">
                    QR & room requests this week
                  </p>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={VENUE_DATA}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ECE6D8" />
                        <XAxis dataKey="venue" stroke="#5A6B63" fontSize={12} />
                        <YAxis stroke="#5A6B63" fontSize={12} />
                        <Tooltip />
                        <Bar dataKey="orders" fill="#132A22" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </section>
            )}

            {/* Slot for your existing Orders / Catalog / Staff / QR panels */}
            {children ? (
              <section className="bg-white rounded-2xl border border-[#E5DEC9] p-5 min-w-0">
                <div className="flex items-center gap-2 text-xs text-[#5A6B63] mb-4">
                  <FileText className="w-4 h-4 text-[#C89D54]" />
                  <span>Active Module Content</span>
                </div>
                {children}
              </section>
            ) : null}
          </main>
        </div>
      </div>
    </div>
  );
}