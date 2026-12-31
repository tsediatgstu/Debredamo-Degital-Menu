import { useState, useEffect } from "react";
import Header from "../Components/Header";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const CHANNEL_NAME = "debredamo_live_orders_channel";
const CATEGORIES_KEY = "debradamo_categories_v4";
const ITEMS_KEY = "debradamo_menu_items_v4";
const NOTIFS_KEY = "debradamo_notifications_v4";

const VENUES = {
  "vip-bar": {
    id: "vip-bar",
    buttonLabel: "VIP BAR",
    title: "VIP Bar & Lounge",
    subtitle: "Signature cocktails, fine spirits, lounge pours & light bites",
    defaultLocation: "VIP Lounge 02",
    placeholder: "VIP seat or lounge (e.g. VIP Lounge 02)",
  },
  room: {
    id: "room",
    buttonLabel: "ROOM SERVICE",
    title: "In-Room Dining & Service",
    subtitle: "Delivered discreetly to your room day and night",
    defaultLocation: "Room 304",
    placeholder: "Room number (e.g. Room 304)",
  },
  restaurant: {
    id: "restaurant",
    buttonLabel: "RESTAURANT",
    title: "Main Dining Restaurant",
    subtitle: "Traditional Ethiopian specialties, chef platters & fresh coffee",
    defaultLocation: "Table 04",
    placeholder: "Table number (e.g. Table 04)",
  },
};

const QUICK_SERVICES = [
  {
    id: "call-waiter",
    title: "Call Waiter",
    desc: "Request immediate table or lounge assistance",
    badge: "Instant Alert",
  },
  {
    id: "track-order",
    title: "Track Order",
    desc: "Check live preparation, serving & billing status",
    badge: "Live Status",
  },
  {
    id: "request-bill",
    title: "Request Bill",
    desc: "Ask Cashier or Waiter to prepare your check",
    badge: "POS & Billing",
  },
  {
    id: "guest-assistance",
    title: "Concierge & Extras",
    desc: "Extra injera, spice preference, napkins or reception help",
    badge: "Guest Care",
  },
];

const DEFAULT_CATEGORIES = [
  "VIP Bar & Drinks",
  "Room Dining",
  "Traditional Specials",
  "Main Dish",
  "Beverages",
];

