import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Wine,
  UtensilsCrossed,
  BedDouble,
  ShoppingBag,
  Clock,
  CheckCircle2,
  ChefHat,
  Sparkles,
  Plus,
  Minus,
  X,
  RefreshCw,
  Search,
  MapPin,
  AlertCircle,
} from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";
const TRACKED_ORDERS_KEY = "debredamo_guest_order_codes_v1";

// Generate all 115 hotel rooms (Floors 1-5: 23 rooms each, or 101-123, 201-223, 301-323, 401-423, 501-523)
const ROOM_GALLERY = [
  {
    tier: "Deluxe Forest Suite",
    image:
      "https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=900&q=80",
    caption: "Warm timber accents, king bedding & balcony view",
  },
  {
    tier: "Executive Highland Room",
    image:
      "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=900&q=80",
    caption: "Quiet workspace, espresso station & 24/7 room dining",
  },
  {
    tier: "Royal Debredamo Suite",
    image:
      "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=900&q=80",
    caption: "Private lounge area & priority butler service",
  },
];

function buildAll115Rooms() {
  const rooms = [];
  let count = 0;
  for (let floor = 1; floor <= 5; floor++) {
    for (let num = 1; num <= 23; num++) {
      if (count >= 115) break;
      count += 1;
      const code = `${floor}${String(num).padStart(2, "0")}`;
      const photo = ROOM_GALLERY[(floor + num) % ROOM_GALLERY.length];
      rooms.push({
        id: `RM-${code}`,
        number: code,
        label: `Room ${code}`,
        floor,
        tier: photo.tier,
        image: photo.image,
      });
    }
  }
  return rooms;
}

const ALL_ROOMS = buildAll115Rooms();

const FALLBACK_CATALOG = [
  {
    id: "vip-1",
    name: "Highland Espresso Martini",
    category: "VIP Cocktails & Mocktails",
    section: "vip-bar",
    price: 380,
    available: true,
    description: "Chilled Ethiopian espresso, spiced syrup, and velvety crema.",
  },
  {
    id: "vip-2",
    name: "Spiced Tej & Honey Spritzer",
    category: "Signature Lounge",
    section: "vip-bar",
    price: 320,
    available: true,
    description: "Traditional honey-wine inspiration with citrus twist & crushed ice.",
  },
  {
    id: "vip-3",
    name: "Fresh Passion & Ginger Cooler",
    category: "Mocktails & Juices",
    section: "vip-bar",
    price: 210,
    available: true,
    description: "Pressed highland passionfruit, ginger root, and sparkling water.",
  },
  {
    id: "vip-4",
    name: "Single-Origin Jebena Pour",
    category: "Coffee & Tea",
    section: "vip-bar",
    price: 160,
    available: true,
    description: "Aromatic roasted beans served with roasted barley & fresh mint.",
  },
  {
    id: "res-1",
    name: "Debredamo Royal Beyaynet",
    category: "Traditional Specials",
    section: "restaurant",
    price: 450,
    available: true,
    description: "Slow-simmered lentils, shiro, greens, and aged injera.",
  },
  {
    id: "res-2",
    name: "Special Beef Tibs Firfir",
    category: "Main Dish",
    section: "restaurant",
    price: 520,
    available: true,
    description: "Tenderloin strips sautéed with rosemary, awaze, and spiced injera.",
  },
  {
    id: "res-3",
    name: "Special Chechebsa",
    category: "Breakfast",
    section: "restaurant",
    price: 240,
    available: true,
    description: "Flaky spiced flatbread with niter kibbeh and organic honey.",
  },
  {
    id: "res-4",
    name: "Ethiopian Macchiato",
    category: "Beverages",
    section: "restaurant",
    price: 110,
    available: true,
    description: "Rich highland espresso layered with steamed milk.",
  },
];

const STATUS_STEPS = ["Pending", "Accepted", "Preparing", "Served", "Paid"];

function normalizeSection(raw) {
  const venues = Array.isArray(raw?.venues)
    ? raw.venues.map((v) => String(v).toLowerCase())
    : [];
  const cat = String(raw?.category || "").toLowerCase();

  if (venues.includes("vip-bar") || cat.includes("cocktail") || cat.includes("wine") || cat.includes("lounge")) {
    return "vip-bar";
  }
  return "restaurant";
}

