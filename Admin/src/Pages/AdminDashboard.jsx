import { useState, useEffect, useCallback, useMemo } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const CHANNEL_NAME = "debredamo_live_orders_channel";

const STORAGE_KEYS = {
  CATEGORIES: "debradamo_categories_v4",
  ITEMS: "debradamo_menu_items_v4",
  ORDERS: "debradamo_orders_v4",
  NOTIFICATIONS: "debradamo_notifications_v4",
  EMPLOYEES: "debradamo_employees_v4",
};

const DEFAULT_CATEGORIES = [
  "Breakfast",
  "Main Dish",
  "Traditional Specials",
  "Beverages",
  "Desserts",
];

const DEFAULT_ITEMS = [
  {
    id: 1,
    name: "Special Chechebsa",
    category: "Breakfast",
    price: 240,
    available: true,
    venues: ["restaurant", "room"],
    description: "Spiced flatbread with berbere, niter kibbeh, and organic honey.",
  },
  {
    id: 2,
    name: "Debredamo Royal Beyaynet",
    category: "Traditional Specials",
    price: 450,
    available: true,
    venues: ["restaurant", "room"],
    description: "Chef's assortment of slow-simmered lentils, shiro, greens, and injera.",
  },
  {
    id: 3,
    name: "Special Beef Tibs Firfir",
    category: "Main Dish",
    price: 520,
    available: true,
    venues: ["restaurant", "room"],
    description: "Sautéed tenderloin strips tossed with spiced injera, rosemary, and awaze.",
  },
  {
    id: 4,
    name: "Ethiopian Macchiato",
    category: "Beverages",
    price: 110,
    available: true,
    venues: ["restaurant", "room", "vip-bar"],
    description: "Single-origin highland espresso layered with velvety steamed milk.",
  },
  {
    id: 5,
    name: "Doro Wat Platter",
    category: "Traditional Specials",
    price: 680,
    available: false,
    venues: ["restaurant", "room"],
    description: "Slow-braised chicken drumstick in rich berbere sauce with boiled egg.",
  },
];

const DEFAULT_ORDERS = [
  {
    id: "ORD-1042",
    sourceType: "table",
    locationLabel: "Table 04",
    guestNote: "Extra injera on the side",
    rejectReason: "",
    status: "Pending",
    handledBy: null,
    time: "12:28 PM",
    items: [
      { name: "Debredamo Royal Beyaynet", qty: 2, price: 450 },
      { name: "Ethiopian Macchiato", qty: 2, price: 110 },
    ],
  },
  {
    id: "ORD-1043",
    sourceType: "room",
    locationLabel: "Room 205",
    guestNote: "Call intercom on arrival",
    rejectReason: "",
    status: "Pending",
    handledBy: null,
    time: "12:31 PM",
    items: [
      { name: "Special Chechebsa", qty: 1, price: 240 },
      { name: "Ethiopian Macchiato", qty: 2, price: 110 },
    ],
  },
];

const DEFAULT_NOTIFICATIONS = [
  {
    id: "NTF-1",
    orderId: "ORD-1042",
    title: "QR Scan Order · Table 04",
    message: "2x Debredamo Royal Beyaynet, 2x Ethiopian Macchiato",
    targets: ["Admin", "Waiter", "Kitchen"],
    read: false,
    time: "12:28 PM",
  },
];

const DEFAULT_EMPLOYEES = [
  { id: "admin", name: "Admin", role: "Administrator", active: true, permissions: "Full System, Menu, Pricing, Staff & Reports" },
  { id: "user1", name: "User 1", role: "Floor Manager", active: true, permissions: "Menu, Active Orders & Daily Reports" },
  { id: "waiter", name: "Waiter", role: "Service Staff", active: true, permissions: "Accept/Reject Table Orders & Update Status" },
  { id: "reception", name: "Reception", role: "Front Desk", active: true, permissions: "Accept/Reject Room QR Orders & Guest Requests" },
  { id: "kitchen", name: "Kitchen", role: "Kitchen & Prep", active: true, permissions: "Accept/Reject Kitchen Tickets & Prep Status" },
  { id: "cashier", name: "Cashier", role: "Billing & POS", active: true, permissions: "Settle Orders, Receipts & Daily Sales" },
];

function safeArray(val) {
  return Array.isArray(val) ? val : [];
}

function loadStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors
  }
}

function broadcastEvent(payload) {
  try {
    if ("BroadcastChannel" in window) {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage(payload);
      ch.close();
    }
  } catch {
    // Ignore channel errors
  }
  window.dispatchEvent(new CustomEvent("debredamo:live-event", { detail: payload }));
}

function subscribeEvents(callback) {
  const onCustom = (e) => callback(e.detail);
  const onStorage = (e) => {
    if (
      e.key === STORAGE_KEYS.ORDERS ||
      e.key === STORAGE_KEYS.NOTIFICATIONS ||
      e.key === STORAGE_KEYS.ITEMS ||
      e.key === STORAGE_KEYS.CATEGORIES
    ) {
      callback({ type: "storage" });
    }
  };

  window.addEventListener("debredamo:live-event", onCustom);
  window.addEventListener("storage", onStorage);

  let channel = null;
  if ("BroadcastChannel" in window) {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (event) => callback(event.data);
  }

  return () => {
    window.removeEventListener("debredamo:live-event", onCustom);
    window.removeEventListener("storage", onStorage);
    if (channel) channel.close();
  };
}

