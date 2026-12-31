import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Wine,
  BedDouble,
  UtensilsCrossed,
  ArrowRight,
  Clock,
  RefreshCw,
  Sparkles,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";
const TRACKED_ORDERS_KEY = "debredamo_guest_order_codes_v1";

const ROOM_PREVIEW_IMAGE =
  "https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=900&q=80";

const STATUS_STEPS = ["Pending", "Accepted", "Preparing", "Served", "Paid"];

function normalizeVenue(rawVenue) {
  const v = String(rawVenue || "").toLowerCase().trim();
  if (v === "vip-bar" || v === "vip" || v === "bar" || v === "lounge") {
    return "vip-bar";
  }
  if (v === "room" || v === "room-service" || v === "rooms" || v === "suite") {
    return "room-service";
  }
  if (v === "restaurant" || v === "dining" || v === "table") {
    return "restaurant";
  }
  return null;
}

function normalizeStatus(status) {
  const s = String(status || "Pending").toLowerCase();
  if (s.includes("reject") || s.includes("declin")) return "Rejected";
  if (s.includes("paid") || s.includes("complet")) return "Paid";
  if (s.includes("serv")) return "Served";
  if (s.includes("prep")) return "Preparing";
  if (s.includes("accept")) return "Accepted";
  return "Pending";
}

function loadTrackedCodes() {
  try {
    const raw = JSON.parse(localStorage.getItem(TRACKED_ORDERS_KEY) || "[]");
    return Array.isArray(raw) ? raw.map(String) : [];
  } catch {
    return [];
  }
}