const DEFAULT_ITEMS = [
  {
    id: 1,
    name: "Gold Reserve Lounge Pour",
    category: "VIP Bar & Drinks",
    venues: ["vip-bar"],
    price: 890,
    available: true,
    description: "Chilled reserve drink served with spiced bar nibbles.",
  },
  {
    id: 2,
    name: "Midnight Club Sandwich & Fries",
    category: "Room Dining",
    venues: ["room", "restaurant"],
    price: 320,
    available: true,
    description: "Toasted triple-decker club with crisp golden fries.",
  },
  {
    id: 3,
    name: "Debredamo Royal Beyaynet",
    category: "Traditional Specials",
    venues: ["restaurant", "room"],
    price: 450,
    available: true,
    description: "Chef assortment of slow-simmered dishes and fresh injera.",
  },
  {
    id: 4,
    name: "Special Beef Tibs Firfir",
    category: "Main Dish",
    venues: ["restaurant", "room"],
    price: 520,
    available: true,
    description: "Sautéed tenderloin strips tossed with spiced injera and awaze.",
  },
  {
    id: 5,
    name: "Ethiopian Macchiato",
    category: "Beverages",
    venues: ["vip-bar", "room", "restaurant"],
    price: 110,
    available: true,
    description: "Single-origin highland espresso layered with steamed milk.",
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

function itemMatchesVenue(item, venueId) {
  if (Array.isArray(item.venues) && item.venues.length > 0) {
    return item.venues.includes(venueId);
  }
  const cat = (item.category || "").toLowerCase();
  if (venueId === "vip-bar") {
    return cat.includes("vip") || cat.includes("bar") || cat.includes("drink");
  }
  if (venueId === "room") {
    return cat.includes("room") || !cat.includes("vip");
  }
  return !cat.includes("vip");
}

function parseQrParams() {
  const params = new URLSearchParams(window.location.search);
  const rawVenue = (params.get("venue") || params.get("type") || "").toLowerCase();
  const room = params.get("room");
  const table = params.get("table");

  let venueId = null;
  if (rawVenue.includes("vip") || rawVenue.includes("bar")) venueId = "vip-bar";
  else if (rawVenue.includes("room") || room) venueId = "room";
  else if (rawVenue.includes("rest") || table) venueId = "restaurant";

  const loc =
    room ||
    table ||
    (venueId ? VENUES[venueId]?.defaultLocation : "");

  return { venueId, loc: loc || "" };
}

export default function MenuPage({ onAddOrder, orders = [] }) {
  const initial = parseQrParams();

  const [selectedVenue, setSelectedVenue] = useState(initial.venueId);
  const [locationLabel, setLocationLabel] = useState(initial.loc);
  const [activePanel, setActivePanel] = useState(null); // null | "tracker" | "service"
  const [serviceNote, setServiceNote] = useState("");
  const [serviceAlert, setServiceAlert] = useState("");

  const [categories, setCategories] = useState(() =>
    readJson(CATEGORIES_KEY, DEFAULT_CATEGORIES)
  );
  const [menuItems, setMenuItems] = useState(() =>
    readJson(ITEMS_KEY, DEFAULT_ITEMS)
  );
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [cart, setCart] = useState([]);
  const [note, setNote] = useState("");
  const [lastOrderId, setLastOrderId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Sync catalog from Admin / DB / live channel
  useEffect(() => {
    const syncCatalog = async () => {
      setCategories(readJson(CATEGORIES_KEY, DEFAULT_CATEGORIES));
      setMenuItems(readJson(ITEMS_KEY, DEFAULT_ITEMS));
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
            writeJson(CATEGORIES_KEY, mapped);
          }
        }
        if (itemRes.ok) {
          const items = await itemRes.json();
          if (Array.isArray(items) && items.length > 0) {
            setMenuItems(items);
            writeJson(ITEMS_KEY, items);
          }
        }
      } catch {
        // Offline/local fallback active
      }
    };

    syncCatalog();
    window.addEventListener("storage", syncCatalog);
    window.addEventListener("debredamo:live-event", syncCatalog);

    let ch = null;
    if ("BroadcastChannel" in window) {
      ch = new BroadcastChannel(CHANNEL_NAME);
      ch.onmessage = syncCatalog;
    }

    return () => {
      window.removeEventListener("storage", syncCatalog);
      window.removeEventListener("debredamo:live-event", syncCatalog);
      if (ch) ch.close();
    };
  }, []);

  const activeVenue = selectedVenue ? VENUES[selectedVenue] : null;
  const currentLocation =
    locationLabel.trim() || activeVenue?.defaultLocation || "Table 01";

  const openVenue = (venueId) => {
    const v = VENUES[venueId];
    setSelectedVenue(v.id);
    setSelectedCategory("All");
    setActivePanel(null);
    setCart([]);
    if (!locationLabel) {
      setLocationLabel(v.defaultLocation);
    }
    const url = new URL(window.location.href);
    url.searchParams.set("venue", v.id);
    window.history.replaceState({}, "", url.toString());
  };

  const triggerServiceRequest = (serviceTitle, customDetail = "") => {
    const nowTime = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    const targets =
      selectedVenue === "room"
        ? ["Admin", "Reception", "Waiter"]
        : ["Admin", "Waiter", "Cashier"];

    const notif = {
      id: `SRV-${Date.now()}`,
      orderId: lastOrderId || null,
      title: `${serviceTitle} · ${currentLocation}`,
      message:
        customDetail ||
        `Guest at ${currentLocation} requested ${serviceTitle.toLowerCase()}.`,
      targets,
      read: false,
      time: nowTime,
    };

    const existing = readJson(NOTIFS_KEY, []);
    writeJson(NOTIFS_KEY, [notif, ...existing]);
    broadcastEvent({ type: "SERVICE_REQUEST", notification: notif });

    setServiceAlert(`${serviceTitle} sent for ${currentLocation} at ${nowTime}.`);
    setServiceNote("");
  };

  const handleQuickAction = (actionId) => {
    if (actionId === "track-order") {
      setActivePanel((prev) => (prev === "tracker" ? null : "tracker"));
      return;
    }
    if (actionId === "call-waiter") {
      triggerServiceRequest("Call Waiter");
      return;
    }
    if (actionId === "request-bill") {
      triggerServiceRequest("Request Bill");
      return;
    }
    setActivePanel((prev) => (prev === "service" ? null : "service"));
  };

  const addItem = (dish) => {
    if (dish.available === false) return;
    setCart((prev) => {
      const found = prev.find((i) => i.id === dish.id);
      if (found) {
        return prev.map((i) => (i.id === dish.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { id: dish.id, name: dish.name, price: Number(dish.price), qty: 1 }];
    });
  };

  const changeQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const totalPrice = cart.reduce((sum, i) => sum + i.price * i.qty, 0);

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!selectedVenue || cart.length === 0 || submitting) return;
    setSubmitting(true);

    const orderId = `ORD-${Math.floor(1050 + Math.random() * 8900)}`;
    const newOrder = {
      id: orderId,
      venue: selectedVenue,
      venueLabel: activeVenue?.title || "Restaurant",
      tableLabel: currentLocation,
      locationLabel: currentLocation,
      locationType: activeVenue?.title || "Restaurant",
      sourceType: selectedVenue === "room" ? "room" : "table",
      items: cart.map(({ name, price, qty }) => ({ name, price, qty })),
      totalPrice,
      note: note.trim(),
      guestNote: note.trim(),
      status: "pending",
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    if (typeof onAddOrder === "function") {
      onAddOrder(newOrder);
    }

    setLastOrderId(orderId);
    setCart([]);
    setNote("");

    try {
      await fetch(`${API_URL}/orders/qr`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newOrder),
      });
    } catch {
      // Backend optional until running
    } finally {
      setSubmitting(false);
    }
  };

  // Shared "Below" section: Call Waiter, Tracking Order & Necessary Services
  const renderServicesBelow = () => (
    <section className="mx-auto w-full max-w-5xl px-4 pb-12 pt-4">
      <div className="rounded-2xl bg-slate-900/95 border border-amber-500/25 p-5 sm:p-6 text-white shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-800">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-400">
              Guest Services &amp; Live Tracking
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-white mt-0.5">
              Call Waiter, Track Order &amp; Essential Services
            </h2>
          </div>
          <span className="text-xs text-slate-300">
            Location: <strong className="text-amber-300">{currentLocation}</strong>
          </span>
        </div>

        {serviceAlert && (
          <div className="mt-4 rounded-xl bg-emerald-500/15 border border-emerald-400/35 px-4 py-2.5 text-xs sm:text-sm font-semibold text-emerald-200 flex items-center justify-between gap-2">
            <span>{serviceAlert}</span>
            <button
              type="button"
              onClick={() => setServiceAlert("")}
              className="text-xs text-emerald-300 hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mt-4">
          {QUICK_SERVICES.map((srv) => (
            <button
              key={srv.id}
              type="button"
              onClick={() => handleQuickAction(srv.id)}
              className="rounded-xl bg-slate-800/90 hover:bg-slate-800 border border-slate-700 hover:border-amber-400 p-4 text-left transition cursor-pointer flex flex-col justify-between gap-2"
            >
              <div>
                <span className="inline-block rounded-full bg-amber-500/15 text-amber-300 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                  {srv.badge}
                </span>
                <h3 className="text-base font-bold text-white mt-2">{srv.title}</h3>
                <p className="text-xs text-slate-300/90 mt-1">{srv.desc}</p>
              </div>
              <span className="text-xs font-bold text-amber-400 pt-1">
                {srv.id === "track-order" ? "View Status →" : "Send Request →"}
              </span>
            </button>
          ))}
        </div>

        {/* Order Tracking Drawer */}
        {activePanel === "tracker" && (
          <div className="mt-5 rounded-xl bg-slate-950/90 border border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-amber-300">
                Live Order Tracking
              </h3>
              <button
                type="button"
                onClick={() => setActivePanel(null)}
                className="text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Hide
              </button>
            </div>

            {orders.length === 0 ? (
              <p className="text-xs text-slate-400">No active orders yet.</p>
            ) : (
              <ul className="space-y-2">
                {orders.slice(0, 4).map((ord) => (
                  <li
                    key={ord.id}
                    className="rounded-lg bg-slate-900 border border-slate-800 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <strong className="text-white">#{ord.id}</strong> ·{" "}
                      <span className="text-amber-300">
                        {ord.tableLabel || ord.locationLabel}
                      </span>
                      {ord.time ? ` · ${ord.time}` : ""}
                    </div>
                    <span className="rounded-full bg-amber-500/20 border border-amber-400/30 px-2.5 py-0.5 font-bold uppercase text-amber-300">
                      {ord.status || "pending"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Custom Concierge / Extra Service Form */}
        {activePanel === "service" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!serviceNote.trim()) return;
              triggerServiceRequest("Concierge & Extras", serviceNote.trim());
              setActivePanel(null);
            }}
            className="mt-5 rounded-xl bg-slate-950/90 border border-slate-800 p-4 flex flex-col sm:flex-row gap-2.5"
          >
            <input
              type="text"
              value={serviceNote}
              onChange={(e) => setServiceNote(e.target.value)}
              placeholder="e.g. Extra injera, mild berbere, bottled water, housekeeping..."
              className="flex-1 rounded-xl bg-slate-900 border border-slate-700 px-3.5 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2 text-xs cursor-pointer"
            >
              Send to Staff
            </button>
          </form>
        )}
      </div>
    </section>
  );

  // Landing screen after scanning QR: Welcome banner + Center VIP BAR / ROOM SERVICE / RESTAURANT buttons + Services below
  if (!selectedVenue) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white flex flex-col justify-between">
        <Header />

        <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:py-10 flex-1 flex flex-col justify-center">
          <div className="text-center mb-7">
            <span className="inline-block rounded-full bg-amber-500/15 border border-amber-400/30 px-3.5 py-1 text-xs font-semibold text-amber-300">
              Select Your Dining or Service Link
            </span>
            <p className="mt-2 text-xs sm:text-sm text-slate-300 max-w-xl mx-auto">
              Tap one of the links below to open that menu directly and send orders to our team.
            </p>
          </div>

          {/* Center Link Buttons: VIP BAR, ROOM SERVICE, RESTAURANT */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {Object.values(VENUES).map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => openVenue(v.id)}
                className="group rounded-2xl bg-slate-900/90 hover:bg-slate-800 border border-amber-500/25 hover:border-amber-400 p-6 sm:p-7 text-center transition shadow-lg cursor-pointer flex flex-col items-center justify-between gap-4"
              >
                <div>
                  <span className="inline-block rounded-full bg-amber-500/15 text-amber-300 px-3 py-0.5 text-[11px] font-bold uppercase tracking-widest">
                    {v.defaultLocation}
                  </span>
                  <h2 className="mt-3 text-xl sm:text-2xl font-extrabold tracking-wide text-amber-400 group-hover:text-amber-300">
                    {v.buttonLabel}
                  </h2>
                  <p className="mt-1.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {v.subtitle}
                  </p>
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 group-hover:bg-amber-400 text-slate-950 font-extrabold px-4 py-2 text-xs uppercase tracking-wider transition">
                  Open {v.buttonLabel} →
                </span>
              </button>
            ))}
          </div>
        </main>

        {renderServicesBelow()}
      </div>
    );
  }

  // Selected Venue Menu View (VIP BAR, ROOM SERVICE, or RESTAURANT)
  const venueItems = menuItems.filter((item) => itemMatchesVenue(item, selectedVenue));
  const venueCategories = Array.from(
    new Set(venueItems.map((item) => item.category).filter(Boolean))
  );
  const filterCats = venueCategories.length > 0 ? venueCategories : categories;
  const visibleItems = venueItems.filter(
    (item) => selectedCategory === "All" || item.category === selectedCategory
  );
  const trackedOrder = lastOrderId ? orders.find((o) => o.id === lastOrderId) : null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header
        venueLabel={activeVenue?.title}
        tableLabel={currentLocation}
        onChangeVenue={() => {
          setSelectedVenue(null);
          setCart([]);
        }}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-5">
          {trackedOrder && (
            <div className="rounded-2xl bg-slate-900 text-white p-4 border border-amber-500/40 flex items-center justify-between gap-3">
              <p className="text-xs sm:text-sm font-bold">
                Order <span className="text-amber-400">{trackedOrder.id}</span> sent — Status:{" "}
                <span className="text-amber-300 uppercase">{trackedOrder.status}</span>
              </p>
              <button
                type="button"
                onClick={() => setLastOrderId(null)}
                className="rounded-lg bg-slate-800 px-3 py-1 text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex overflow-x-auto gap-2 pb-1">
              {["All", ...filterCats].map((cat) => (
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

            <input
              type="text"
              value={locationLabel}
              onChange={(e) => setLocationLabel(e.target.value)}
              placeholder={activeVenue?.placeholder}
              className="w-full sm:w-52 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold"
            />
          </div>

          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {visibleItems.map((dish) => {
              const inCart = cart.find((c) => c.id === dish.id);
              const available = dish.available !== false;
              return (
                <li
                  key={dish.id}
                  className="rounded-2xl bg-white p-5 border border-slate-200 shadow-xs flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-base font-bold text-slate-900">{dish.name}</h2>
                      <span className="shrink-0 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                        {dish.category}
                      </span>
                    </div>
                    <p className="mt-2 text-lg font-extrabold text-slate-900">
                      {Number(dish.price).toLocaleString()}{" "}
                      <span className="text-xs font-semibold text-amber-700">ETB</span>
                    </p>
                    {dish.description && (
                      <p className="mt-1.5 text-xs text-slate-500">{dish.description}</p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    {available ? (
                      inCart ? (
                        <div className="flex items-center gap-2 ml-auto">
                          <button
                            type="button"
                            onClick={() => changeQty(dish.id, -1)}
                            className="h-8 w-8 rounded-lg bg-slate-100 font-bold cursor-pointer"
                          >
                            −
                          </button>
                          <span className="text-sm font-bold w-5 text-center">
                            {inCart.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => changeQty(dish.id, 1)}
                            className="h-8 w-8 rounded-lg bg-slate-900 text-amber-400 font-bold cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addItem(dish)}
                          className="ml-auto rounded-xl bg-amber-600 hover:bg-amber-700 text-white px-3.5 py-1.5 text-xs font-bold transition cursor-pointer"
                        >
                          + Add
                        </button>
                      )
                    ) : (
                      <span className="text-xs font-semibold text-rose-600">
                        Sold Out
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <aside className="lg:col-span-4">
          <form
            onSubmit={handlePlaceOrder}
            className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm space-y-4"
          >
            <h2 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-2">
              {activeVenue?.buttonLabel} Order
            </h2>

            {cart.length === 0 ? (
              <p className="text-xs text-slate-500 py-5 text-center">
                No items selected yet.
              </p>
            ) : (
              <ul className="space-y-2 text-sm">
                {cart.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold text-slate-800">
                      {item.qty}× {item.name}
                    </span>
                    <span className="font-bold text-slate-900 shrink-0">
                      {(item.qty * item.price).toLocaleString()} ETB
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Special note (optional)"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs"
            />

            <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-600">Total</span>
              <span className="text-xl font-extrabold text-slate-900">
                {totalPrice.toLocaleString()} ETB
              </span>
            </div>

            <button
              type="submit"
              disabled={cart.length === 0 || submitting}
              className="w-full rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-amber-400 font-bold py-3 text-sm transition cursor-pointer"
            >
              {submitting ? "Sending..." : `Submit ${activeVenue?.buttonLabel} Order`}
            </button>
          </form>
        </aside>
      </main>

      {renderServicesBelow()}
    </div>
  );
}