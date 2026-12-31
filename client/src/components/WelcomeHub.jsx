import React from 'react';

export default function WelcomeHub({ onSelectSection, onOpenQRGenerator }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950 text-white flex flex-col justify-between p-6 sm:p-12">
      <div className="max-w-3xl mx-auto text-center my-auto w-full">
        <div className="inline-block p-3 bg-emerald-500/10 rounded-2xl border border-emerald-500/30 mb-6 shadow-xl">
          <img src="/logo.png" alt="Debredamo Logo" className="h-16 mx-auto object-contain" />
        </div>

        <span className="text-emerald-400 text-xs font-bold tracking-widest uppercase px-4 py-1.5 bg-emerald-900/40 rounded-full border border-emerald-700/50">
          Debredamo Luxury Hotel & Resort
        </span>

        <h1 className="text-3xl sm:text-5xl font-extrabold text-white mt-4 tracking-tight">
          Welcome to Digital Hotel Menu
        </h1>
        <p className="text-slate-300 text-sm sm:text-base mt-3 max-w-xl mx-auto">
          Please select your service area below to browse our professional menus or call staff instantly.
        </p>

        {/* 3 Main QR Target Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8">
          <button
            onClick={() => onSelectSection('room_service')}
            className="group p-6 bg-slate-800/80 hover:bg-emerald-600 border border-slate-700 hover:border-emerald-500 rounded-2xl shadow-xl transition-all text-center flex flex-col items-center"
          >
            <span className="text-4xl mb-3 group-hover:scale-110 transition-transform">🛎️</span>
            <h3 className="text-base font-bold text-white">Room Service</h3>
            <p className="text-xs text-slate-400 group-hover:text-emerald-100 mt-1">In-room dining & 24/7 refreshments</p>
          </button>

          <button
            onClick={() => onSelectSection('bar')}
            className="group p-6 bg-slate-800/80 hover:bg-emerald-600 border border-slate-700 hover:border-emerald-500 rounded-2xl shadow-xl transition-all text-center flex flex-col items-center"
          >
            <span className="text-4xl mb-3 group-hover:scale-110 transition-transform">🍹</span>
            <h3 className="text-base font-bold text-white">VIP Bar & Lounge</h3>
            <p className="text-xs text-slate-400 group-hover:text-emerald-100 mt-1">Cocktails, wines & beverages</p>
          </button>

          <button
            onClick={() => onSelectSection('restaurant')}
            className="group p-6 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 hover:border-emerald-500 rounded-2xl shadow-xl transition-all text-center flex flex-col items-center"
          >
            <span className="text-4xl mb-3 group-hover:scale-110 transition-transform">🍽️</span>
            <h3 className="text-base font-bold text-white">Restaurant Menu</h3>
            <p className="text-xs text-slate-400 group-hover:text-emerald-100 mt-1">Traditional dishes & grill specials</p>
          </button>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800 flex justify-center gap-4">
          <button
            onClick={onOpenQRGenerator}
            className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-xs font-semibold rounded-xl border border-slate-700 transition-all text-slate-300"
          >
            🖨️ Open QR Code Studio
          </button>
        </div>
      </div>

      <footer className="text-center text-xs text-slate-500">
        © 2026 Debredamo Hospitality Group. All rights reserved.
      </footer>
    </div>
  );
}