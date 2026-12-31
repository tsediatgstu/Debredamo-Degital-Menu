import { useState, useEffect, useCallback } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const CHANNEL_NAME = "debredamo_live_orders_channel";
const ORDERS_KEY = "debradamo_orders_v4";
const NOTIFS_KEY = "debradamo_notifications_v4";

const SEED_ORDERS = [
  {
    id: "ORD-1042",
    sourceType: "table",
    locationLabel: "Table 04",
    guestNote: "Extra injera on the side",
    rejectReason: "",
    paymentMethod: null,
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
    paymentMethod: null,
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
    guestNote: "Served and awaiting bill settlement",
    rejectReason: "",
    paymentMethod: null,
    status: "Served",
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
    paymentMethod: "TeleBirr",
    status: "Paid",
    handledBy: "Cashier",
    time: "11:42 AM",
    items: [
      { name: "Debredamo Royal Beyaynet", qty: 3, price: 450 },
      { name: "Ethiopian Macchiato", qty: 3, price: 110 },
    ],
  },
];

const SEED_NOTIFS = [
  {
    id: "NTF-1",
    orderId: "ORD-1042",
    title: "QR Scan Order · Table 04",
    message: "2x Debredamo Royal Beyaynet, 2x Ethiopian Macchiato",
    read: false,
    time: "12:28 PM",
  },
  {
    id: "NTF-2",
    orderId: "ORD-1043",
    title: "Room QR Order · Room 205",
    message: "1x Special Chechebsa, 2x Ethiopian Macchiato",
    read: false,
    time: "12:31 PM",
  },
];

const ROLE_CONFIG = {
  cashier: {
    badge: "Cashier & POS Terminal",
    title: "Cashier Billing & Settlement",
    subtitle: "Review served & active bills, collect payments, and track settled revenue.",
  },
  waiter: {
    badge: "Waiter Floor Station",
    title: "Waiter Table QR Orders",
    subtitle: "Receive table QR scans, accept or reject orders, and deliver served dishes.",
  },
  reception: {
    badge: "Reception & Concierge",
    title: "Reception Room & Guest Orders",
    subtitle: "Manage room QR orders, coordinate guest notes, and accept or reject requests.",
  },
  kitchen: {
    badge: "Kitchen Display Station",
    title: "Kitchen Preparation Queue",
    subtitle: "Accept or reject incoming tickets, cook items, and mark orders ready.",
  },
};

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // Ignore storage errors
  }
}

