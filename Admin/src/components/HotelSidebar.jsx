import React from "react";
import {
  ShieldCheck,
  Wallet,
  ConciergeBell,
  DoorOpen,
  ChefHat,
  QrCode,
  Users,
  ClipboardList,
  UtensilsCrossed,
  BarChart3,
  Repeat,
  X,
} from "lucide-react";

const ROLE_VIEWS = [
  { id: "admin", label: "Admin Dashboard", icon: ShieldCheck },
  { id: "cashier", label: "Cashier", icon: Wallet },
  { id: "waiter", label: "Waiter", icon: ConciergeBell },
  { id: "reception", label: "Reception", icon: DoorOpen },
  { id: "kitchen", label: "Kitchen", icon: ChefHat },
  { id: "qr-codes", label: "QR Codes", icon: QrCode },
];

const ADMIN_TASKS = [
  { id: "orders", label: "Live Orders & Tickets", icon: ClipboardList },
  { id: "menu", label: "Menu & Pricing", icon: UtensilsCrossed },
  { id: "users", label: "User Management", icon: Users },
  { id: "reports", label: "Sales & Graphs", icon: BarChart3 },
];

export default function HotelSidebar({
  activeView,
  onSelectView,
  currentUser = "Admin · Administrator",
  onSwitchUser,
  open = false,
  onClose,
  badges = {},
}) {
  const renderItem = ({ id, label, icon: Icon }) => {
    const active = activeView === id;
    const count = badges[id] || 0;

    return (
      <button
        key={id}
        type="button"
        onClick={() => {
          onSelectView(id);
          onClose?.();
        }}
        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition text-left ${
          active
            ? "bg-[#C89D54] text-[#132A22] font-semibold shadow-sm"
            : "text-[#E8E2D5] hover:bg-white/10"
        }`}
      >
        <span className="flex items-center gap-3 min-w-0">
          <Icon className="w-4 h-4 shrink-0" />
          <span className="truncate">{label}</span>
        </span>
        {count > 0 && (
          <span
            className={`text-xs px-2 py-0.5 rounded-full tabular-nums ${
              active
                ? "bg-[#132A22] text-[#F6F3EB]"
                : "bg-[#C89D54]/20 text-[#E9C98B]"
            }`}
          >
            {count}
          </span>
        )}
      </button>
    );
  };

  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-30 bg-black/45 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 shrink-0 bg-[#132A22] text-[#F6F3EB] flex flex-col justify-between border-r border-[#244439] transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="overflow-y-auto">
          <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#C89D54]">
                Debredamo Hotel
              </p>
              <h2 className="text-base font-semibold">Operations Menu</h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="lg:hidden p-1.5 rounded-lg hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-3 space-y-5">
            <div>
              <p className="px-3.5 pb-1.5 text-[11px] uppercase tracking-wider text-[#9FB3A9]">
                Portals & Stations
              </p>
              <nav className="space-y-1">{ROLE_VIEWS.map(renderItem)}</nav>
            </div>

            <div>
              <p className="px-3.5 pb-1.5 text-[11px] uppercase tracking-wider text-[#9FB3A9]">
                Management Tasks
              </p>
              <nav className="space-y-1">{ADMIN_TASKS.map(renderItem)}</nav>
            </div>
          </div>
        </div>

        <div className="p-3.5 border-t border-white/10 space-y-2.5 bg-[#0F221B]">
          <div className="px-1">
            <p className="text-[11px] text-[#9FB3A9]">Active Session</p>
            <p className="text-xs font-medium text-white truncate">{currentUser}</p>
          </div>
          <button
            type="button"
            onClick={onSwitchUser}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold border border-[#C89D54]/60 text-[#E9C98B] hover:bg-[#C89D54]/15 transition"
          >
            <Repeat className="w-3.5 h-3.5" />
            Switch User
          </button>
        </div>
      </aside>
    </>
  );
}