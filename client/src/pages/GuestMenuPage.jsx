import { useState, useEffect } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const CHANNEL_NAME = "debredamo_live_orders_channel";

const STORAGE_KEYS = {
  CATEGORIES: "debradamo_categories_v4",
  ITEMS: "debradamo_menu_items_v4",
  ORDERS: "debradamo_orders_v4",
  NOTIFICATIONS: "debradamo_notifications_v4",
};

const FALLBACK_CATEGORIES = [
  "Breakfast",
  "Main Dish",
  "Traditional Specials",
  "Beverages",
  "Desserts",
];

const FALLBACK_ITEMS = [
  {
    id: 1,
    name: "Special Chechebsa",
    category: "Breakfast",
    price: 240,
    available: true,
    description: "Spiced flatbread with berbere, niter kibbeh, and organic honey.",
  },
  {
    id: 2,
    name: "Debredamo Royal Beyaynet",
    category: "Traditional Specials",
    price: 450,
    available: true,
    description: "Chef's assortment of slow-simmered lentils, shiro, greens, and injera.",
  },
  {
    id: 3,
    name: "Special Beef Tibs Firfir",
    category: "Main Dish",
    price: 520,
    available: true,
    description: "Sautéed tenderloin strips tossed with spiced injera, rosemary, and awaze.",
  },
  {
    id: 4,
    name: "Ethiopian Macchiato",
    category: "Beverages",
    price: 110,
    available: true,
    description: "Single-origin highland espresso layered with velvety steamed milk.",
  },
  {
    id: 5,
    name: "Doro Wat Platter",
    category: "Traditional Specials",
    price: 680,
    available: false,
    description: "Slow-braised chicken drumstick in rich berbere sauce with boiled egg.",
  },
];

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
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
    // Ignore channel errors
  }
  window.dispatchEvent(new CustomEvent("debredamo:live-event", { detail: payload }));
}

function getLocationFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const room = params.get("room");
  const table = params.get("table");

  if (room) {
    return {
      sourceType: "room",
      locationLabel: room.toLowerCase().startsWith("room") ? room : `Room ${room}`,
    };
  }
  if (table) {
    return {
      sourceType: "table",
      locationLabel: table.toLowerCase().startsWith("table") ? table : `Table ${table}`,
    };
  }
  return {
    sourceType: "table",
    locationLabel: "Table 01",
  };
}