function broadcast(payload) {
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

export default function RoleWorkspacePage({ roleMode = "waiter" }) {
  const cfg = ROLE_CONFIG[roleMode] || ROLE_CONFIG.waiter;
  const activeStaff = (() => {
    try {
      return JSON.parse(localStorage.getItem("activeStaff") || "null");
    } catch {
      return null;
    }
  })();
  const actorName = activeStaff?.name || cfg.badge;

  const [orders, setOrders] = useState(() => readJson(ORDERS_KEY, SEED_ORDERS));
  const [notifications, setNotifications] = useState(() =>
    readJson(NOTIFS_KEY, SEED_NOTIFS)
  );
  const [filter, setFilter] = useState(roleMode === "cashier" ? "Unpaid" : "All");
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [toast, setToast] = useState("");

  const notify = useCallback((msg) => {
    setToast(msg);
    window.clearTimeout(window.__roleToast);
    window.__roleToast = window.setTimeout(() => setToast(""), 3000);
  }, []);

  const refreshFromStorageAndApi = useCallback(async () => {
    setOrders(readJson(ORDERS_KEY, SEED_ORDERS));
    setNotifications(readJson(NOTIFS_KEY, SEED_NOTIFS));
    try {
      const token =
        localStorage.getItem("companyToken") || localStorage.getItem("staffToken");
      const res = await fetch(`${API_URL}/orders`, {
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setOrders(data);
          writeJson(ORDERS_KEY, data);
        }
      }
    } catch {
      // Offline/local fallback active
    }
  }, []);

  useEffect(() => {
    refreshFromStorageAndApi();
    const onCustom = (e) => {
      refreshFromStorageAndApi();
      if (e.detail?.type === "NEW_QR_ORDER" && e.detail.notification) {
        notify(`New QR Order: ${e.detail.notification.title}`);
      }
    };
    const onStorage = (e) => {
      if (e.key === ORDERS_KEY || e.key === NOTIFS_KEY) {
        refreshFromStorageAndApi();
      }
    };
    window.addEventListener("debredamo:live-event", onCustom);
    window.addEventListener("storage", onStorage);

    let ch = null;
    if ("BroadcastChannel" in window) {
      ch = new BroadcastChannel(CHANNEL_NAME);
      ch.onmessage = onCustom;
    }

    return () => {
      window.removeEventListener("debredamo:live-event", onCustom);
      window.removeEventListener("storage", onStorage);
      if (ch) ch.close();
    };
  }, [refreshFromStorageAndApi, notify]);

  const applyOrderAction = async (orderId, nextStatus, extra = {}) => {
    const updated = orders.map((o) =>
      o.id === orderId
        ? {
            ...o,
            status: nextStatus,
            handledBy: actorName,
            rejectReason: nextStatus === "Rejected" ? extra.rejectReason || "Rejected" : "",
            paymentMethod:
              nextStatus === "Paid"
                ? extra.paymentMethod || paymentMethod
                : o.paymentMethod,
          }
        : o
    );
    setOrders(updated);
    writeJson(ORDERS_KEY, updated);

    const nextNotifs = [
      {
        id: `NTF-${Date.now()}`,
        orderId,
        title: `${orderId} · ${nextStatus}`,
        message: `Updated by ${actorName}`,
        read: false,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
      ...notifications,
    ];
    setNotifications(nextNotifs);
    writeJson(NOTIFS_KEY, nextNotifs);
    broadcast({ type: "ORDER_DECISION", orderId, status: nextStatus, actorName });

    setRejectingId(null);
    setRejectReason("");
    notify(`${orderId} → ${nextStatus}`);

    try {
      const token =
        localStorage.getItem("companyToken") || localStorage.getItem("staffToken");
      await fetch(`${API_URL}/orders/${encodeURIComponent(orderId)}/decision`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          status: nextStatus,
          actorName,
          ...extra,
        }),
      });
    } catch {
      // Optional backend
    }
  };

  const roleScopedOrders =
    roleMode === "reception"
      ? orders.filter(
          (o) =>
            o.sourceType === "room" ||
            o.locationLabel.toLowerCase().includes("room") ||
            o.status === "Pending"
        )
      : orders;

  const visibleOrders = roleScopedOrders.filter((o) => {
    if (filter === "All") return true;
    if (filter === "Unpaid") return o.status !== "Paid" && o.status !== "Rejected";
    return o.status === filter;
  });

  const paidTotal = orders
    .filter((o) => o.status === "Paid")
    .reduce(
      (sum, o) => sum + o.items.reduce((s, i) => s + i.price * i.qty, 0),
      0
    );

  const filterOptions =
    roleMode === "cashier"
      ? ["Unpaid", "Served", "Paid", "All"]
      : ["All", "Pending", "Accepted", "Preparing", "Served", "Paid", "Rejected"];

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-slate-900 text-amber-300 border border-amber-500/40 px-4 py-2.5 text-xs sm:text-sm font-semibold shadow-lg">
          {toast}
        </div>
      )}

      {/* Role Banner */}
      <section className="rounded-2xl bg-slate-900 text-white p-5 sm:p-7 border border-slate-800 shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="inline-block rounded-full bg-amber-500/20 border border-amber-400/30 px-3 py-0.5 text-xs font-semibold text-amber-300 mb-2">
            {cfg.badge}
          </span>
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold">{cfg.title}</h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">{cfg.subtitle}</p>
        </div>

        {roleMode === "cashier" ? (
          <div className="rounded-xl bg-slate-800 border border-amber-500/30 px-4 py-3 text-right">
            <span className="text-xs text-slate-400 block">Settled Cash/POS Today</span>
            <span className="text-xl sm:text-2xl font-extrabold text-amber-400">
              {paidTotal.toLocaleString()} ETB
            </span>
          </div>
        ) : (
          <div className="rounded-xl bg-slate-800 border border-slate-700 px-4 py-3 text-xs text-slate-300">
            <strong className="text-amber-300 block mb-0.5">
              Live QR Alerts ({notifications.filter((n) => !n.read).length} unread)
            </strong>
            {notifications[0]?.title || "Listening for QR orders..."}
          </div>
        )}
      </section>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {filterOptions.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => setFilter(opt)}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition cursor-pointer ${
              filter === opt
                ? "bg-slate-900 text-amber-400"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
            }`}
          >
            {opt}
          </button>
        ))}
      </div>

      {/* Role Order Cards */}
      <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleOrders.map((order) => {
          const total = order.items.reduce((s, i) => s + i.price * i.qty, 0);
          return (
            <li
              key={order.id}
              className="rounded-2xl bg-white p-5 border border-slate-200 shadow-xs flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <span className="text-xs font-bold text-amber-700">
                      {order.id} · {order.locationLabel} · {order.time}
                    </span>
                    <h2 className="text-lg font-extrabold text-slate-900 mt-0.5">
                      {order.locationLabel}
                    </h2>
                    {order.handledBy && (
                      <p className="text-xs text-slate-500">
                        Last action: <strong>{order.handledBy}</strong>
                        {order.paymentMethod ? ` (${order.paymentMethod})` : ""}
                      </p>
                    )}
                  </div>

                  <span className="rounded-full bg-amber-100 text-amber-900 border border-amber-300 px-3 py-1 text-xs font-bold">
                    {order.status}
                  </span>
                </div>

                <ul className="mt-3 space-y-1.5 text-sm">
                  {order.items.map((line, i) => (
                    <li key={i} className="flex justify-between text-slate-700">
                      <span>
                        <strong>{line.qty}×</strong> {line.name}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {line.qty * line.price} ETB
                      </span>
                    </li>
                  ))}
                </ul>

                {order.guestNote && (
                  <p className="mt-3 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
                    <strong>Note:</strong> {order.guestNote}
                  </p>
                )}

                {order.status === "Rejected" && order.rejectReason && (
                  <p className="mt-3 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-800">
                    <strong>Rejected:</strong> {order.rejectReason}
                  </p>
                )}

                {rejectingId === order.id && (
                  <div className="mt-3 rounded-xl bg-rose-50 border border-rose-200 p-3 space-y-2">
                    <input
                      type="text"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="Reason for rejecting..."
                      className="w-full rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setRejectingId(null)}
                        className="text-xs text-slate-600 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          applyOrderAction(order.id, "Rejected", {
                            rejectReason: rejectReason.trim() || "Unavailable",
                          })
                        }
                        className="rounded-lg bg-rose-600 text-white px-3 py-1 text-xs font-bold cursor-pointer"
                      >
                        Confirm Reject
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs text-slate-500 block">Total</span>
                  <span className="text-base font-extrabold text-slate-900">
                    {total.toLocaleString()} ETB
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {roleMode === "cashier" ? (
                    order.status !== "Paid" && order.status !== "Rejected" ? (
                      <>
                        <select
                          value={paymentMethod}
                          onChange={(e) => setPaymentMethod(e.target.value)}
                          className="rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 text-xs font-semibold text-slate-800"
                        >
                          <option value="Cash">Cash</option>
                          <option value="TeleBirr">TeleBirr</option>
                          <option value="Bank / Card">Bank / Card</option>
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            applyOrderAction(order.id, "Paid", { paymentMethod })
                          }
                          className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-xs font-bold cursor-pointer"
                        >
                          Mark Paid
                        </button>
                      </>
                    ) : (
                      <span className="text-xs font-semibold text-slate-500">
                        {order.status}
                      </span>
                    )
                  ) : (
                    <>
                      {order.status === "Pending" && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              applyOrderAction(
                                order.id,
                                roleMode === "kitchen" ? "Preparing" : "Accepted"
                              )
                            }
                            className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-xs font-bold cursor-pointer"
                          >
                            {roleMode === "kitchen" ? "Accept & Cook" : "Accept"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRejectingId(order.id);
                              setRejectReason("");
                            }}
                            className="rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-3 py-1.5 text-xs font-bold cursor-pointer"
                          >
                            Reject
                          </button>
                        </>
                      )}

                      {roleMode === "kitchen" && order.status === "Accepted" && (
                        <button
                          type="button"
                          onClick={() => applyOrderAction(order.id, "Preparing")}
                          className="rounded-lg bg-sky-600 hover:bg-sky-700 text-white px-3 py-1.5 text-xs font-bold cursor-pointer"
                        >
                          Start Cooking
                        </button>
                      )}

                      {(roleMode === "kitchen" || roleMode === "waiter") &&
                        (order.status === "Preparing" || order.status === "Accepted") && (
                          <button
                            type="button"
                            onClick={() => applyOrderAction(order.id, "Served")}
                            className="rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 text-xs font-bold cursor-pointer"
                          >
                            Mark Served
                          </button>
                        )}
                    </>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}