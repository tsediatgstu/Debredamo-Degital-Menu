import React from "react";

export default function Header({ tableLabel, venueLabel, onChangeVenue }) {
  return (
    <header className="relative overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 px-4 py-8 sm:py-9 border-b border-amber-500/20 text-center text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_at_top,rgba(245,158,11,0.16),transparent_70%)]"
      />

      <div className="relative z-10 mx-auto max-w-3xl flex flex-col items-center">
        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/95 p-2 shadow-lg ring-1 ring-amber-400/40">
          <img
            src="/logo.png"
            alt="Debredamo Hospitality Group Logo"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
            className="h-full w-full object-contain"
          />
        </div>

        <span className="inline-flex items-center rounded-full border border-amber-400/30 bg-amber-500/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-amber-300">
          Debredamo Hospitality Group
        </span>

        <h1 className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          {venueLabel ? `${venueLabel} Menu` : "Room, VIP Bar & Restaurant Menu"}
        </h1>

        <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
          {tableLabel && (
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-slate-800/90 px-4 py-1.5 text-xs font-semibold text-amber-200">
              <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
              {tableLabel}
            </span>
          )}
          {onChangeVenue && (
            <button
              type="button"
              onClick={onChangeVenue}
              className="rounded-full border border-slate-700 bg-slate-800/70 hover:bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition cursor-pointer"
            >
              Switch Venue
            </button>
          )}
        </div>
      </div>
    </header>
  );
}