function normalizeItem(raw) {
  return {
    id: raw?.id,
    name: raw?.name ?? raw?.item_name ?? "Item",
    category: raw?.category ?? "Chef Selection",
    section: raw?.section || normalizeSection(raw),
    description: raw?.description ?? "",
    price: Number(raw?.price ?? raw?.price_etb ?? 0),
    available: raw?.available ?? raw?.is_available ?? true,
  };
}

function normalizeOrderStatus(status) {
  const s = String(status || "Pending").toLowerCase();
  if (s.includes("reject")) return "Rejected";
  if (s.includes("paid") || s.includes("complet")) return "Paid";
  if (s.includes("serv")) return "Served";
  if (s.includes("prep")) return "Preparing";
  if (s.includes("accept")) return "Accepted";
  return "Pending";
}

function loadTrackedCodes() {
  try {
    const parsed = JSON.parse(localStorage.getItem(TRACKED_ORDERS_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveTrackedCode(code) {
  if (!code) return;
  const next = Array.from(new Set([code, ...loadTrackedCodes()])).slice(0, 20);
  try {
    localStorage.setItem(TRACKED_ORDERS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

export default function DebredamoGuestPortal() {
  const [searchParams] = useSearchParams();
  const initialMode = (() => {
    const v = (searchParams.get("venue") || "").toLowerCase();
    if (v === "vip-bar" || v === "vip") return "vip-bar";
    if (v === "room" || v === "room-service") return "room-service";
    return "restaurant";
  })();

  const qrTable = searchParams.get("table") || "Table 04";
  const qrRoom = searchParams.get("room") || "101";

  const [activeMode, setActiveMode] = useState(initialMode); // "vip-bar" | "restaurant" | "room-service"
  const [items, setItems] = useState(FALLBACK_CATALOG);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [loadingMenu, setLoadingMenu] = useState(false);
  const [dbLive, setDbLive] = useState(false);

  // Room Service state (115 rooms)
  const [selectedFloor, setSelectedFloor] = useState("All");
  const [roomSearch, setRoomSearch] = useState("");
  const [selectedRoom, setSelectedRoom] = useState(
    () => ALL_ROOMS.find((r) => r.number === qrRoom) || ALL_ROOMS[0]
  );
  const [roomGuestName, setRoomGuestName] = useState("");
  const [roomNote, setRoomNote] = useState("");

  // Cart & Order Checkout
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [banner, setBanner] = useState("");

  // Real-time order tracking
  const [trackedCodes, setTrackedCodes] = useState(loadTrackedCodes);
  const [liveOrders, setLiveOrders] = useState([]);
  const [trackerOpen, setTrackerOpen] = useState(false);

  const loadCatalog = useCallback(async () => {
    setLoadingMenu(true);
    try {
      const [catRes, itemRes] = await Promise.all([
        fetch(`${API_BASE}/api/categories`),
        fetch(`${API_BASE}/api/menu-items`),
      ]);
      if (!catRes.ok || !itemRes.ok) throw new Error("Catalog error");

      const [cats, rawItems] = await Promise.all([catRes.json(), itemRes.json()]);
      if (Array.isArray(cats)) {
        setCategories(cats.map((c) => (typeof c === "string" ? c : c?.name)).filter(Boolean));
      }
      if (Array.isArray(rawItems) && rawItems.length > 0) {
        setItems(rawItems.map(normalizeItem));
      }
      setDbLive(true);
    } catch {
      setDbLive(false);
    } finally {
      setLoadingMenu(false);
    }
  }, []);

  const refreshTrackedOrders = useCallback(async () => {
    const codes = loadTrackedCodes();
    setTrackedCodes(codes);
    if (codes.length === 0) return;

    try {
      const res = await fetch(`${API_BASE}/api/orders`);
      if (!res.ok) return;
      const all = await res.json();
      if (!Array.isArray(all)) return;

      const matched = all
        .filter((o) => codes.includes(String(o.order_code || o.id)))
        .map((o) => ({
          id: String(o.order_code || o.id),
          venue: o.venue || o.sourceType || "restaurant",
          location: o.location_label || o.locationLabel || "Table 04",
          status: normalizeOrderStatus(o.status),
          rejectReason: o.reject_reason || o.rejectReason || "",
          total: Number(o.total_etb ?? o.totalPrice ?? 0),
          updatedAt: o.updated_at || o.time || "Just now",
          items: Array.isArray(o.items) ? o.items : [],
        }));
      setLiveOrders(matched);
    } catch {
      // keep existing tracked state
    }
  }, []);

  useEffect(() => {
    loadCatalog();
    refreshTrackedOrders();
  }, [loadCatalog, refreshTrackedOrders]);

  // Real-time SSE stream + polling fallback for order status updates
  useEffect(() => {
    let es = null;
    try {
      es = new EventSource(`${API_BASE}/api/events`);
      es.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data?.type === "CATALOG_UPDATED") loadCatalog();
          if (data?.type === "ORDER_DECISION" || data?.type === "NEW_QR_ORDER") {
            refreshTrackedOrders();
          }
        } catch {
          // ignore keepalive
        }
      };
    } catch {
      // SSE optional
    }

    const timer = window.setInterval(refreshTrackedOrders, 8000);
    return () => {
      if (es) es.close();
      window.clearInterval(timer);
    };
  }, [loadCatalog, refreshTrackedOrders]);

  const activeLocationLabel =
    activeMode === "room-service"
      ? selectedRoom.label
      : activeMode === "vip-bar"
      ? `VIP Bar · ${qrTable}`
      : qrTable;

  const sectionItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const sectionMatch =
        activeMode === "room-service"
          ? true // Room service can order from restaurant & beverages
          : item.section === activeMode;
      const catMatch = selectedCategory === "All" || item.category === selectedCategory;
      const qMatch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return sectionMatch && catMatch && qMatch;
    });
  }, [items, activeMode, selectedCategory, search]);

  const sectionCategories = useMemo(() => {
    const pool =
      activeMode === "room-service"
        ? items
        : items.filter((i) => i.section === activeMode);
    const names = Array.from(
      new Set([...categories, ...pool.map((i) => i.category)].filter(Boolean))
    );
    return ["All", ...names];
  }, [items, categories, activeMode]);

  const filteredRooms = useMemo(() => {
    const q = roomSearch.trim().toLowerCase();
    return ALL_ROOMS.filter((r) => {
      const floorOk = selectedFloor === "All" || String(r.floor) === selectedFloor;
      const qOk = !q || r.number.includes(q) || r.label.toLowerCase().includes(q);
      return floorOk && qOk;
    });
  }, [selectedFloor, roomSearch]);

  function addToCart(item) {
    if (!item.available) return;
    setCart((prev) => {
      const existing = prev.find((row) => row.item.id === item.id);
      if (existing) {
        return prev.map((row) =>
          row.item.id === item.id ? { ...row, qty: row.qty + 1 } : row
        );
      }
      return [...prev, { item, qty: 1 }];
    });
  }

  function updateQty(itemId, delta) {
    setCart((prev) =>
      prev
        .map((row) =>
          row.item.id === itemId ? { ...row, qty: row.qty + delta } : row
        )
        .filter((row) => row.qty > 0)
    );
  }

  const cartCount = useMemo(
    () => cart.reduce((sum, row) => sum + row.qty, 0),
    [cart]
  );
  const cartTotal = useMemo(
    () => cart.reduce((sum, row) => sum + row.item.price * row.qty, 0),
    [cart]
  );

  async function handlePlaceOrder(e) {
    e.preventDefault();
    if (cart.length === 0) return;
    setSubmitting(true);

    const fallbackCode = `ORD-${Math.floor(10000 + Math.random() * 89999)}`;
    const payload = {
      order: {
        sourceType: activeMode === "room-service" ? "room" : "table",
        venue: activeMode === "room-service" ? "room" : activeMode,
        venueLabel:
          activeMode === "vip-bar"
            ? "VIP Bar"
            : activeMode === "room-service"
            ? "Room Service"
            : "Restaurant",
        tableLabel: activeLocationLabel,
        locationLabel: activeLocationLabel,
        guestName: roomGuestName.trim() || null,
        guestNote:
          activeMode === "room-service"
            ? `${selectedRoom.tier}${roomNote.trim() ? ` · ${roomNote.trim()}` : ""}`
            : roomNote.trim(),
        status: "Pending",
        totalPrice: cartTotal,
        items: cart.map((row) => ({
          menuItemId: row.item.id,
          name: row.item.name,
          qty: row.qty,
          price: row.item.price,
        })),
      },
    };

    try {
      const res = await fetch(`${API_BASE}/api/orders/qr`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = res.ok ? await res.json() : null;
      const code = String(data?.order?.order_code || data?.order?.id || fallbackCode);

      saveTrackedCode(code);
      setTrackedCodes(loadTrackedCodes());
      setLiveOrders((prev) => [
        {
          id: code,
          venue: activeMode,
          location: activeLocationLabel,
          status: "Pending",
          rejectReason: "",
          total: cartTotal,
          updatedAt: "Just now",
          items: payload.order.items,
        },
        ...prev.filter((o) => o.id !== code),
      ]);

      setCart([]);
      setRoomNote("");
      setCartOpen(false);
      setTrackerOpen(true);
      setBanner(`Order ${code} submitted for ${activeLocationLabel} — live tracking active.`);
      refreshTrackedOrders();
    } catch {
      setBanner("Unable to reach order server. Please retry or call reception.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F3EB] text-[#132A22] pb-28">
      {/* Top Welcome Hero */}
      <section className="bg-[#132A22] text-[#F6F3EB] border-b border-[#244439]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#C89D54]/20 border border-[#C89D54]/40 px-3.5 py-1 text-xs font-semibold text-[#E9C98B]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{dbLive ? "Connected to Debredamo DB" : "QR Digital Concierge"}</span>
            </div>

            <button
              type="button"
              onClick={() => {
                refreshTrackedOrders();
                setTrackerOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#C89D54] text-[#132A22] px-4 py-2 text-xs sm:text-sm font-bold hover:bg-[#d5b06c] cursor-pointer"
            >
              <Clock className="w-4 h-4" />
              Track Orders ({trackedCodes.length})
            </button>
          </div>

          <div className="max-w-3xl space-y-2">
            <p className="text-xs uppercase tracking-[0.25em] text-[#C89D54] font-semibold">
              Addis Ababa · Luxury Hospitality
            </p>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight">
              Welcome to Debredamo Hotel Digital Menu &amp; Room Service
            </h1>
            <p className="text-sm sm:text-base text-[#C7D4CE]">
              Select your experience below to browse beverages, full restaurant dishes, or
              in-room dining across all 115 rooms with live kitchen-to-guest tracking.
            </p>
          </div>

          {/* 3 Brand Service Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
            {[
              {
                id: "vip-bar",
                title: "VIP BAR",
                subtitle: "Cocktails, coffee, spirits & lounge",
                Icon: Wine,
              },
              {
                id: "restaurant",
                title: "RESTAURANT",
                subtitle: "Ethiopian classics, mains & dining",
                Icon: UtensilsCrossed,
              },
              {
                id: "room-service",
                title: "ROOM SERVICE",
                subtitle: "All 115 rooms & suite delivery",
                Icon: BedDouble,
              },
            ].map(({ id, title, subtitle, Icon }) => {
              const active = activeMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setActiveMode(id);
                    setSelectedCategory("All");
                  }}
                  className={`rounded-2xl p-4 text-left border transition flex items-center gap-3.5 cursor-pointer ${
                    active
                      ? "bg-[#C89D54] text-[#132A22] border-[#E9C98B] shadow-lg"
                      : "bg-[#19372C] text-[#F6F3EB] border-[#2C5345] hover:bg-[#1f4437]"
                  }`}
                >
                  <div
                    className={`p-3 rounded-xl shrink-0 ${
                      active ? "bg-[#132A22] text-[#E9C98B]" : "bg-white/10 text-[#C89D54]"
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm sm:text-base font-extrabold tracking-wide">
                      {title}
                    </p>
                    <p
                      className={`text-xs truncate ${
                        active ? "text-[#132A22]/85" : "text-[#C7D4CE]"
                      }`}
                    >
                      {subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-8">
        {banner && (
          <div className="rounded-2xl bg-[#132A22] text-[#E9C98B] border border-[#C89D54]/50 px-4 py-3 text-sm font-medium flex items-center justify-between gap-3">
            <span>{banner}</span>
            <button type="button" onClick={() => setBanner("")} className="text-xs underline">
              Close
            </button>
          </div>
        )}

        {/* ROOM SERVICE: 115 Rooms & Gallery */}
        {activeMode === "room-service" && (
          <section className="bg-white rounded-2xl border border-[#E3DCC8] p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-wider text-[#8C6A2E] font-semibold">
                  In-Room Dining Directory
                </p>
                <h2 className="text-xl font-bold text-[#132A22]">
                  Select Your Room (115 Rooms Available)
                </h2>
              </div>
              <div className="rounded-xl bg-[#F6F3EB] border border-[#E3DCC8] px-3.5 py-2 text-xs font-semibold flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#C89D54]" />
                <span>
                  Active: {selectedRoom.label} · {selectedRoom.tier}
                </span>
              </div>
            </div>

            {/* Room Photo Strip */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {ROOM_GALLERY.map((photo) => (
                <div
                  key={photo.tier}
                  className="rounded-2xl overflow-hidden border border-[#E3DCC8] bg-[#FAF8F3]"
                >
                  <img
                    src={photo.image}
                    alt={photo.tier}
                    className="h-40 w-full object-cover"
                    loading="lazy"
                  />
                  <div className="p-3">
                    <p className="text-sm font-bold text-[#132A22]">{photo.tier}</p>
                    <p className="text-xs text-[#5B6B63]">{photo.caption}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Floor Filter + Search */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {["All", "1", "2", "3", "4", "5"].map((fl) => (
                  <button
                    key={fl}
                    type="button"
                    onClick={() => setSelectedFloor(fl)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold border cursor-pointer ${
                      selectedFloor === fl
                        ? "bg-[#132A22] text-[#E9C98B] border-[#132A22]"
                        : "bg-[#FAF8F3] text-[#132A22] border-[#E3DCC8]"
                    }`}
                  >
                    {fl === "All" ? "All 115 Rooms" : `Floor ${fl}`}
                  </button>
                ))}
              </div>
              <input
                value={roomSearch}
                onChange={(e) => setRoomSearch(e.target.value)}
                placeholder="Find room number (e.g. 304)..."
                className="rounded-xl border border-[#D8D0BA] px-3.5 py-2 text-sm w-full sm:w-60"
              />
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-10 gap-2 max-h-56 overflow-y-auto pr-1">
              {filteredRooms.map((room) => {
                const picked = selectedRoom.id === room.id;
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => setSelectedRoom(room)}
                    className={`rounded-xl py-2 px-2 text-xs font-bold border transition cursor-pointer ${
                      picked
                        ? "bg-[#C89D54] text-[#132A22] border-[#132A22]"
                        : "bg-[#FAF8F3] text-[#132A22] border-[#E3DCC8] hover:border-[#C89D54]"
                    }`}
                  >
                    {room.number}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <input
                value={roomGuestName}
                onChange={(e) => setRoomGuestName(e.target.value)}
                placeholder="Guest name (optional)"
                className="rounded-xl border border-[#D8D0BA] px-3.5 py-2 text-sm"
              />
              <input
                value={roomNote}
                onChange={(e) => setRoomNote(e.target.value)}
                placeholder="Delivery note (e.g. knock softly, extra napkins)"
                className="rounded-xl border border-[#D8D0BA] px-3.5 py-2 text-sm"
              />
            </div>
          </section>
        )}

        {/* MENU CATALOG (VIP BAR / RESTAURANT / ROOM SERVICE ITEMS) */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#132A22]">
                {activeMode === "vip-bar"
                  ? "VIP Bar Beverages & Lounge Menu"
                  : activeMode === "room-service"
                  ? `Room Service Menu · ${selectedRoom.label}`
                  : "Restaurant Menu"}
              </h2>
              <p className="text-xs text-[#5B6B63]">
                Ordering for <span className="font-semibold">{activeLocationLabel}</span>
              </p>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-[#5B6B63] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search items..."
                  className="w-full rounded-xl border border-[#D8D0BA] bg-white pl-9 pr-3 py-2 text-sm"
                />
              </div>
              <button
                type="button"
                onClick={loadCatalog}
                className="p-2.5 rounded-xl bg-white border border-[#E3DCC8] hover:bg-[#FAF8F3]"
                title="Refresh catalog"
              >
                <RefreshCw className={`w-4 h-4 ${loadingMenu ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {sectionCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold border cursor-pointer ${
                  selectedCategory === cat
                    ? "bg-[#132A22] text-[#E9C98B] border-[#132A22]"
                    : "bg-white text-[#132A22] border-[#E3DCC8]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sectionItems.map((item) => {
              const qtyInCart = cart.find((r) => r.item.id === item.id)?.qty || 0;
              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-[#E3DCC8] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-base text-[#132A22]">{item.name}</h3>
                      <span className="text-sm font-extrabold text-[#8C6A2E] tabular-nums shrink-0">
                        {item.price.toLocaleString()} ETB
                      </span>
                    </div>
                    <p className="text-xs text-[#5B6B63]">{item.category}</p>
                    {item.description && (
                      <p className="text-xs text-[#3C4B44] pt-1">{item.description}</p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#EFEADF]">
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                        item.available
                          ? "bg-emerald-900/10 text-emerald-900"
                          : "bg-rose-900/10 text-rose-900"
                      }`}
                    >
                      {item.available ? "Available" : "Sold Out"}
                    </span>

                    {item.available && (
                      <div className="flex items-center gap-2">
                        {qtyInCart > 0 ? (
                          <>
                            <button
                              type="button"
                              onClick={() => updateQty(item.id, -1)}
                              className="p-1.5 rounded-lg border border-[#D8D0BA]"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-sm font-bold w-5 text-center tabular-nums">
                              {qtyInCart}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(item.id, 1)}
                              className="p-1.5 rounded-lg bg-[#132A22] text-white"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => addToCart(item)}
                            className="rounded-xl bg-[#132A22] text-[#E9C98B] px-3.5 py-1.5 text-xs font-bold hover:bg-[#1d3d32] cursor-pointer"
                          >
                            + Add to Order
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* REAL-TIME ORDER TRACKING PANEL (Always Accessible Below) */}
        <section className="bg-white rounded-2xl border border-[#E3DCC8] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[#132A22]">Real-Time Order Tracking</h2>
              <p className="text-xs text-[#5B6B63]">
                Updates automatically from Kitchen, Waiter, Reception &amp; Cashier.
              </p>
            </div>
            <button
              type="button"
              onClick={refreshTrackedOrders}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E3DCC8] px-3 py-1.5 text-xs font-semibold hover:bg-[#FAF8F3]"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Sync Status
            </button>
          </div>

          {liveOrders.length === 0 ? (
            <p className="text-sm text-[#5B6B63]">
              No active orders tracked yet. Add items and place an order to watch live progress.
            </p>
          ) : (
            <div className="space-y-3">
              {liveOrders.map((ord) => {
                const isRejected = ord.status === "Rejected";
                const stepIndex = Math.max(0, STATUS_STEPS.indexOf(ord.status));
                return (
                  <div
                    key={ord.id}
                    className="rounded-2xl border border-[#E3DCC8] bg-[#FAF8F3] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-sm">{ord.id}</span>
                        <span className="text-xs text-[#5B6B63] ml-2">
                          {ord.location} · {ord.total.toLocaleString()} ETB
                        </span>
                      </div>
                      <span
                        className={`text-xs font-bold px-3 py-1 rounded-full ${
                          isRejected
                            ? "bg-rose-100 text-rose-900"
                            : "bg-[#132A22] text-[#E9C98B]"
                        }`}
                      >
                        {ord.status}
                      </span>
                    </div>

                    {isRejected ? (
                      <div className="flex items-center gap-2 text-xs text-rose-800">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>
                          Order declined{ord.rejectReason ? `: ${ord.rejectReason}` : "."}
                        </span>
                      </div>
                    ) : (
                      <div className="grid grid-cols-5 gap-1.5">
                        {STATUS_STEPS.map((st, idx) => (
                          <div key={st} className="space-y-1">
                            <div
                              className={`h-2 rounded-full ${
                                idx <= stepIndex ? "bg-[#C89D54]" : "bg-[#E3DCC8]"
                              }`}
                            />
                            <p className="text-[10px] font-semibold text-center text-[#3C4B44]">
                              {st}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Floating Cart Bar */}
      {cartCount > 0 && (
        <div className="fixed bottom-4 inset-x-4 z-30 max-w-6xl mx-auto">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="w-full rounded-2xl bg-[#132A22] text-[#F6F3EB] border border-[#C89D54] px-5 py-3.5 flex items-center justify-between shadow-2xl cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5 text-sm font-bold">
              <ShoppingBag className="w-4 h-4 text-[#C89D54]" />
              Order for {activeLocationLabel} ({cartCount} items)
            </span>
            <span className="text-sm font-extrabold text-[#E9C98B] tabular-nums">
              {cartTotal.toLocaleString()} ETB
            </span>
          </button>
        </div>
      )}

      {/* Order Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-40 bg-black/55 flex justify-end">
          <form
            onSubmit={handlePlaceOrder}
            className="bg-[#FAF8F3] w-full max-w-md h-full p-5 flex flex-col justify-between gap-4 overflow-y-auto"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#E3DCC8] pb-3">
                <div>
                  <h3 className="font-bold text-base">Confirm Order</h3>
                  <p className="text-xs text-[#5B6B63]">{activeLocationLabel}</p>
                </div>
                <button type="button" onClick={() => setCartOpen(false)}>
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-2">
                {cart.map(({ item, qty }) => (
                  <div
                    key={item.id}
                    className="bg-white rounded-xl border border-[#E3DCC8] p-3 flex items-center justify-between"
                  >
                    <div>
                      <p className="text-sm font-semibold">{item.name}</p>
                      <p className="text-xs text-[#5B6B63] tabular-nums">
                        {(item.price * qty).toLocaleString()} ETB
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => updateQty(item.id, -1)} className="p-1 rounded border">
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-sm font-bold w-5 text-center">{qty}</span>
                      <button type="button" onClick={() => updateQty(item.id, 1)} className="p-1 rounded bg-[#132A22] text-white">
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-[#E3DCC8] pt-4 space-y-3">
              <div className="flex justify-between font-bold text-base">
                <span>Total</span>
                <span className="tabular-nums">{cartTotal.toLocaleString()} ETB</span>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-[#132A22] text-[#E9C98B] font-bold text-sm disabled:opacity-50"
              >
                {submitting ? "Sending Order..." : "Submit Order to Kitchen & DB"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tracker Modal */}
      {trackerOpen && (
        <div className="fixed inset-0 z-40 bg-black/55 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E3DCC8] w-full max-w-lg max-h-[80vh] overflow-y-auto p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E3DCC8] pb-3">
              <div className="flex items-center gap-2">
                <ChefHat className="w-5 h-5 text-[#C89D54]" />
                <h3 className="font-bold text-base">Live Order Status</h3>
              </div>
              <button type="button" onClick={() => setTrackerOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            {liveOrders.length === 0 ? (
              <p className="text-sm text-[#5B6B63]">No orders tracked yet.</p>
            ) : (
              liveOrders.map((o) => (
                <div key={o.id} className="rounded-xl border border-[#E3DCC8] p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm">{o.id}</span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#132A22]">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#C89D54]" />
                      {o.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#5B6B63]">
                    {o.location} · {o.total.toLocaleString()} ETB
                  </p>
                </div>
              ))
              
            )}
          </div>
        </div>
      )}
    </div>
  );
}