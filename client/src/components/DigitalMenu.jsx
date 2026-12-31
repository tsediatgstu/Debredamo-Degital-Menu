import { useState } from "react";

const VENUES = [
  { id: "room", label: "Room", prefix: "Room", defaultNum: "304" },
  { id: "vip-bar", label: "VIP Bar", prefix: "VIP Lounge", defaultNum: "02" },
  { id: "restaurant", label: "Restaurant", prefix: "Table", defaultNum: "04" },
];

export default function AdminQRGenerator() {
  const [origin, setOrigin] = useState(window.location.origin);
  const [venue, setVenue] = useState("restaurant");
  const [unit, setUnit] = useState("04");

  const active = VENUES.find((v) => v.id === venue) || VENUES[2];
  const label = `${active.prefix} ${unit.trim() || active.defaultNum}`;
  const param = venue === "room" ? "room" : "table";
  const url = `${origin.replace(/\/+$/, "")}/?venue=${venue}&${param}=${encodeURIComponent(label)}`;
  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=10&data=${encodeURIComponent(url)}`;

  return (
    <div className="rounded-2xl bg-slate-900 text-white p-5 border border-slate-800 space-y-4">
      <h2 className="text-lg font-bold text-amber-400">QR Code Generator</h2>

      <div className="flex flex-wrap gap-2">
        {VENUES.map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => {
              setVenue(v.id);
              setUnit(v.defaultNum);
            }}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer ${
              venue === v.id
                ? "bg-amber-500 text-slate-950"
                : "bg-slate-800 text-slate-300"
            }`}
          >
            {v.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input
          type="text"
          value={origin}
          onChange={(e) => setOrigin(e.target.value)}
          placeholder="http://localhost:5173"
          className="rounded-xl bg-slate-800 border border-slate-700 px-3 py-2 text-xs text-white"
        />
        <input
          type="text"
          value={unit}
          onChange={(e) => setUnit(e.target.value)}
          placeholder={active.defaultNum}
          className="rounded-xl bg-slate-800 border border-slate-700 px-3 py-2 text-xs text-white"
        />
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4 pt-2">
        <img src={qrSrc} alt={label} className="h-44 w-44 rounded-xl bg-white p-2" />
        <div className="space-y-2 text-xs break-all">
          <p className="font-bold text-amber-300">{label}</p>
          <p className="font-mono text-slate-300">{url}</p>
        </div>
      </div>
    </div>
  );
}