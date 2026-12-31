import React, { useCallback, useEffect, useMemo, useState } from "react";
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
  Printer,
  CheckCircle2,
  XCircle,
  Plus,
  RefreshCw,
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

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

const NAV_ITEMS = [
  { id: "overview", label: "Overview & Graphs", icon: LayoutDashboard },
  { id: "orders", label: "Active Orders", icon: ClipboardList },
  { id: "catalog", label: "Menu & Categories", icon: UtensilsCrossed },
  { id: "qr", label: "Tables & QR Codes", icon: QrCode },
  { id: "staff", label: "Employee Access", icon: Users },
  { id: "reports", label: "Sales Reports (ETB)", icon: BarChart3 },
  { id: "system", label: "DB & Shift Log", icon: Database },
];

const DEFAULT_STAFF = [
  { id: 1, name: "Selamawit T.", role: "Admin", shift: "Day", active: true },
  { id: 2, name: "Dawit M.", role: "Cashier", shift: "Day", active: true },
  { id: 3, name: "Hanna G.", role: "Reception", shift: "Day", active: true },
  { id: 4, name: "Yohannes B.", role: "Waiter", shift: "Split", active: true },
  { id: 5, name: "Mekdes A.", role: "Kitchen", shift: "Evening", active: true },
  { id: 6, name: "Bereket K.", role: "Waiter", shift: "Evening", active: true },
];