export default function GuestLandingPage({
  onSelectVenue,
  logoSrc = "/debredamo-logo.png",
}) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const qrVip = searchParams.get("vip") || "VIP Lounge 02";
  const qrRoom = searchParams.get("room") || "304";
  const qrTable = searchParams.get("table") || "Table 04";

  const highlightedVenue = useMemo(() => {
    const explicit = normalizeVenue(searchParams.get("venue"));
    if (explicit) return explicit;
    if (searchParams.get("room")) return "room-service";
    if (searchParams.get("vip")) return "vip-bar";
    if (searchParams.get("table")) return "restaurant";
    return null;
  }, [searchParams]);

  const [trackedOrders, setTrackedOrders] = useState([]);
  const [syncingOrders, setSyncingOrders] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  const cards = useMemo(
    () => [
      {
        id: "vip-bar",
        pill: qrVip,
        title: "VIP BAR",
        description:
          "Signature cocktails, fine spirits, lounge pours & light bites",
        cta: "OPEN VIP BAR",
        Icon: Wine,
        to: `/menu?venue=vip-bar&vip=${encodeURIComponent(qrVip)}`,
        params: { venue: "vip-bar", location: qrVip, sourceType: "vip" },
      },
      {
        id: "room-service",
        pill: `ROOM ${qrRoom}`,
        title: "ROOM SERVICE",
        description:
          "Delivered discreetly to your room day and night · 115 rooms available",
        cta: "OPEN ROOM SERVICE",
        Icon: BedDouble,
        to: `/menu?venue=room-service&room=${encodeURIComponent(qrRoom)}`,
        params: {
          venue: "room-service",
          location: `Room ${qrRoom}`,
          room: qrRoom,
          sourceType: "room",
        },
      },
      {
        id: "restaurant",
        pill: qrTable,
        title: "RESTAURANT",
        description:
          "Traditional Ethiopian specialties, chef platters & fresh coffee",
        cta: "OPEN RESTAURANT",
        Icon: UtensilsCrossed,
        to: `/menu?venue=restaurant&table=${encodeURIComponent(qrTable)}`,
        params: { venue: "restaurant", location: qrTable, sourceType: "table" },
      },
    ],
    [qrVip, qrRoom, qrTable]
  );

  const fetchTrackedOrders = useCallback(async () => {
    const codes = loadTrackedCodes();
    if (codes.length === 0) {
      setTrackedOrders([]);
      return;
    }
    setSyncingOrders(true);
    try {
      const res = await fetch(`${API_BASE}/api/orders`);
      if (!res.ok) return;
      const rows = await res.json();
      if (!Array.isArray(rows)) return;

      const matched = rows
        .filter((o) => codes.includes(String(o.order_code || o.id)))
        .map((o) => ({
          id: String(o.order_code || o.id),
          location: o.location_label || o.locationLabel || "Debredamo",
          status: normalizeStatus(o.status),
          rejectReason: o.reject_reason || o.rejectReason || "",
          total: Number(o.total_etb ?? o.totalPrice ?? 0),
          updatedAt: o.updated_at || o.time || "Live",
        }));
      setTrackedOrders(matched);
    } catch {
      // keep existing UI list on transient error
    } finally {
      setSyncingOrders(false);
    }
  }, []);

  useEffect(() => {
    fetchTrackedOrders();
  }, [fetchTrackedOrders]);

  useEffect(() => {
    let es = null;
    try {
      es = new EventSource(`${API_BASE}/api/events`);
      es.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data?.type === "ORDER_DECISION" || data?.type === "NEW_QR_ORDER") {
            fetchTrackedOrders();
          }
        } catch {
          // ignore heartbeat
        }
      };
    } catch {
      // SSE optional
    }
    const interval = window.setInterval(fetchTrackedOrders, 10000);
    return () => {
      if (es) es.close();
      window.clearInterval(interval);
    };
  }, [fetchTrackedOrders]);

  function handleOpenCard(card) {
    if (typeof onSelectVenue === "function") {
      onSelectVenue(card.params);
    }
    navigate(card.to);
  }

  return (
    <div className="min-h-screen bg-[#0E2019] text-[#F6F3EB] flex flex-col">
      {/* Forest Green & Champagne Gold Hero */}
      <header className="relative overflow-hidden border-b border-[#C89D54]/25 bg-gradient-to-b from-[#132A22] via-[#10241D] to-[#0E2019]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-9 text-center space-y-4">
          <div className="mx-auto h-16 w-16 rounded-2xl bg-[#F6F3EB] border-2 border-[#C89D54] shadow-lg flex items-center justify-center overflow-hidden">
            {!logoFailed ? (
              <img
                src={logoSrc}
                alt="Debredamo Hotel Crest"
                className="h-full w-full object-contain p-1.5"
                onError={() => setLogoFailed(true)}
              />
            ) : (
              <span className="text-2xl font-black text-[#132A22] tracking-tight">
                D
              </span>
            )}
          </div>

          <div className="inline-flex items-center gap-2 rounded-full bg-[#C89D54]/15 border border-[#C89D54]/45 px-4 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-[#E9C98B]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Debredamo Hospitality Group</span>
          </div>

          <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold tracking-tight text-[#F6F3EB]">
            Room, VIP Bar &amp; Restaurant Menu
          </h1>

          <p className="max-w-2xl mx-auto text-sm sm:text-base text-[#C7D4CE]">
            Welcome to Debredamo Hotel Digital Menu &amp; Room Service. Select your
            QR destination below to order directly from our kitchen, lounge, or
            115-room directory.
          </p>
        </div>
      </header>

      {/* Main Service Selector */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
        <div className="text-center space-y-1.5">
          <span className="inline-block rounded-full bg-[#19372C] border border-[#C89D54]/35 px-4 py-1 text-xs font-semibold text-[#E9C98B]">
            Select Your Dining or Service Link
          </span>
          <p className="text-xs sm:text-sm text-[#B8C7C0]">
            Tap one of the links below to open that menu directly and send orders to
            our team.
          </p>
        </div>

        {/* 3 Aligned Brand Cards */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          {cards.map((card) => {
            const Icon = card.Icon;
            const isHighlighted = highlightedVenue === card.id;
            const isRoomCard = card.id === "room-service";

            return (
              <article
                key={card.id}
                className={`group rounded-3xl bg-[#132A22] border flex flex-col justify-between overflow-hidden transition duration-200 ${
                  isHighlighted
                    ? "border-[#C89D54] ring-2 ring-[#C89D54]/40 shadow-2xl"
                    : "border-[#C89D54]/25 hover:border-[#C89D54]/70 shadow-lg"
                }`}
              >
                <div>
                  {isRoomCard && (
                    <div className="relative h-32 w-full overflow-hidden border-b border-[#C89D54]/20">
                      <img
                        src={ROOM_PREVIEW_IMAGE}
                        alt="Debredamo Hotel Suite"
                        className="h-full w-full object-cover group-hover:scale-105 transition duration-500"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#132A22] via-[#132A22]/30 to-transparent" />
                      <span className="absolute bottom-2.5 left-3.5 rounded-full bg-[#0E2019]/90 border border-[#C89D54]/40 px-2.5 py-0.5 text-[10px] font-semibold text-[#E9C98B]">
                        115 Rooms · Floors 1–5
                      </span>
                    </div>
                  )}

                  <div className="p-6 text-center space-y-3">
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-[#C89D54]/15 border border-[#C89D54]/40 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#E9C98B]">
                      <Icon className="w-3.5 h-3.5" />
                      <span>{card.pill}</span>
                    </div>

                    <h2 className="text-xl sm:text-2xl font-extrabold tracking-wide text-[#E9C98B]">
                      {card.title}
                    </h2>

                    <p className="text-sm text-[#D3DDD8] leading-relaxed min-h-[3.25rem]">
                      {card.description}
                    </p>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-2 flex justify-center">
                  <button
                    type="button"
                    onClick={() => handleOpenCard(card)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#C89D54] hover:bg-[#d8b36b] text-[#132A22] font-extrabold text-xs sm:text-sm tracking-wide px-5 py-3 transition cursor-pointer"
                  >
                    <span>{card.cta}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </section>

        {/* Compact Live Order Tracking Strip */}
        <section className="rounded-3xl bg-[#132A22] border border-[#C89D54]/30 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-[#C89D54]/15 text-[#E9C98B]">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#F6F3EB]">
                  Track Active Orders
                </h3>
                <p className="text-xs text-[#B8C7C0]">
                  Live status from Kitchen, Reception, Waiter &amp; Cashier
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={fetchTrackedOrders}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#C89D54]/40 bg-[#0E2019] hover:bg-[#19372C] px-3.5 py-2 text-xs font-semibold text-[#E9C98B] cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${syncingOrders ? "animate-spin" : ""}`}
              />
              <span>Refresh Status</span>
            </button>
          </div>

          {trackedOrders.length === 0 ? (
            <div className="rounded-2xl bg-[#0E2019]/80 border border-white/10 px-4 py-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#B8C7C0]">
              <span>
                No active QR orders tracked on this device yet. Open a venue above to
                place an order.
              </span>
              <button
                type="button"
                onClick={() => handleOpenCard(cards[2])}
                className="text-[#E9C98B] font-semibold underline cursor-pointer"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {trackedOrders.map((ord) => {
                const isRejected = ord.status === "Rejected";
                const activeIdx = Math.max(0, STATUS_STEPS.indexOf(ord.status));
                return (
                  <div
                    key={ord.id}
                    className="rounded-2xl bg-[#0E2019] border border-[#C89D54]/25 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-sm font-bold text-[#F6F3EB]">
                          {ord.id}
                        </span>
                        <span className="text-xs text-[#B8C7C0] ml-2">
                          {ord.location} · {ord.total.toLocaleString()} ETB
                        </span>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          isRejected
                            ? "bg-rose-500/20 text-rose-200 border border-rose-400/30"
                            : "bg-[#C89D54]/20 text-[#E9C98B] border border-[#C89D54]/40"
                        }`}
                      >
                        {isRejected ? (
                          <AlertCircle className="w-3 h-3" />
                        ) : (
                          <CheckCircle2 className="w-3 h-3" />
                        )}
                        {ord.status}
                      </span>
                    </div>

                    {isRejected ? (
                      <p className="text-xs text-rose-200">
                        Declined{ord.rejectReason ? `: ${ord.rejectReason}` : "."}
                      </p>
                    ) : (
                      <div className="grid grid-cols-5 gap-1">
                        {STATUS_STEPS.map((step, i) => (
                          <div key={step} className="space-y-1">
                            <div
                              className={`h-1.5 rounded-full ${
                                i <= activeIdx ? "bg-[#C89D54]" : "bg-white/15"
                              }`}
                            />
                            <p className="text-[10px] text-center text-[#B8C7C0] font-medium">
                              {step}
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
    </div>
  );
}
