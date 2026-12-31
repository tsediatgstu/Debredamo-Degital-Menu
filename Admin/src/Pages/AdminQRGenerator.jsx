import { useState } from "react";

function AdminQRGenerator() {
  const [tableNumber, setTableNumber] = useState("Table 01");
  const [menuBaseUrl, setMenuBaseUrl] = useState("http://localhost:5173/menu");

  const fullUrl = `${menuBaseUrl.trim().replace(/\/+$/, "")}?table=${encodeURIComponent(
    tableNumber.trim() || "General"
  )}`;
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(
    fullUrl
  )}`;

  return (
    <div className="space-y-6">
      <div className="no-print rounded-2xl bg-slate-900 text-white p-5 sm:p-6 border border-slate-800">
        <span className="inline-block rounded-full bg-amber-500/20 border border-amber-400/30 px-3 py-0.5 text-xs font-semibold text-amber-300 mb-2">
          Guest Table Access
        </span>
        <h1 className="text-xl sm:text-2xl font-bold">Table QR Code Generator</h1>
        <p className="text-xs sm:text-sm text-slate-300 mt-1">
          Generate and print scannable QR codes linked to each dining table.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Controls */}
        <div className="no-print rounded-2xl bg-white p-5 sm:p-6 border border-slate-200 shadow-xs space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Table / Room Label
            </label>
            <input
              type="text"
              value={tableNumber}
              onChange={(e) => setTableNumber(e.target.value)}
              placeholder="e.g. Table 05 or VIP Lounge"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-amber-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Client Menu URL
            </label>
            <input
              type="text"
              value={menuBaseUrl}
              onChange={(e) => setMenuBaseUrl(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-amber-600 focus:outline-none"
            />
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 break-all">
            <span className="font-semibold text-slate-800">Encoded Link: </span>
            {fullUrl}
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="w-full rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold py-2.5 px-4 text-sm transition cursor-pointer"
          >
            Print Table Card
          </button>
        </div>

        {/* Printable Table Card */}
        <div className="rounded-2xl bg-white p-6 sm:p-8 border border-slate-200 shadow-xs flex flex-col items-center text-center justify-center">
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-800 mb-2">
            Debredamo Hotel
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            {tableNumber || "Guest Table"}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 mb-5">
            Scan to view our digital menu
          </p>

          <div className="rounded-2xl border-2 border-slate-900 p-3 bg-white">
            <img
              src={qrImageUrl}
              alt={`QR Code for ${tableNumber}`}
              className="h-44 w-44 sm:h-52 sm:w-52 object-contain"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export { AdminQRGenerator };
export default AdminQRGenerator;