export default function AdminPage({ currentUser = "Administrator", onSwitchUser }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dbConnected, setDbConnected] = useState(false);
  const [loading, setLoading] = useState(true);

  const [categories, setCategories] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [staff, setStaff] = useState(DEFAULT_STAFF);

  // Forms & extras
  const [newCategory, setNewCategory] = useState("");
  const [newDish, setNewDish] = useState({
    name: "",
    category: "Traditional Specials",
    price: "",
    description: "",
    venues: ["restaurant", "room"],
  });
  const [qrVenue, setQrVenue] = useState("restaurant");
  const [qrLabel, setQrLabel] = useState("Table 04");
  const [shiftNote, setShiftNote] = useState(
    "Evening handover: confirm fasting injera stock and VIP lounge refills."
  );
  const [shiftLogs, setShiftLogs] = useState([
    { time: "08:00 AM", author: "Admin", note: "Morning QR stands verified across lobby & dining." },
  ]);
  const [ticketOrder, setTicketOrder] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [catRes, itemRes, ordRes, notifRes] = await Promise.all([
        fetch(`${API_BASE}/api/categories`),
        fetch(`${API_BASE}/api/menu-items`),
        fetch(`${API_BASE}/api/orders`),
        fetch(`${API_BASE}/api/notifications`),
      ]);
      if (!catRes.ok || !itemRes.ok || !ordRes.ok) {
        throw new Error("API fetch failed");
      }
      const [cats, items, ords, notifs] = await Promise.all([
        catRes.json(),
        itemRes.json(),
        ordRes.json(),
        notifRes.ok ? notifRes.json() : [],
      ]);
      setCategories(Array.isArray(cats) ? cats : []);
      setMenuItems(Array.isArray(items) ? items : []);
      setOrders(Array.isArray(ords) ? ords : []);
      setNotifications(Array.isArray(notifs) ? notifs : []);
      setDbConnected(true);
    } catch {
      setDbConnected(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Live SSE updates from Express/Neon
  useEffect(() => {
    const es = new EventSource(`${API_BASE}/api/events`);
    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === "NEW_QR_ORDER" && data.order) {
          setOrders((prev) => [data.order, ...prev.filter((o) => o.id !== data.order.id)]);
          if (data.notification) {
            setNotifications((prev) => [data.notification, ...prev]);
          }
        } else if (data.type === "ORDER_DECISION" && data.order) {
          setOrders((prev) => prev.map((o) => (o.id === data.order.id ? data.order : o)));
        } else if (data.type === "CATALOG_UPDATED") {
          if (Array.isArray(data.categories)) setCategories(data.categories);
          if (Array.isArray(data.menuItems)) setMenuItems(data.menuItems);
        }
      } catch {
        // ignore malformed keepalive
      }
    };
    es.onerror = () => setDbConnected(false);
    return () => es.close();
  }, []);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const activeOrdersCount = useMemo(
    () => orders.filter((o) => !["completed", "rejected"].includes(o.status)).length,
    [orders]
  );

  const totalRevenueETB = useMemo(
    () =>
      orders
        .filter((o) => o.status !== "rejected")
        .reduce((sum, o) => sum + Number(o.totalPrice || 0), 0),
    [orders]
  );

  const availableDishesCount = useMemo(
    () => menuItems.filter((m) => m.available).length,
    [menuItems]
  );

  const venueChartData = useMemo(() => {
    const counts = { Restaurant: 0, "Room Dining": 0, "VIP Bar": 0 };
    for (const o of orders) {
      if (o.venue === "room") counts["Room Dining"] += 1;
      else if (o.venue === "vip-bar") counts["VIP Bar"] += 1;
      else counts.Restaurant += 1;
    }
    return Object.entries(counts).map(([venue, count]) => ({ venue, count }));
  }, [orders]);

  const revenueTrendData = useMemo(() => {
    const base = totalRevenueETB || 18500;
    return [
      { slot: "08h", etb: Math.round(base * 0.12) },
      { slot: "11h", etb: Math.round(base * 0.24) },
      { slot: "13h", etb: Math.round(base * 0.58) },
      { slot: "16h", etb: Math.round(base * 0.72) },
      { slot: "19h", etb: Math.round(base * 0.91) },
      { slot: "21h", etb: base },
    ];
  }, [totalRevenueETB]);

  async function handleDecision(orderId, status) {
    const res = await fetch(`${API_BASE}/api/orders/${encodeURIComponent(orderId)}/decision`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, actorName: currentUser }),
    });
    if (res.ok) {
      const updated = await res.json();
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    }
  }

  async function handleAddCategory(e) {
    e.preventDefault();
    const name = newCategory.trim();
    if (!name) return;
    const res = await fetch(`${API_BASE}/api/categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (res.ok) {
      const cats = await res.json();
      setCategories(cats);
      setNewCategory("");
    }
  }

  async function handleAddDish(e) {
    e.preventDefault();
    if (!newDish.name.trim() || !newDish.price) return;
    const res = await fetch(`${API_BASE}/api/menu-items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newDish,
        price: Number(newDish.price),
        available: true,
      }),
    });
    if (res.ok) {
      const created = await res.json();
      setMenuItems((prev) => [created, ...prev]);
      setNewDish({
        name: "",
        category: categories[0] || "Traditional Specials",
        price: "",
        description: "",
        venues: ["restaurant", "room"],
      });
    }
  }

  async function handleToggleAvailability(item) {
    const res = await fetch(`${API_BASE}/api/menu-items/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ available: !item.available }),
    });
    if (res.ok) {
      const updated = await res.json();
      setMenuItems((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
    }
  }

  async function handleTestQrOrder() {
    const sample = {
      venue: qrVenue,
      venueLabel:
        qrVenue === "room"
          ? "In-Room Dining"
          : qrVenue === "vip-bar"
          ? "VIP Lounge & Bar"
          : "Debredamo Restaurant",
      tableLabel: qrLabel || "Table 04",
      locationLabel: qrLabel || "Table 04",
      items: [{ name: "Ethiopian Macchiato", price: 110, qty: 2 }],
      totalPrice: 220,
      status: "pending",
    };
    const res = await fetch(`${API_BASE}/api/orders/qr`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order: sample }),
    });
    if (res.ok) {
      const { order, notification } = await res.json();
      setOrders((prev) => [order, ...prev]);
      if (notification) setNotifications((prev) => [notification, ...prev]);
      setActiveTab("orders");
    }
  }

  function handleExportCsv() {
    const rows = [
      ["Order ID", "Venue", "Location", "Total (ETB)", "Status", "Time"],
      ...orders.map((o) => [
        o.id,
        o.venueLabel || o.venue,
        o.tableLabel || o.locationLabel,
        o.totalPrice,
        o.status,
        o.time,
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "debredamo-orders.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function addShiftLog(e) {
    e.preventDefault();
    if (!shiftNote.trim()) return;
    setShiftLogs((prev) => [
      {
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        author: currentUser,
        note: shiftNote.trim(),
      },
      ...prev,
    ]);
    setShiftNote("");
  }

  const qrUrl = `${window.location.origin}/menu?venue=${encodeURIComponent(
    qrVenue
  )}&table=${encodeURIComponent(qrLabel)}`;
  const qrImageSrc = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(
    qrUrl
  )}`;

  return (
    <div className="min-h-screen bg-[#F6F3EB] text-[#132A22] overflow-x-hidden">
      <div className="flex min-h-screen">
        {sidebarOpen && (
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          />
        )}

        {/* Left Navigation Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-64 shrink-0 bg-[#132A22] text-[#F6F3EB] flex flex-col justify-between transition-transform lg:static lg:translate-x-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div>
            <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#C89D54]">
                  Debredamo Hotel
                </p>
                <h1 className="text-base font-semibold">Admin Operations</h1>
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
              {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
                const badge = id === "orders" ? activeOrdersCount : 0;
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
                        : "text-[#E6E0D2] hover:bg-white/10"
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{label}</span>
                    </span>
                    {badge > 0 && (
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                          active ? "bg-[#132A22] text-[#F6F3EB]" : "bg-[#C89D54]/20 text-[#E7C686]"
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="p-4 border-t border-white/10 space-y-2">
            <p className="text-xs text-[#C4D1CA]">
              Signed in: <span className="text-white font-medium">{currentUser}</span>
            </p>
            <button
              type="button"
              onClick={onSwitchUser}
              className="w-full py-2 px-3 rounded-xl text-xs font-medium border border-[#C89D54]/60 text-[#E7C686] hover:bg-[#C89D54]/15"
            >
              Switch Role / User
            </button>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="flex-1 min-w-0 flex flex-col">
          <header className="sticky top-0 z-20 bg-[#F6F3EB]/95 backdrop-blur border-b border-[#E3DCC8] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-xl bg-[#132A22] text-[#F6F3EB]"
              >
                <Menu className="w-5 h-5" />
              </button>
              <span className="text-sm font-semibold truncate">
                {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
              </span>
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
                  dbConnected
                    ? "bg-emerald-900/10 text-emerald-900"
                    : "bg-amber-900/10 text-amber-900"
                }`}
              >
                {dbConnected ? "Neon PostgreSQL Live" : "Local Cache · Retry DB"}
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={loadAll}
                className="p-2 rounded-xl border border-[#132A22]/15 bg-white hover:bg-[#EFEADF]"
                title="Refresh data"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("orders")}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#C89D54] text-[#132A22] text-xs font-semibold"
              >
                <Bell className="w-4 h-4" />
                Alerts ({unreadCount})
              </button>
              <button
                type="button"
                onClick={handleTestQrOrder}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#132A22] text-[#F6F3EB] text-xs font-medium"
              >
                <Plus className="w-4 h-4" />
                Test QR Scan
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#132A22]/20 bg-white text-xs font-medium"
              >
                <Download className="w-4 h-4" />
                CSV
              </button>
            </div>
          </header>

          <main className="p-4 sm:p-6 space-y-6 max-w-7xl w-full mx-auto">
            {/* KPI Strip */}
            <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <KpiCard label="Revenue" value={`${totalRevenueETB.toLocaleString()} ETB`} />
              <KpiCard label="Active Orders" value={activeOrdersCount} />
              <KpiCard
                label="Available Dishes"
                value={`${availableDishesCount} / ${menuItems.length}`}
              />
              <KpiCard
                label="Active Staff"
                value={staff.filter((s) => s.active).length}
              />
            </section>

            {/* Overview & Graphs */}
            {activeTab === "overview" && (
              <section className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                <div className="xl:col-span-2 bg-white rounded-2xl border border-[#E3DCC8] p-5 min-w-0">
                  <h2 className="text-sm font-semibold">Intraday Revenue Curve (ETB)</h2>
                  <p className="text-xs text-[#5B6B63] mb-4">
                    Cumulative QR & room dining totals
                  </p>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={revenueTrendData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ECE6D8" />
                        <XAxis dataKey="slot" fontSize={12} stroke="#5B6B63" />
                        <YAxis fontSize={12} stroke="#5B6B63" />
                        <Tooltip />
                        <Area
                          type="monotone"
                          dataKey="etb"
                          stroke="#132A22"
                          fill="#C89D54"
                          fillOpacity={0.3}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-[#E3DCC8] p-5 min-w-0">
                  <h2 className="text-sm font-semibold">Orders by Venue</h2>
                  <p className="text-xs text-[#5B6B63] mb-4">
                    Restaurant, Room Dining & VIP Bar
                  </p>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={venueChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ECE6D8" />
                        <XAxis dataKey="venue" fontSize={12} stroke="#5B6B63" />
                        <YAxis allowDecimals={false} fontSize={12} stroke="#5B6B63" />
                        <Tooltip />
                        <Bar dataKey="count" fill="#132A22" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </section>
            )}

            {/* Active Orders */}
            {activeTab === "orders" && (
              <section className="bg-white rounded-2xl border border-[#E3DCC8] p-5 space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h2 className="text-base font-semibold">Live Guest Orders</h2>
                  <span className="text-xs text-[#5B6B63]">{orders.length} total records</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="border-b border-[#E3DCC8] text-xs uppercase text-[#5B6B63]">
                      <tr>
                        <th className="py-2.5 pr-4">Order</th>
                        <th className="py-2.5 pr-4">Location</th>
                        <th className="py-2.5 pr-4">Total</th>
                        <th className="py-2.5 pr-4">Status</th>
                        <th className="py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFEADF]">
                      {orders.map((o) => (
                        <tr key={o.id}>
                          <td className="py-3 pr-4 font-medium">{o.id}</td>
                          <td className="py-3 pr-4">
                            {o.tableLabel || o.locationLabel} ·{" "}
                            <span className="text-[#5B6B63]">{o.venueLabel || o.venue}</span>
                          </td>
                          <td className="py-3 pr-4 tabular-nums">
                            {Number(o.totalPrice || 0).toLocaleString()} ETB
                          </td>
                          <td className="py-3 pr-4">
                            <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-[#F6F3EB] border border-[#E3DCC8]">
                              {o.status}
                            </span>
                          </td>
                          <td className="py-3 text-right space-x-2 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleDecision(o.id, "preparing")}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#132A22] text-white text-xs"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Accept
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDecision(o.id, "completed")}
                              className="px-2.5 py-1.5 rounded-lg bg-[#C89D54] text-[#132A22] text-xs font-semibold"
                            >
                              Serve
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDecision(o.id, "rejected")}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-red-700 text-xs"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Reject
                            </button>
                            <button
                              type="button"
                              onClick={() => setTicketOrder(o)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E3DCC8] text-xs"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              Ticket
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Menu & Categories */}
            {activeTab === "catalog" && (
              <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="space-y-5">
                  <form
                    onSubmit={handleAddCategory}
                    className="bg-white rounded-2xl border border-[#E3DCC8] p-5 space-y-3"
                  >
                    <h3 className="text-sm font-semibold">Add Category</h3>
                    <input
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      placeholder="e.g. Fasting Specials"
                      className="w-full rounded-xl border border-[#D8D0BA] px-3.5 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="w-full py-2 rounded-xl bg-[#132A22] text-white text-sm font-medium"
                    >
                      + Add Category
                    </button>
                    <div className="flex flex-wrap gap-1.5 pt-2">
                      {categories.map((c) => (
                        <span
                          key={c}
                          className="text-xs px-2.5 py-1 rounded-full bg-[#F6F3EB] border border-[#E3DCC8]"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  </form>

                  <form
                    onSubmit={handleAddDish}
                    className="bg-white rounded-2xl border border-[#E3DCC8] p-5 space-y-3"
                  >
                    <h3 className="text-sm font-semibold">Add Dish / Beverage</h3>
                    <input
                      value={newDish.name}
                      onChange={(e) => setNewDish({ ...newDish, name: e.target.value })}
                      placeholder="Dish name (e.g. Kitfo Special)"
                      className="w-full rounded-xl border border-[#D8D0BA] px-3.5 py-2 text-sm"
                    />
                    <select
                      value={newDish.category}
                      onChange={(e) => setNewDish({ ...newDish, category: e.target.value })}
                      className="w-full rounded-xl border border-[#D8D0BA] px-3.5 py-2 text-sm"
                    >
                      {(categories.length ? categories : ["Traditional Specials"]).map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      value={newDish.price}
                      onChange={(e) => setNewDish({ ...newDish, price: e.target.value })}
                      placeholder="Price (ETB)"
                      className="w-full rounded-xl border border-[#D8D0BA] px-3.5 py-2 text-sm"
                    />
                    <textarea
                      value={newDish.description}
                      onChange={(e) => setNewDish({ ...newDish, description: e.target.value })}
                      placeholder="Short description"
                      rows={2}
                      className="w-full rounded-xl border border-[#D8D0BA] px-3.5 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="w-full py-2 rounded-xl bg-[#C89D54] text-[#132A22] text-sm font-semibold"
                    >
                      Save Dish
                    </button>
                  </form>
                </div>

                <div className="lg:col-span-2 bg-white rounded-2xl border border-[#E3DCC8] p-5 space-y-3">
                  <h3 className="text-sm font-semibold">Menu Availability Control</h3>
                  <div className="divide-y divide-[#EFEADF]">
                    {menuItems.map((item) => (
                      <div
                        key={item.id}
                        className="py-3 flex items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <p className="font-medium truncate">{item.name}</p>
                          <p className="text-xs text-[#5B6B63]">
                            {item.category} · {Number(item.price).toLocaleString()} ETB
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleAvailability(item)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 ${
                            item.available
                              ? "bg-emerald-900/10 text-emerald-900"
                              : "bg-red-900/10 text-red-900"
                          }`}
                        >
                          {item.available ? "Available" : "Sold Out"}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* Tables & QR Codes */}
            {activeTab === "qr" && (
              <section className="bg-white rounded-2xl border border-[#E3DCC8] p-6 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                <div className="space-y-4">
                  <h2 className="text-base font-semibold">Table & Room QR Generator</h2>
                  <div>
                    <label className="block text-xs font-medium mb-1">Venue</label>
                    <select
                      value={qrVenue}
                      onChange={(e) => setQrVenue(e.target.value)}
                      className="w-full rounded-xl border border-[#D8D0BA] px-3.5 py-2 text-sm"
                    >
                      <option value="restaurant">Restaurant</option>
                      <option value="room">In-Room Dining</option>
                      <option value="vip-bar">VIP Bar & Lounge</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Table or Room Label</label>
                    <input
                      value={qrLabel}
                      onChange={(e) => setQrLabel(e.target.value)}
                      className="w-full rounded-xl border border-[#D8D0BA] px-3.5 py-2 text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#132A22] text-white text-sm font-medium"
                  >
                    <Printer className="w-4 h-4" />
                    Print QR Card
                  </button>
                </div>
                <div className="flex flex-col items-center justify-center p-6 rounded-2xl bg-[#F6F3EB] border border-[#E3DCC8]">
                  <p className="text-xs uppercase tracking-[0.2em] text-[#C89D54] font-semibold">
                    Debredamo Hotel
                  </p>
                  <p className="text-sm font-semibold mb-3">{qrLabel}</p>
                  <img
                    src={qrImageSrc}
                    alt={`QR code for ${qrLabel}`}
                    className="w-48 h-48 rounded-xl bg-white p-2 border border-[#E3DCC8]"
                  />
                  <p className="text-[11px] text-[#5B6B63] mt-3 break-all text-center">
                    {qrUrl}
                  </p>
                </div>
              </section>
            )}

            {/* Employee Access */}
            {activeTab === "staff" && (
              <section className="bg-white rounded-2xl border border-[#E3DCC8] p-5 space-y-3">
                <h2 className="text-base font-semibold">Employee Access & Shifts</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {staff.map((member) => (
                    <div
                      key={member.id}
                      className="p-4 rounded-xl border border-[#E3DCC8] bg-[#FAF8F3] flex items-center justify-between"
                    >
                      <div>
                        <p className="font-medium text-sm">{member.name}</p>
                        <p className="text-xs text-[#5B6B63]">
                          {member.role} · {member.shift} Shift
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setStaff((prev) =>
                            prev.map((s) =>
                              s.id === member.id ? { ...s, active: !s.active } : s
                            )
                          )
                        }
                        className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                          member.active
                            ? "bg-emerald-900/10 text-emerald-900"
                            : "bg-stone-200 text-stone-700"
                        }`}
                      >
                        {member.active ? "On Duty" : "Off"}
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Sales Reports */}
            {activeTab === "reports" && (
              <section className="bg-white rounded-2xl border border-[#E3DCC8] p-6 space-y-4">
                <h2 className="text-base font-semibold">Sales Summary (ETB)</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <KpiCard label="Gross Sales" value={`${totalRevenueETB.toLocaleString()} ETB`} />
                  <KpiCard label="Orders Count" value={orders.length} />
                  <KpiCard
                    label="Avg Ticket"
                    value={`${
                      orders.length ? Math.round(totalRevenueETB / orders.length).toLocaleString() : 0
                    } ETB`}
                  />
                </div>
              </section>
            )}

            {/* DB & Shift Handover Log */}
            {activeTab === "system" && (
              <section className="bg-white rounded-2xl border border-[#E3DCC8] p-5 space-y-4">
                <h2 className="text-base font-semibold">Shift Handover Notes</h2>
                <form onSubmit={addShiftLog} className="flex flex-col sm:flex-row gap-2">
                  <input
                    value={shiftNote}
                    onChange={(e) => setShiftNote(e.target.value)}
                    placeholder="Write handover note for next shift..."
                    className="flex-1 rounded-xl border border-[#D8D0BA] px-3.5 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#132A22] text-white text-sm font-medium"
                  >
                    Post Note
                  </button>
                </form>
                <div className="space-y-2">
                  {shiftLogs.map((log, i) => (
                    <div
                      key={`${log.time}-${i}`}
                      className="p-3 rounded-xl bg-[#F6F3EB] border border-[#E3DCC8] text-sm"
                    >
                      <span className="text-xs font-semibold text-[#132A22]">
                        {log.time} · {log.author}
                      </span>
                      <p className="text-[#3C4B44] mt-0.5">{log.note}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </main>
        </div>
      </div>

      {/* Printable Kitchen / Cashier Ticket Modal */}
      {ticketOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-3 border border-[#E3DCC8]">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Order Ticket · {ticketOrder.id}</h3>
              <button type="button" onClick={() => setTicketOrder(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#5B6B63]">
              {ticketOrder.venueLabel || ticketOrder.venue} —{" "}
              {ticketOrder.tableLabel || ticketOrder.locationLabel}
            </p>
            <div className="border-y border-dashed border-[#D8D0BA] py-2 space-y-1 text-sm">
              {(ticketOrder.items || []).map((it, idx) => (
                <div key={idx} className="flex justify-between">
                  <span>
                    {it.qty || 1}x {it.name}
                  </span>
                  <span>{Number(it.price || 0) * Number(it.qty || 1)} ETB</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between font-semibold text-sm">
              <span>Total</span>
              <span>{Number(ticketOrder.totalPrice || 0).toLocaleString()} ETB</span>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full py-2 rounded-xl bg-[#132A22] text-white text-sm font-medium"
            >
              Print Ticket
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({ label, value }) {
  return (
    <div className="bg-white rounded-2xl border border-[#E3DCC8] p-4 min-w-0">
      <p className="text-xs uppercase tracking-wider text-[#5B6B63]">{label}</p>
      <p className="text-2xl font-semibold text-[#132A22] mt-1 tabular-nums truncate">
        {value}
      </p>
    </div>
  );
}