export default function GuestMenuPage() {
  const initialLocation = getLocationFromUrl();
  const [locationLabel, setLocationLabel] = useState(initialLocation.locationLabel);
  const [sourceType, setSourceType] = useState(initialLocation.sourceType);

  const [categories, setCategories] = useState(() =>
    readJson(STORAGE_KEYS.CATEGORIES, FALLBACK_CATEGORIES)
  );
  const [menuItems, setMenuItems] = useState(() =>
    readJson(STORAGE_KEYS.ITEMS, FALLBACK_ITEMS)
  );
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [cart, setCart] = useState([]);
  const [guestNote, setGuestNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedOrder, setSubmittedOrder] = useState(null);
  const [liveOrderStatus, setLiveOrderStatus] = useState(null);

  useEffect(() => {
    const syncMenu = async () => {
      setCategories(readJson(STORAGE_KEYS.CATEGORIES, FALLBACK_CATEGORIES));
      setMenuItems(readJson(STORAGE_KEYS.ITEMS, FALLBACK_ITEMS));
      try {
        const [catRes, itemRes] = await Promise.all([
          fetch(`${API_URL}/categories`),
          fetch(`${API_URL}/menu-items`),
        ]);
        if (catRes.ok) {
          const cats = await catRes.json();
          if (Array.isArray(cats) && cats.length > 0) {
            const mapped = cats.map((c) => (typeof c === "string" ? c : c.name));
            setCategories(mapped);
            writeJson(STORAGE_KEYS.CATEGORIES, mapped);
          }
        }
        if (itemRes.ok) {
          const items = await itemRes.json();
          if (Array.isArray(items) && items.length > 0) {
            setMenuItems(items);
            writeJson(STORAGE_KEYS.ITEMS, items);
          }
        }
      } catch {
        // Use local cache if API is offline
      }
    };

    syncMenu();

    const onEvent = (e) => {
      syncMenu();
      if (
        submittedOrder &&
        e.detail?.type === "ORDER_DECISION" &&
        e.detail.orderId === submittedOrder.id
      ) {
        setLiveOrderStatus({
          status: e.detail.status,
          by: e.detail.actorName || "Staff",
        });
      }
    };

    const onStorage = (e) => {
      if (
        e.key === STORAGE_KEYS.CATEGORIES ||
        e.key === STORAGE_KEYS.ITEMS ||
        e.key === STORAGE_KEYS.ORDERS
      ) {
        syncMenu();
        if (submittedOrder) {
          const orders = readJson(STORAGE_KEYS.ORDERS, []);
          const found = orders.find((o) => o.id === submittedOrder.id);
          if (found) {
            setLiveOrderStatus({
              status: found.status,
              by: found.handledBy || "Staff",
            });
          }
        }
      }
    };

    window.addEventListener("debredamo:live-event", onEvent);
    window.addEventListener("storage", onStorage);

    let ch = null;
    if ("BroadcastChannel" in window) {
      ch = new BroadcastChannel(CHANNEL_NAME);
      ch.onmessage = onEvent;
    }

    return () => {
      window.removeEventListener("debredamo:live-event", onEvent);
      window.removeEventListener("storage", onStorage);
      if (ch) ch.close();
    };
  }, [submittedOrder]);

  const addToCart = (dish) => {
    if (!dish.available) return;
    setCart((prev) => {
      const existing = prev.find((line) => line.id === dish.id);
      if (existing) {
        return prev.map((line) =>
          line.id === dish.id ? { ...line, qty: line.qty + 1 } : line
        );
      }
      return [
        ...prev,
        { id: dish.id, name: dish.name, price: Number(dish.price), qty: 1 },
      ];
    });
  };

  const changeQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((line) => (line.id === id ? { ...line, qty: line.qty + delta } : line))
        .filter((line) => line.qty > 0)
    );
  };

  const cartTotal = cart.reduce((sum, line) => sum + line.price * line.qty, 0);

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (cart.length === 0 || submitting) return;
    setSubmitting(true);

    const nowTime = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    const orderId = `ORD-${Math.floor(1050 + Math.random() * 8900)}`;
    const detectedType =
      sourceType === "room" || locationLabel.toLowerCase().includes("room")
        ? "room"
        : "table";

    const newOrder = {
      id: orderId,
      sourceType: detectedType,
      locationLabel: locationLabel.trim() || "Table 01",
      guestNote: guestNote.trim(),
      rejectReason: "",
      paymentMethod: null,
      status: "Pending",
      handledBy: null,
      time: nowTime,
      items: cart.map(({ name, qty, price }) => ({ name, qty, price })),
    };

    const newNotif = {
      id: `NTF-${Date.now()}`,
      orderId,
      title: `QR Scan Order · ${newOrder.locationLabel}`,
      message: newOrder.items.map((i) => `${i.qty}x ${i.name}`).join(", "),
      targets:
        detectedType === "room"
          ? ["Admin", "Reception", "Waiter", "Kitchen"]
          : ["Admin", "Waiter", "Kitchen"],
      read: false,
      time: nowTime,
    };

    const existingOrders = readJson(STORAGE_KEYS.ORDERS, []);
    writeJson(STORAGE_KEYS.ORDERS, [newOrder, ...existingOrders]);

    const existingNotifs = readJson(STORAGE_KEYS.NOTIFICATIONS, []);
    writeJson(STORAGE_KEYS.NOTIFICATIONS, [newNotif, ...existingNotifs]);

    broadcastEvent({
      type: "NEW_QR_ORDER",
      order: newOrder,
      notification: newNotif,
    });

    setSubmittedOrder(newOrder);
    setLiveOrderStatus({ status: "Pending", by: null });
    setCart([]);
    setGuestNote("");

    try {
      await fetch(`${API_URL}/orders/qr`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order: newOrder, notification: newNotif }),
      });
    } catch {
      // Backend optional until running
    } finally {
      setSubmitting(false);
    }
  };

  const filteredDishes = menuItems.filter((item) => {
    const matchesCat =
      selectedCategory === "All" || item.category === selectedCategory;
    const matchesQuery =
      item.name.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
      (item.description || "").toLowerCase().includes(searchQuery.trim().toLowerCase());
    return matchesCat && matchesQuery;
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-28 lg:pb-12">
      {/* Navy & Gold Guest Header */}
      <header className="bg-slate-900 text-white border-b border-slate-800 shadow-sm">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src="/logo.png"
              alt="Debredamo Hotel"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
              className="h-12 w-12 rounded-xl bg-white object-contain p-1 shrink-0"
            />
            <div>
              <span className="inline-block rounded-full bg-amber-500/20 border border-amber-400/30 px-3 py-0.5 text-xs font-semibold text-amber-300 mb-1">
                Debredamo Hotel · Digital Menu
              </span>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                Welcome · {locationLabel}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={sourceType}
              onChange={(e) => {
                const nextType = e.target.value;
                setSourceType(nextType);
                setLocationLabel(nextType === "room" ? "Room 101" : "Table 01");
              }}
              className="rounded-xl bg-slate-800 border border-slate-700 px-3 py-2 text-xs font-semibold text-amber-300"
            >
              <option value="table">Dining Table</option>
              <option value="room">Hotel Room</option>
            </select>

            <input
              type="text"
              value={locationLabel}
              onChange={(e) => setLocationLabel(e.target.value)}
              placeholder="Table or Room #"
              className="w-32 sm:w-36 rounded-xl bg-slate-800 border border-slate-700 px-3 py-2 text-xs font-semibold text-white focus:border-amber-400 focus:outline-none"
            />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Menu Catalog Column */}
        <div className="lg:col-span-8 space-y-5">
          {submittedOrder && (
            <div className="rounded-2xl bg-slate-900 text-white p-4 sm:p-5 border border-amber-500/40 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  Order Sent to Kitchen, Waiter &amp; Admin
                </p>
                <h2 className="text-base sm:text-lg font-bold mt-0.5">
                  {submittedOrder.id} · {submittedOrder.locationLabel}
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  Live Status:{" "}
                  <strong className="text-amber-300">
                    {liveOrderStatus?.status || "Pending"}
                  </strong>
                  {liveOrderStatus?.by ? ` (by ${liveOrderStatus.by})` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSubmittedOrder(null)}
                className="self-start sm:self-auto rounded-xl bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Search & Category Pills */}
          <div className="space-y-3">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search dishes, coffee, or specials..."
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-amber-600 focus:outline-none"
            />

            <div className="flex overflow-x-auto gap-2 pb-1">
              {["All", ...categories].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition cursor-pointer ${
                    selectedCategory === cat
                      ? "bg-slate-900 text-amber-400"
                      : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Dishes Grid */}
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filteredDishes.map((dish) => {
              const inCart = cart.find((c) => c.id === dish.id);
              return (
                <li
                  key={dish.id}
                  className="rounded-2xl bg-white p-5 border border-slate-200 shadow-xs flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-bold text-slate-900">
                        {dish.name}
                      </h3>
                      <span className="shrink-0 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                        {dish.category}
                      </span>
                    </div>

                    <p className="mt-2 text-lg font-extrabold text-slate-900">
                      {Number(dish.price).toLocaleString()}{" "}
                      <span className="text-xs font-semibold text-amber-700">ETB</span>
                    </p>

                    {dish.description && (
                      <p className="mt-1.5 text-xs text-slate-500">
                        {dish.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    {dish.available ? (
                      <>
                        <span className="text-xs font-semibold text-emerald-700">
                          ● Available
                        </span>
                        {inCart ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => changeQty(dish.id, -1)}
                              className="h-8 w-8 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold text-slate-900 cursor-pointer"
                            >
                              −
                            </button>
                            <span className="text-sm font-bold w-5 text-center">
                              {inCart.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => changeQty(dish.id, 1)}
                              className="h-8 w-8 rounded-lg bg-slate-900 hover:bg-slate-800 font-bold text-amber-400 cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => addToCart(dish)}
                            className="rounded-xl bg-amber-600 hover:bg-amber-700 text-white px-3.5 py-1.5 text-xs font-bold transition cursor-pointer"
                          >
                            + Add Item
                          </button>
                        )}
                      </>
                    ) : (
                      <span className="text-xs font-semibold text-rose-600">
                        Currently Sold Out
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Guest Order Ticket Column */}
        <aside className="lg:col-span-4">
          <form
            onSubmit={handlePlaceOrder}
            className="sticky top-6 rounded-2xl bg-white p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4"
          >
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">Your Order Ticket</h2>
              <p className="text-xs text-slate-500">
                Location: <strong>{locationLabel}</strong>
              </p>
            </div>

            {cart.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                Select dishes from the menu to build your order.
              </p>
            ) : (
              <ul className="space-y-2.5 text-sm">
                {cart.map((line) => (
                  <li
                    key={line.id}
                    className="flex items-center justify-between gap-2 border-b border-slate-50 pb-2"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">
                        {line.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {line.qty} × {line.price} ETB
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => changeQty(line.id, -1)}
                        className="h-6 w-6 rounded bg-slate-100 text-xs font-bold cursor-pointer"
                      >
                        −
                      </button>
                      <button
                        type="button"
                        onClick={() => changeQty(line.id, 1)}
                        className="h-6 w-6 rounded bg-slate-100 text-xs font-bold cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Special Instructions (Optional)
              </label>
              <input
                type="text"
                value={guestNote}
                onChange={(e) => setGuestNote(e.target.value)}
                placeholder="e.g. Less spicy, extra injera..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-amber-600 focus:outline-none"
              />
            </div>

            <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-600">Total</span>
              <span className="text-xl font-extrabold text-slate-900">
                {cartTotal.toLocaleString()} ETB
              </span>
            </div>

            <button
              type="submit"
              disabled={cart.length === 0 || submitting}
              className="w-full rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-amber-400 font-bold py-3 px-4 text-sm transition cursor-pointer"
            >
              {submitting ? "Sending Order..." : `Submit Order (${locationLabel})`}
            </button>
          </form>
        </aside>
      </main>
    </div>
  );
}