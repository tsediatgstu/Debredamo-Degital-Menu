const ORDERS_KEY = "debradamo_orders_v4";
const NOTIFS_KEY = "debradamo_notifications_v4";
const CHANNEL_NAME = "debredamo_live_orders_channel";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export const INITIAL_ORDERS = [
  {
    id: "ORD-1042",
    sourceType: "table", // "table" | "room"
    locationLabel: "Table 04",
    guestNote: "Extra injera on the side",
    rejectReason: "",
    status: "Pending", // "Pending" | "Accepted" | "Preparing" | "Served" | "Paid" | "Rejected"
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
  {
    id: "ORD-1041",
    sourceType: "table",
    locationLabel: "VIP Lounge 2",
    guestNote: "Mild spice level",
    rejectReason: "",
    status: "Preparing",
    handledBy: "Waiter",
    time: "12:19 PM",
    items: [
      { name: "Special Beef Tibs Firfir", qty: 2, price: 520 },
    ],
  },
  {
    id: "ORD-1039",
    sourceType: "table",
    locationLabel: "Table 02",
    guestNote: "",
    rejectReason: "",
    status: "Paid",
    handledBy: "Cashier",
    time: "11:42 AM",
    items: [
      { name: "Debredamo Royal Beyaynet", qty: 3, price: 450 },
      { name: "Ethiopian Macchiato", qty: 3, price: 110 },
    ],
  },
];

export const INITIAL_NOTIFICATIONS = [
  {
    id: "NTF-1",
    orderId: "ORD-1042",
    title: "New QR Order · Table 04",
    message: "2x Debredamo Royal Beyaynet, 2x Ethiopian Macchiato",
    targets: ["Admin", "Waiter", "Kitchen"],
    read: false,
    time: "12:28 PM",
  },
  {
    id: "NTF-2",
    orderId: "ORD-1043",
    title: "New Room QR Order · Room 205",
    message: "1x Special Chechebsa, 2x Ethiopian Macchiato",
    targets: ["Admin", "Reception", "Waiter", "Kitchen"],
    read: false,
    time: "12:31 PM",
  },
];

export function readOrders() {
  try {
    const raw = localStorage.getItem(ORDERS_KEY);
    return raw ? JSON.parse(raw) : INITIAL_ORDERS;
  } catch {
    return INITIAL_ORDERS;
  }
}

export function writeOrders(orders) {
  try {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  } catch {
    // Ignore storage errors
  }
}

export function readNotifications() {
  try {
    const raw = localStorage.getItem(NOTIFS_KEY);
    return raw ? JSON.parse(raw) : INITIAL_NOTIFICATIONS;
  } catch {
    return INITIAL_NOTIFICATIONS;
  }
}

export function writeNotifications(notifications) {
  try {
    localStorage.setItem(NOTIFS_KEY, JSON.stringify(notifications));
  } catch {
    // Ignore storage errors
  }
}

export function broadcastOrderEvent(payload) {
  try {
    if ("BroadcastChannel" in window) {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage(payload);
      ch.close();
    }
  } catch {
    // Ignore channel errors
  }
  window.dispatchEvent(new CustomEvent("debredamo:order-event", { detail: payload }));
}

export function subscribeOrderEvents(callback) {
  const onCustom = (e) => callback(e.detail);
  const onStorage = (e) => {
    if (e.key === ORDERS_KEY || e.key === NOTIFS_KEY) {
      callback({ type: "storage" });
    }
  };

  window.addEventListener("debredamo:order-event", onCustom);
  window.addEventListener("storage", onStorage);

  let channel = null;
  if ("BroadcastChannel" in window) {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (event) => callback(event.data);
  }

  return () => {
    window.removeEventListener("debredamo:order-event", onCustom);
    window.removeEventListener("storage", onStorage);
    if (channel) channel.close();
  };
}

/**
 * Call this when a customer scans a QR code and submits an order
 * from the client menu app.
 */
export async function submitCustomerQrOrder({
  locationLabel = "Table 01",
  sourceType = "table",
  guestNote = "",
  items = [],
}) {
  const nowTime = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  const orderId = `ORD-${Math.floor(1050 + Math.random() * 8900)}`;
  const isRoom =
    sourceType === "room" || locationLabel.toLowerCase().includes("room");

  const newOrder = {
    id: orderId,
    sourceType: isRoom ? "room" : "table",
    locationLabel,
    guestNote,
    rejectReason: "",
    status: "Pending",
    handledBy: null,
    time: nowTime,
    items,
  };

  const currentOrders = readOrders();
  const nextOrders = [newOrder, ...currentOrders];
  writeOrders(nextOrders);

  const summary = items.map((i) => `${i.qty}x ${i.name}`).join(", ");
  const newNotif = {
    id: `NTF-${Date.now()}`,
    orderId,
    title: `QR Scan Order · ${locationLabel}`,
    message: summary || "New guest order placed via QR code",
    targets: isRoom
      ? ["Admin", "Reception", "Waiter", "Kitchen"]
      : ["Admin", "Waiter", "Kitchen"],
    read: false,
    time: nowTime,
  };

  const nextNotifs = [newNotif, ...readNotifications()];
  writeNotifications(nextNotifs);

  broadcastOrderEvent({ type: "NEW_QR_ORDER", order: newOrder, notification: newNotif });

  try {
    await fetch(`${API_URL}/orders/qr`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order: newOrder, notification: newNotif }),
    });
  } catch {
    // Backend optional until running
  }

  return newOrder;
}

export async function pushOrderDecision({ orderId, status, actorName, rejectReason = "" }) {
  const currentOrders = readOrders();
  const updatedOrders = currentOrders.map((o) =>
    o.id === orderId
      ? {
          ...o,
          status,
          handledBy: actorName || o.handledBy,
          rejectReason: status === "Rejected" ? rejectReason : "",
        }
      : o
  );
  writeOrders(updatedOrders);

  const nowTime = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  const decisionNotif = {
    id: `NTF-${Date.now()}`,
    orderId,
    title: `Order ${orderId} · ${status}`,
    message:
      status === "Rejected"
        ? `Rejected by ${actorName}${rejectReason ? `: ${rejectReason}` : ""}`
        : `Updated to ${status} by ${actorName}`,
    targets: ["Admin", "Reception", "Waiter", "Kitchen"],
    read: false,
    time: nowTime,
  };
  const updatedNotifs = [decisionNotif, ...readNotifications()];
  writeNotifications(updatedNotifs);

  broadcastOrderEvent({
    type: "ORDER_DECISION",
    orderId,
    status,
    actorName,
    notification: decisionNotif,
  });

  try {
    const token =
      localStorage.getItem("companyToken") || localStorage.getItem("staffToken");
    await fetch(`${API_URL}/orders/${encodeURIComponent(orderId)}/decision`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ status, actorName, rejectReason }),
    });
  } catch {
    // Backend optional until running
  }

  return updatedOrders;
}