async function apiRequest(path, options = {}) {
  const token =
    localStorage.getItem("companyToken") || localStorage.getItem("staffToken");
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  if (!response.ok) throw new Error(`API ${response.status}`);
  return response.status === 204 ? null : response.json();
}

function normalizeOrder(o) {
  return {
    ...o,
    id: o?.id ?? `ORD-${Date.now()}`,
    locationLabel: o?.locationLabel || o?.tableLabel || "Table 01",
    status: o?.status || "Pending",
    time: o?.time || "",
    items: safeArray(o?.items).map((line) => ({
      name: line?.name || line?.item_name || "Item",
      qty: Number(line?.qty ?? line?.quantity ?? 1) || 1,
      price: Number(line?.price ?? line?.unit_price_etb ?? 0) || 0,
    })),
  };
}

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("menu");
  const [menuViewMode, setMenuViewMode] = useState("grouped"); // "grouped" | "table"
  const [dbStatus, setDbStatus] = useState("syncing");
  const [toast, setToast] = useState("");

  const activeStaff = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("activeStaff") || "null");
    } catch {
      return null;
    }
  }, []);
  const actorLabel = activeStaff?.name || activeStaff?.role || "Admin";

  const [categories, setCategories] = useState(() =>
    loadStorage(STORAGE_KEYS.CATEGORIES, DEFAULT_CATEGORIES)
  );
  const [items, setItems] = useState(() =>
    loadStorage(STORAGE_KEYS.ITEMS, DEFAULT_ITEMS)
  );
  const [orders, setOrders] = useState(() =>
    safeArray(loadStorage(STORAGE_KEYS.ORDERS, DEFAULT_ORDERS)).map(normalizeOrder)
  );
  const [notifications, setNotifications] = useState(() =>
    loadStorage(STORAGE_KEYS.NOTIFICATIONS, DEFAULT_NOTIFICATIONS)
  );
  const [employees, setEmployees] = useState(() =>
    loadStorage(STORAGE_KEYS.EMPLOYEES, DEFAULT_EMPLOYEES)
  );

  // Menu & Category form state
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [dishName, setDishName] = useState("");
  const [dishCategory, setDishCategory] = useState(DEFAULT_CATEGORIES[1]);
  const [dishPrice, setDishPrice] = useState("");
  const [dishVenues, setDishVenues] = useState(["restaurant", "room"]);
  const [dishDescription, setDishDescription] = useState("");
  const [quickPriceId, setQuickPriceId] = useState(null);
  const [quickPriceValue, setQuickPriceValue] = useState("");

  // Orders & Reject state
  const [orderFilter, setOrderFilter] = useState("All");
  const [rejectingOrderId, setRejectingOrderId] = useState(null);
  const [rejectReasonInput, setRejectReasonInput] = useState("");

  // Employee & Secret PIN state
  const [empName, setEmpName] = useState("");
  const [empRole, setEmpRole] = useState("Service Staff");
  const [empPin, setEmpPin] = useState("");
  const [empPermissions, setEmpPermissions] = useState(
    "Accept/Reject Table Orders & Update Status"
  );
  const [resetPinEmpId, setResetPinEmpId] = useState(null);
  const [newSecretPin, setNewSecretPin] = useState("");

  const showNotice = useCallback((msg) => {
    setToast(msg);
    window.clearTimeout(window.__debredamoToastTimer);
    window.__debredamoToastTimer = window.setTimeout(() => setToast(""), 3200);
  }, []);

  const syncFromDatabase = useCallback(async () => {
    setDbStatus("syncing");
    const results = await Promise.allSettled([
      apiRequest("/categories"),
      apiRequest("/menu-items"),
      apiRequest("/orders"),
      apiRequest("/employees"),
      apiRequest("/notifications"),
    ]);

    let anyOk = false;
    const [catRes, itemRes, orderRes, empRes, notifRes] = results;

    if (catRes.status === "fulfilled" && Array.isArray(catRes.value) && catRes.value.length > 0) {
      anyOk = true;
      const mapped = catRes.value.map((c) => (typeof c === "string" ? c : c.name)).filter(Boolean);
      setCategories(mapped);
      saveStorage(STORAGE_KEYS.CATEGORIES, mapped);
    }
    if (itemRes.status === "fulfilled" && Array.isArray(itemRes.value)) {
      anyOk = true;
      setItems(itemRes.value);
      saveStorage(STORAGE_KEYS.ITEMS, itemRes.value);
    }
    if (orderRes.status === "fulfilled" && Array.isArray(orderRes.value)) {
      anyOk = true;
      const normalized = orderRes.value.map(normalizeOrder);
      setOrders(normalized);
      saveStorage(STORAGE_KEYS.ORDERS, normalized);
    }
    if (empRes.status === "fulfilled" && Array.isArray(empRes.value)) {
      anyOk = true;
      const safeEmps = empRes.value.map(({ pin: _hidden, password_hash: _hash, ...rest }) => rest);
      setEmployees(safeEmps);
      saveStorage(STORAGE_KEYS.EMPLOYEES, safeEmps);
    }
    if (notifRes.status === "fulfilled" && Array.isArray(notifRes.value)) {
      anyOk = true;
      setNotifications(notifRes.value);
      saveStorage(STORAGE_KEYS.NOTIFICATIONS, notifRes.value);
    }

    setDbStatus(anyOk ? "connected" : "offline");
  }, []);

  useEffect(() => {
    syncFromDatabase();
  }, [syncFromDatabase]);

  useEffect(() => {
    const unsubscribe = subscribeEvents((payload) => {
      setOrders(safeArray(loadStorage(STORAGE_KEYS.ORDERS, DEFAULT_ORDERS)).map(normalizeOrder));
      setNotifications(safeArray(loadStorage(STORAGE_KEYS.NOTIFICATIONS, DEFAULT_NOTIFICATIONS)));
      if (payload?.type === "NEW_QR_ORDER" && payload.notification) {
        showNotice(`QR Notification: ${payload.notification.title}`);
      }
    });
    return unsubscribe;
  }, [showNotice]);

  useEffect(() => saveStorage(STORAGE_KEYS.CATEGORIES, categories), [categories]);
  useEffect(() => saveStorage(STORAGE_KEYS.ITEMS, items), [items]);
  useEffect(() => saveStorage(STORAGE_KEYS.ORDERS, orders), [orders]);
  useEffect(() => saveStorage(STORAGE_KEYS.NOTIFICATIONS, notifications), [notifications]);
  useEffect(() => saveStorage(STORAGE_KEYS.EMPLOYEES, employees), [employees]);

  const handleSimulateQrScan = async (locationLabel = "Table 07") => {
    const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const isRoom = locationLabel.toLowerCase().includes("room");
    const orderId = `ORD-${Math.floor(1050 + Math.random() * 8900)}`;
    const sampleItems = [
      { name: "Debredamo Royal Beyaynet", qty: 1, price: 450 },
      { name: "Ethiopian Macchiato", qty: 2, price: 110 },
    ];

    const newOrder = normalizeOrder({
      id: orderId,
      sourceType: isRoom ? "room" : "table",
      locationLabel,
      guestNote: "Placed via QR scan",
      rejectReason: "",
      status: "Pending",
      handledBy: null,
      time: nowTime,
      items: sampleItems,
    });

    const newNotif = {
      id: `NTF-${Date.now()}`,
      orderId,
      title: `QR Scan Order · ${locationLabel}`,
      message: sampleItems.map((i) => `${i.qty}x ${i.name}`).join(", "),
      targets: isRoom ? ["Admin", "Reception", "Waiter", "Kitchen"] : ["Admin", "Waiter", "Kitchen"],
      read: false,
      time: nowTime,
    };

    const nextOrders = [newOrder, ...orders];
    const nextNotifs = [newNotif, ...notifications];
    setOrders(nextOrders);
    setNotifications(nextNotifs);
    broadcastEvent({ type: "NEW_QR_ORDER", order: newOrder, notification: newNotif });
    setActiveTab("orders");
    showNotice(`New QR order ${orderId} from ${locationLabel} sent to staff.`);

    try {
      await apiRequest("/orders/qr", {
        method: "POST",
        body: JSON.stringify({ order: newOrder, notification: newNotif }),
      });
      setDbStatus("connected");
    } catch {
      setDbStatus("offline");
    }
  };

  const handleOrderDecision = async (orderId, nextStatus, reason = "") => {
    const updated = orders.map((o) =>
      o.id === orderId
        ? {
            ...o,
            status: nextStatus,
            handledBy: actorLabel,
            rejectReason: nextStatus === "Rejected" ? reason : "",
          }
        : o
    );
    setOrders(updated);
    broadcastEvent({ type: "ORDER_DECISION", orderId, status: nextStatus, actorLabel });
    setRejectingOrderId(null);
    setRejectReasonInput("");
    showNotice(`${orderId} marked as ${nextStatus} by ${actorLabel}.`);

    try {
      await apiRequest(`/orders/${encodeURIComponent(orderId)}/decision`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus, actorName: actorLabel, rejectReason: reason }),
      });
      setDbStatus("connected");
    } catch {
      setDbStatus("offline");
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    if (categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      setNewCategoryName("");
      return;
    }
    setCategories((prev) => [...prev, trimmed]);
    setDishCategory(trimmed);
    setNewCategoryName("");

    try {
      await apiRequest("/categories", { method: "POST", body: JSON.stringify({ name: trimmed }) });
      setDbStatus("connected");
      showNotice(`Category "${trimmed}" saved.`);
    } catch {
      setDbStatus("offline");
      showNotice(`Category "${trimmed}" saved locally.`);
    }
  };

  const handleDeleteCategory = async (catToRemove) => {
    if (categories.length <= 1) return;
    const remaining = categories.filter((c) => c !== catToRemove);
    setCategories(remaining);
    if (selectedCategory === catToRemove) setSelectedCategory("All");
    if (dishCategory === catToRemove) setDishCategory(remaining[0]);
    try {
      await apiRequest(`/categories/${encodeURIComponent(catToRemove)}`, { method: "DELETE" });
      setDbStatus("connected");
    } catch {
      setDbStatus("offline");
    }
  };

  const resetDishForm = () => {
    setEditingId(null);
    setDishName("");
    setDishCategory(categories[0] || "Main Dish");
    setDishPrice("");
    setDishVenues(["restaurant", "room"]);
    setDishDescription("");
  };

  const toggleDishVenue = (venue) => {
    setDishVenues((prev) =>
      prev.includes(venue) ? prev.filter((v) => v !== venue) : [...prev, venue]
    );
  };

  const handleSaveDish = async (e) => {
    e.preventDefault();
    const numericPrice = Number(dishPrice);
    if (!dishName.trim() || Number.isNaN(numericPrice) || numericPrice <= 0) return;

    const venues = dishVenues.length ? dishVenues : ["restaurant", "room"];

    if (editingId !== null) {
      const payload = {
        name: dishName.trim(),
        category: dishCategory,
        price: numericPrice,
        venues,
        description: dishDescription.trim(),
      };
      setItems((prev) => prev.map((item) => (item.id === editingId ? { ...item, ...payload } : item)));
      resetDishForm();
      try {
        await apiRequest(`/menu-items/${editingId}`, { method: "PUT", body: JSON.stringify(payload) });
        setDbStatus("connected");
        showNotice("Menu item updated.");
      } catch {
        setDbStatus("offline");
      }
      return;
    }

    const tempId = Date.now();
    const newDish = {
      id: tempId,
      name: dishName.trim(),
      category: dishCategory,
      price: numericPrice,
      venues,
      description: dishDescription.trim(),
      available: true,
    };
    setItems((prev) => [newDish, ...prev]);
    resetDishForm();

    try {
      const created = await apiRequest("/menu-items", { method: "POST", body: JSON.stringify(newDish) });
      if (created?.id) {
        setItems((prev) => prev.map((item) => (item.id === tempId ? { ...item, id: created.id } : item)));
      }
      setDbStatus("connected");
      showNotice(`"${newDish.name}" added.`);
    } catch {
      setDbStatus("offline");
    }
  };

  const startEditDish = (item) => {
    setEditingId(item.id);
    setDishName(item.name || "");
    setDishCategory(item.category || categories[0] || "Main Dish");
    setDishPrice(String(item.price ?? ""));
    setDishVenues(Array.isArray(item.venues) && item.venues.length ? item.venues : ["restaurant", "room"]);
    setDishDescription(item.description || "");
    setActiveTab("menu");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const saveQuickPrice = async (id) => {
    const parsed = Number(quickPriceValue);
    if (!Number.isNaN(parsed) && parsed > 0) {
      setItems((prev) => prev.map((item) => (item.id === id ? { ...item, price: parsed } : item)));
      try {
        await apiRequest(`/menu-items/${id}`, { method: "PATCH", body: JSON.stringify({ price: parsed }) });
        setDbStatus("connected");
        showNotice("Dish price updated.");
      } catch {
        setDbStatus("offline");
      }
    }
    setQuickPriceId(null);
    setQuickPriceValue("");
  };

  const toggleAvailability = async (id) => {
    const target = items.find((i) => i.id === id);
    if (!target) return;
    const nextAvailable = !target.available;
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, available: nextAvailable } : item)));
    try {
      await apiRequest(`/menu-items/${id}`, { method: "PATCH", body: JSON.stringify({ available: nextAvailable }) });
      setDbStatus("connected");
    } catch {
      setDbStatus("offline");
    }
  };

  const deleteDish = async (id) => {
    if (editingId === id) resetDishForm();
    setItems((prev) => prev.filter((item) => item.id !== id));
    try {
      await apiRequest(`/menu-items/${id}`, { method: "DELETE" });
      setDbStatus("connected");
    } catch {
      setDbStatus("offline");
    }
  };

  const handleAddEmployee = async (e) => {
    e.preventDefault();
    if (!empName.trim() || !/^\d{4,6}$/.test(empPin.trim())) return;
    const tempId = `emp-${Date.now()}`;
    const safeProfile = {
      id: tempId,
      name: empName.trim(),
      role: empRole,
      active: true,
      permissions: empPermissions.trim() || "Standard Staff Access",
    };
    const secretPin = empPin.trim();
    setEmployees((prev) => [...prev, safeProfile]);
    setEmpName("");
    setEmpPin("");
    try {
      await apiRequest("/employees", { method: "POST", body: JSON.stringify({ ...safeProfile, pin: secretPin }) });
      setDbStatus("connected");
      showNotice(`Staff profile "${safeProfile.name}" created.`);
    } catch {
      setDbStatus("offline");
    }
  };

  const handleResetEmployeePin = async (e) => {
    e.preventDefault();
    if (!resetPinEmpId || !/^\d{4,6}$/.test(newSecretPin.trim())) return;
    try {
      await apiRequest(`/employees/${resetPinEmpId}/pin`, {
        method: "PATCH",
        body: JSON.stringify({ pin: newSecretPin.trim() }),
      });
      setDbStatus("connected");
      showNotice("Staff PIN updated.");
    } catch {
      setDbStatus("offline");
    }
    setResetPinEmpId(null);
    setNewSecretPin("");
  };

  const toggleEmployeeActive = async (id) => {
    const target = employees.find((e) => e.id === id);
    if (!target) return;
    const nextActive = !target.active;
    setEmployees((prev) => prev.map((emp) => (emp.id === id ? { ...emp, active: nextActive } : emp)));
    try {
      await apiRequest(`/employees/${id}`, { method: "PATCH", body: JSON.stringify({ active: nextActive }) });
      setDbStatus("connected");
    } catch {
      setDbStatus("offline");
    }
  };

  const deleteEmployee = async (id) => {
    if (id === "admin") return;
    setEmployees((prev) => prev.filter((emp) => emp.id !== id));
    try {
      await apiRequest(`/employees/${id}`, { method: "DELETE" });
      setDbStatus("connected");
    } catch {
      setDbStatus("offline");
    }
  };

  const handleExportCSV = () => {
    const rows = [
      ["Order ID", "Location", "Time", "Status", "Handled By", "Items", "Total (ETB)"],
      ...orders.map((o) => {
        const orderItems = safeArray(o.items);
        const total = orderItems.reduce((s, i) => s + i.price * i.qty, 0);
        const summary = orderItems.map((i) => `${i.qty}x ${i.name}`).join(" | ");
        return [o.id, o.locationLabel, o.time, o.status, o.handledBy || "-", `"${summary}"`, total];
      }),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `debredamo-sales-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const unreadNotifsCount = notifications.filter((n) => !n.read).length;
  const activeOrdersCount = orders.filter((o) => o.status !== "Paid" && o.status !== "Rejected").length;
  const nonRejectedOrders = orders.filter((o) => o.status !== "Rejected");
  const totalSales = nonRejectedOrders.reduce(
    (sum, o) => sum + safeArray(o.items).reduce((s, line) => s + line.price * line.qty, 0),
    0
  );
  const paidSales = orders
    .filter((o) => o.status === "Paid")
    .reduce((sum, o) => sum + safeArray(o.items).reduce((s, line) => s + line.price * line.qty, 0), 0);

  const filteredItems = items.filter((item) => {
    const cat = item?.category || "";
    const name = item?.name || "";
    const matchesCat = selectedCategory === "All" || cat === selectedCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch = !q || name.toLowerCase().includes(q) || cat.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const groupedItems = useMemo(() => {
    const map = new Map();
    for (const c of categories) map.set(c, []);
    for (const item of filteredItems) {
      const cat = item?.category || "Uncategorized";
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat).push(item);
    }
    return Array.from(map.entries());
  }, [categories, filteredItems]);

  const filteredOrders =
    orderFilter === "All" ? orders : orders.filter((o) => o.status === orderFilter);

  const venueChartData = useMemo(() => {
    const counts = { Table: 0, Room: 0 };
    for (const o of nonRejectedOrders) {
      if (o.sourceType === "room" || String(o.locationLabel).toLowerCase().includes("room")) {
        counts.Room += 1;
      } else {
        counts.Table += 1;
      }
    }
    return [
      { venue: "Restaurant Tables", orders: counts.Table },
      { venue: "Room Service", orders: counts.Room },
    ];
  }, [nonRejectedOrders]);

  const revenueCurveData = useMemo(() => {
    const base = totalSales || 1310;
    return [
      { slot: "09h", etb: Math.round(base * 0.15) },
      { slot: "12h", etb: Math.round(base * 0.48) },
      { slot: "15h", etb: Math.round(base * 0.72) },
      { slot: "18h", etb: base },
    ];
  }, [totalSales]);

  const statusBadge = (status) => {
    switch (status) {
      case "Pending": return "bg-amber-100 text-amber-900 border-amber-300";
      case "Accepted":
      case "Paid": return "bg-emerald-100 text-emerald-900 border-emerald-300";
      case "Preparing": return "bg-sky-100 text-sky-900 border-sky-300";
      case "Rejected": return "bg-rose-100 text-rose-900 border-rose-300";
      default: return "bg-slate-100 text-slate-800 border-slate-300";
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#132A22] text-[#E9C98B] border border-[#C89D54]/50 px-4 py-2.5 text-xs sm:text-sm font-semibold shadow-lg">
          {toast}
        </div>
      )}

      {/* Forest Green & Champagne Gold Executive Header */}
      <section className="rounded-2xl bg-[#132A22] text-[#F6F3EB] p-5 sm:p-7 border border-[#244439] shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="rounded-full bg-[#C89D54]/20 border border-[#C89D54]/40 px-3 py-0.5 text-xs font-semibold text-[#E9C98B]">
                Debredamo Hotel · Command Center
              </span>
              <button
                type="button"
                onClick={syncFromDatabase}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-semibold border transition cursor-pointer ${
                  dbStatus === "connected"
                    ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-200"
                    : "bg-amber-500/15 border-amber-400/40 text-amber-200"
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${dbStatus === "connected" ? "bg-emerald-400" : "bg-amber-300"}`} />
                {dbStatus === "connected" ? "PostgreSQL Connected" : dbStatus === "syncing" ? "Syncing DB..." : "Local Cache · Retry DB"}
              </button>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              Hospitality Operations Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-[#C7D4CE] mt-1">
              Manage categories, dishes, ETB prices, QR orders, staff PINs, and sales graphs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
                setActiveTab("orders");
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#C89D54] px-4 py-2.5 text-xs sm:text-sm font-bold text-[#132A22] hover:bg-[#d6ae68] cursor-pointer"
            >
              Orders ({activeOrdersCount})
              {unreadNotifsCount > 0 && (
                <span className="rounded-full bg-[#132A22] text-[#F6F3EB] px-2 py-0.5 text-[11px]">
                  {unreadNotifsCount} NEW QR
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleSimulateQrScan("Table 07")}
              className="rounded-xl border border-[#C89D54]/50 bg-[#1B3A2F] px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-[#F6F3EB] hover:bg-[#234a3c] cursor-pointer"
            >
              + Test QR Scan
            </button>
            <button
              type="button"
              onClick={handleExportCSV}
              className="rounded-xl border border-white/15 bg-[#0E2019] px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-[#E8E2D5] hover:bg-white/10 cursor-pointer"
            >
              Export CSV
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 mt-6">
          <div className="rounded-xl bg-[#0E2019] border border-white/10 p-4 min-w-0">
            <p className="text-[11px] uppercase tracking-wider text-[#9FB3A9]">Today&apos;s Revenue</p>
            <p className="text-2xl font-bold text-[#E9C98B] mt-1 tabular-nums truncate">
              {totalSales.toLocaleString()} <span className="text-xs font-semibold">ETB</span>
            </p>
          </div>
          <div className="rounded-xl bg-[#0E2019] border border-white/10 p-4 min-w-0">
            <p className="text-[11px] uppercase tracking-wider text-[#9FB3A9]">Active Orders</p>
            <p className="text-2xl font-bold text-white mt-1 tabular-nums">{activeOrdersCount}</p>
          </div>
          <div className="rounded-xl bg-[#0E2019] border border-white/10 p-4 min-w-0">
            <p className="text-[11px] uppercase tracking-wider text-[#9FB3A9]">Available Dishes</p>
            <p className="text-2xl font-bold text-emerald-300 mt-1 tabular-nums">
              {items.filter((i) => i.available !== false).length} <span className="text-sm text-[#9FB3A9]">/ {items.length}</span>
            </p>
          </div>
          <div className="rounded-xl bg-[#0E2019] border border-white/10 p-4 min-w-0">
            <p className="text-[11px] uppercase tracking-wider text-[#9FB3A9]">Active Staff</p>
            <p className="text-2xl font-bold text-white mt-1 tabular-nums">
              {employees.filter((e) => e.active !== false).length}
            </p>
          </div>
        </div>
      </section>

      {/* Section Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: "menu", label: "Menu & Categories", count: items.length },
          { id: "orders", label: "Active Orders", count: activeOrdersCount },
          { id: "employees", label: "Employee Access", count: employees.length },
          { id: "reports", label: "Sales & Graphs", count: null },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold border transition cursor-pointer ${
              activeTab === t.id
                ? "bg-[#132A22] text-[#E9C98B] border-[#132A22]"
                : "bg-white text-[#132A22] border-[#E3DCC8] hover:bg-[#FAF8F3]"
            }`}
          >
            <span>{t.label}</span>
            {t.count !== null && (
              <span className="rounded-full bg-[#C89D54]/20 px-2 py-0.5 text-xs tabular-nums">
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* MENU & CATEGORIES */}
      {activeTab === "menu" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <form onSubmit={handleAddCategory} className="bg-white rounded-2xl border border-[#E3DCC8] p-5 space-y-3">
              <h2 className="text-base font-bold text-[#132A22]">Menu Categories</h2>
              <div className="flex gap-2">
                <input
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="New category (e.g. Fasting)"
                  className="flex-1 rounded-xl border border-[#D8D0BA] px-3.5 py-2 text-sm"
                />
                <button type="submit" className="rounded-xl bg-[#132A22] px-4 py-2 text-sm font-semibold text-white">
                  + Add
                </button>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {categories.map((cat) => (
                  <span key={cat} className="inline-flex items-center gap-1.5 rounded-full bg-[#F6F3EB] border border-[#E3DCC8] px-3 py-1 text-xs font-medium">
                    {cat}
                    {categories.length > 1 && (
                      <button type="button" onClick={() => handleDeleteCategory(cat)} className="text-rose-700 font-bold">
                        ×
                      </button>
                    )}
                  </span>
                ))}
              </div>
            </form>

            <form onSubmit={handleSaveDish} className="lg:col-span-2 bg-white rounded-2xl border border-[#E3DCC8] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#132A22]">
                  {editingId !== null ? "Edit Dish / Beverage" : "Add New Dish / Beverage"}
                </h2>
                {editingId !== null && (
                  <button type="button" onClick={resetDishForm} className="text-xs font-semibold text-rose-700">
                    Cancel Edit
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  required
                  value={dishName}
                  onChange={(e) => setDishName(e.target.value)}
                  placeholder="e.g. Kitfo Special"
                  className="rounded-xl border border-[#D8D0BA] px-3.5 py-2 text-sm"
                />
                <select
                  value={dishCategory}
                  onChange={(e) => setDishCategory(e.target.value)}
                  className="rounded-xl border border-[#D8D0BA] px-3.5 py-2 text-sm bg-white"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
                <input
                  required
                  type="number"
                  min="1"
                  value={dishPrice}
                  onChange={(e) => setDishPrice(e.target.value)}
                  placeholder="Price (ETB)"
                  className="rounded-xl border border-[#D8D0BA] px-3.5 py-2 text-sm"
                />
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#3C4B44]">
                {["restaurant", "room", "vip-bar"].map((v) => (
                  <label key={v} className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={dishVenues.includes(v)}
                      onChange={() => toggleDishVenue(v)}
                    />
                    {v}
                  </label>
                ))}
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  value={dishDescription}
                  onChange={(e) => setDishDescription(e.target.value)}
                  placeholder="Description"
                  className="flex-1 rounded-xl border border-[#D8D0BA] px-3.5 py-2 text-sm"
                />
                <button type="submit" className="rounded-xl bg-[#C89D54] px-5 py-2 text-sm font-bold text-[#132A22]">
                  {editingId !== null ? "Save Changes" : "Add Dish"}
                </button>
              </div>
            </form>
          </div>

          {/* Filter + View Toggle */}
          <div className="bg-white rounded-2xl border border-[#E3DCC8] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {["All", ...categories].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold border cursor-pointer ${
                      selectedCategory === cat
                        ? "bg-[#132A22] text-white border-[#132A22]"
                        : "bg-[#FAF8F3] text-[#132A22] border-[#E3DCC8]"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search dishes..."
                  className="rounded-xl border border-[#D8D0BA] px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => setMenuViewMode((m) => (m === "grouped" ? "table" : "grouped"))}
                  className="rounded-xl border border-[#132A22]/20 px-3 py-1.5 text-xs font-semibold"
                >
                  {menuViewMode === "grouped" ? "Table View" : "By Category"}
                </button>
              </div>
            </div>

            {menuViewMode === "grouped" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {groupedItems.map(([cat, catItems]) => (
                  <div key={cat} className="rounded-2xl border border-[#E3DCC8] overflow-hidden">
                    <div className="px-4 py-2.5 bg-[#132A22] text-[#F6F3EB] flex items-center justify-between">
                      <span className="text-sm font-semibold">{cat}</span>
                      <span className="text-xs text-[#E9C98B] tabular-nums">{catItems.length} items</span>
                    </div>
                    {catItems.length === 0 ? (
                      <p className="p-4 text-xs text-[#5B6B63]">No dishes in this category.</p>
                    ) : (
                      <ul className="divide-y divide-[#EFEADF]">
                        {catItems.map((item) => (
                          <li key={item.id} className="px-4 py-3 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold truncate">{item.name}</p>
                              <p className="text-xs text-[#5B6B63]">
                                {Number(item.price || 0).toLocaleString()} ETB
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => toggleAvailability(item.id)}
                                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                  item.available !== false ? "bg-emerald-100 text-emerald-900" : "bg-rose-100 text-rose-900"
                                }`}
                              >
                                {item.available !== false ? "Available" : "Sold Out"}
                              </button>
                              <button
                                type="button"
                                onClick={() => startEditDish(item)}
                                className="rounded-lg border border-[#E3DCC8] px-2.5 py-1 text-xs font-semibold"
                              >
                                Edit
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="border-b border-[#E3DCC8] text-xs uppercase text-[#5B6B63]">
                    <tr>
                      <th className="py-2.5 pr-4">Dish</th>
                      <th className="py-2.5 pr-4">Category</th>
                      <th className="py-2.5 pr-4">Price (ETB)</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEADF]">
                    {filteredItems.map((item) => (
                      <tr key={item.id}>
                        <td className="py-3 pr-4 font-semibold">{item.name}</td>
                        <td className="py-3 pr-4 text-[#5B6B63]">{item.category}</td>
                        <td className="py-3 pr-4 tabular-nums">
                          {quickPriceId === item.id ? (
                            <div className="inline-flex items-center gap-1">
                              <input
                                type="number"
                                value={quickPriceValue}
                                onChange={(e) => setQuickPriceValue(e.target.value)}
                                className="w-20 rounded border px-2 py-1 text-xs"
                              />
                              <button type="button" onClick={() => saveQuickPrice(item.id)} className="text-xs font-bold text-emerald-800">
                                OK
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setQuickPriceId(item.id);
                                setQuickPriceValue(String(item.price));
                              }}
                              className="underline decoration-dotted"
                            >
                              {Number(item.price || 0).toLocaleString()} ETB
                            </button>
                          )}
                        </td>
                        <td className="py-3 pr-4">
                          <button
                            type="button"
                            onClick={() => toggleAvailability(item.id)}
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                              item.available !== false ? "bg-emerald-100 text-emerald-900" : "bg-rose-100 text-rose-900"
                            }`}
                          >
                            {item.available !== false ? "Available" : "Sold Out"}
                          </button>
                        </td>
                        <td className="py-3 text-right space-x-2 whitespace-nowrap">
                          <button type="button" onClick={() => startEditDish(item)} className="rounded-lg border px-2.5 py-1 text-xs">
                            Edit
                          </button>
                          <button type="button" onClick={() => deleteDish(item.id)} className="rounded-lg border border-rose-200 text-rose-700 px-2.5 py-1 text-xs">
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ORDERS */}
      {activeTab === "orders" && (
        <div className="bg-white rounded-2xl border border-[#E3DCC8] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold">Live Guest Orders</h2>
            <div className="flex flex-wrap gap-1.5">
              {["All", "Pending", "Accepted", "Preparing", "Paid", "Rejected"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setOrderFilter(st)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold border ${
                    orderFilter === st ? "bg-[#132A22] text-white" : "bg-[#FAF8F3] border-[#E3DCC8]"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {filteredOrders.map((o) => {
              const orderItems = safeArray(o.items);
              const total = orderItems.reduce((s, i) => s + i.price * i.qty, 0);
              return (
                <div key={o.id} className="rounded-xl border border-[#E3DCC8] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold">{o.id}</span>
                      <span className="text-xs text-[#5B6B63]">{o.locationLabel} · {o.time}</span>
                      <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusBadge(o.status)}`}>
                        {o.status}
                      </span>
                    </div>
                    <p className="text-sm text-[#3C4B44]">
                      {orderItems.map((i) => `${i.qty}x ${i.name}`).join(", ")} —{" "}
                      <span className="font-semibold">{total.toLocaleString()} ETB</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {o.status === "Pending" && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleOrderDecision(o.id, "Accepted")}
                          className="rounded-xl bg-[#132A22] text-white px-3 py-1.5 text-xs font-semibold"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRejectingOrderId(o.id);
                            setRejectReasonInput("");
                          }}
                          className="rounded-xl border border-rose-300 text-rose-700 px-3 py-1.5 text-xs font-semibold"
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {o.status === "Accepted" && (
                      <button
                        type="button"
                        onClick={() => handleOrderDecision(o.id, "Preparing")}
                        className="rounded-xl bg-sky-700 text-white px-3 py-1.5 text-xs font-semibold"
                      >
                        Start Prep
                      </button>
                    )}
                    {o.status !== "Paid" && o.status !== "Rejected" && (
                      <button
                        type="button"
                        onClick={() => handleOrderDecision(o.id, "Paid")}
                        className="rounded-xl bg-[#C89D54] text-[#132A22] px-3 py-1.5 text-xs font-bold"
                      >
                        Mark Paid
                      </button>
                    )}
                  </div>

                  {rejectingOrderId === o.id && (
                    <div className="w-full flex gap-2 pt-2">
                      <input
                        value={rejectReasonInput}
                        onChange={(e) => setRejectReasonInput(e.target.value)}
                        placeholder="Rejection reason..."
                        className="flex-1 rounded-xl border px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleOrderDecision(o.id, "Rejected", rejectReasonInput)}
                        className="rounded-xl bg-rose-700 text-white px-3 py-1.5 text-xs font-semibold"
                      >
                        Confirm Reject
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* EMPLOYEES & HIDDEN PIN */}
      {activeTab === "employees" && (
        <div className="bg-white rounded-2xl border border-[#E3DCC8] p-5 space-y-5">
          <form onSubmit={handleAddEmployee} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-[#FAF8F3] p-4 rounded-xl border border-[#E3DCC8]">
            <input
              required
              value={empName}
              onChange={(e) => setEmpName(e.target.value)}
              placeholder="Staff name"
              className="rounded-xl border px-3 py-2 text-sm bg-white"
            />
            <select
              value={empRole}
              onChange={(e) => setEmpRole(e.target.value)}
              className="rounded-xl border px-3 py-2 text-sm bg-white"
            >
              <option value="Administrator">Administrator</option>
              <option value="Floor Manager">Floor Manager</option>
              <option value="Service Staff">Service Staff</option>
              <option value="Front Desk">Front Desk</option>
              <option value="Kitchen & Prep">Kitchen & Prep</option>
              <option value="Billing & POS">Billing & POS</option>
            </select>
            <input
              required
              type="password"
              inputMode="numeric"
              pattern="\d{4,6}"
              value={empPin}
              onChange={(e) => setEmpPin(e.target.value)}
              placeholder="4-6 digit PIN"
              className="rounded-xl border px-3 py-2 text-sm bg-white"
            />
            <input
              value={empPermissions}
              onChange={(e) => setEmpPermissions(e.target.value)}
              placeholder="Permissions"
              className="rounded-xl border px-3 py-2 text-sm bg-white"
            />
            <button type="submit" className="rounded-xl bg-[#132A22] text-white text-sm font-semibold">
              + Add Staff
            </button>
          </form>

          {resetPinEmpId && (
            <form onSubmit={handleResetEmployeePin} className="flex flex-wrap items-center gap-2 bg-amber-50 border border-amber-200 p-3 rounded-xl">
              <span className="text-xs font-semibold">Reset PIN for {resetPinEmpId}:</span>
              <input
                required
                type="password"
                inputMode="numeric"
                pattern="\d{4,6}"
                value={newSecretPin}
                onChange={(e) => setNewSecretPin(e.target.value)}
                placeholder="New 4-6 digit PIN"
                className="rounded-lg border px-3 py-1.5 text-xs bg-white"
              />
              <button type="submit" className="rounded-lg bg-[#132A22] text-white px-3 py-1.5 text-xs font-semibold">
                Save PIN
              </button>
              <button type="button" onClick={() => setResetPinEmpId(null)} className="text-xs text-[#5B6B63]">
                Cancel
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {employees.map((emp) => (
              <div key={emp.id} className="rounded-xl border border-[#E3DCC8] p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-sm">{emp.name} · <span className="text-[#5B6B63]">{emp.role}</span></p>
                  <p className="text-xs text-[#5B6B63]">{emp.permissions}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleEmployeeActive(emp.id)}
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                      emp.active !== false ? "bg-emerald-100 text-emerald-900" : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {emp.active !== false ? "Active" : "Disabled"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setResetPinEmpId(emp.id);
                      setNewSecretPin("");
                    }}
                    className="rounded-lg border px-2.5 py-1 text-xs"
                  >
                    Reset PIN
                  </button>
                  {emp.id !== "admin" && (
                    <button
                      type="button"
                      onClick={() => deleteEmployee(emp.id)}
                      className="rounded-lg border border-rose-200 text-rose-700 px-2.5 py-1 text-xs"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SALES & GRAPHS */}
      {activeTab === "reports" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-[#E3DCC8] p-5">
              <h3 className="text-sm font-bold mb-1">Revenue Curve (ETB)</h3>
              <p className="text-xs text-[#5B6B63] mb-4">Paid sales: {paidSales.toLocaleString()} ETB</p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={revenueCurveData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ECE6D8" />
                    <XAxis dataKey="slot" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip />
                    <Area type="monotone" dataKey="etb" stroke="#132A22" fill="#C89D54" fillOpacity={0.3} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E3DCC8] p-5">
              <h3 className="text-sm font-bold mb-1">Orders by Venue</h3>
              <p className="text-xs text-[#5B6B63] mb-4">Tables vs. room service</p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={venueChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ECE6D8" />
                    <XAxis dataKey="venue" fontSize={12} />
                    <YAxis allowDecimals={false} fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="orders" fill="#132A22" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}