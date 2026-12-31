import { useState, useEffect, useCallback } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import MenuPage from "./pages/MenuPage";
import AdminPage from "./pages/AdminPage";

const ORDERS_STORAGE_KEY = "debradamo_orders_v4";
const NOTIFS_STORAGE_KEY = "debradamo_notifications_v4";
const CHANNEL_NAME = "debredamo_live_orders_channel";

const INITIAL_ORDERS = [
  {
    id: 101,
    venue: "room",
    venueLabel: "Room Service",
    tableLabel: "Room 304",
    locationLabel: "Room 304",
    locationType: "Room Service",
    sourceType: "room",
    items: [{ name: "Midnight Club Sandwich & Fries", price: 320, qty: 2 }],
    totalPrice: 640,
    note: "Extra ketchup please",
    guestNote: "Extra ketchup please",
    status: "pending",
    time: "12:15 PM",
  },
];

function loadOrders() {
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return INITIAL_ORDERS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_ORDERS;
  } catch {
    return INITIAL_ORDERS;
  }
}

function saveOrders(list) {
  try {
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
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
    // Ignore BroadcastChannel errors
  }
  window.dispatchEvent(new CustomEvent("debredamo:live-event", { detail: payload }));
}

export default function App() {
  const [orders, setOrders] = useState(loadOrders);

  useEffect(() => {
    saveOrders(orders);
  }, [orders]);

  useEffect(() => {
    const syncOrders = () => setOrders(loadOrders());
    const onStorage = (e) => {
      if (e.key === ORDERS_STORAGE_KEY) syncOrders();
    };

    window.addEventListener("debredamo:live-event", syncOrders);
    window.addEventListener("storage", onStorage);

    let channel = null;
    if ("BroadcastChannel" in window) {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = syncOrders;
    }

    return () => {
      window.removeEventListener("debredamo:live-event", syncOrders);
      window.removeEventListener("storage", onStorage);
      if (channel) channel.close();
    };
  }, []);

  const handleAddOrder = useCallback((newOrder) => {
    const computedTotal =
      typeof newOrder.totalPrice === "number"
        ? newOrder.totalPrice
        : (newOrder.items || []).reduce(
            (sum, item) => sum + Number(item.price || 0) * Number(item.qty || 1),
            0
          );

    const normalized = {
      id: newOrder.id ?? Date.now(),
      venue: newOrder.venue || "restaurant",
      venueLabel: newOrder.venueLabel || newOrder.locationType || "Restaurant",
      tableLabel: newOrder.tableLabel || newOrder.locationLabel || "Table 01",
      locationLabel: newOrder.locationLabel || newOrder.tableLabel || "Table 01",
      locationType: newOrder.locationType || newOrder.venueLabel || "Restaurant",
      sourceType:
        newOrder.sourceType ||
        ((newOrder.tableLabel || "").toLowerCase().includes("room")
          ? "room"
          : "table"),
      items: Array.isArray(newOrder.items) ? newOrder.items : [],
      totalPrice: computedTotal,
      note: newOrder.note ?? newOrder.guestNote ?? "",
      guestNote: newOrder.guestNote ?? newOrder.note ?? "",
      status: newOrder.status || "pending",
      time:
        newOrder.time ||
        new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setOrders((prev) => {
      const next = [normalized, ...prev];
      saveOrders(next);
      return next;
    });

    try {
      const existingNotifs = JSON.parse(
        localStorage.getItem(NOTIFS_STORAGE_KEY) || "[]"
      );
      const summary = normalized.items
        .map((i) => `${i.qty || 1}x ${i.name}`)
        .join(", ");
      const notif = {
        id: `NTF-${Date.now()}`,
        orderId: normalized.id,
        title: `${normalized.venueLabel} QR Order · ${normalized.locationLabel}`,
        message: summary || "New QR order placed",
        targets:
          normalized.venue === "room"
            ? ["Admin", "Reception", "Waiter", "Kitchen"]
            : ["Admin", "Waiter", "Kitchen"],
        read: false,
        time: normalized.time,
      };
      localStorage.setItem(
        NOTIFS_STORAGE_KEY,
        JSON.stringify([notif, ...existingNotifs])
      );
      broadcastEvent({
        type: "NEW_QR_ORDER",
        order: normalized,
        notification: notif,
      });
    } catch {
      broadcastEvent({ type: "NEW_QR_ORDER", order: normalized });
    }
  }, []);

  const handleUpdateOrderStatus = useCallback((orderId, newStatus) => {
    setOrders((prev) => {
      const next = prev.map((o) =>
        o.id === orderId ? { ...o, status: newStatus } : o
      );
      saveOrders(next);
      return next;
    });
    broadcastEvent({ type: "ORDER_DECISION", orderId, status: newStatus });
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={<MenuPage orders={orders} onAddOrder={handleAddOrder} />}
        />
        <Route
          path="/admin"
          element={
            <AdminPage
              orders={orders}
              onUpdateOrderStatus={handleUpdateOrderStatus}
            />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}