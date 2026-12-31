import React, { useState } from "react";
import { Menu, X, ShoppingBag, PhoneCall } from "lucide-react";

export default function Header({ cartCount = 0, onOpenCart }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[#e8e5dc] bg-[#faf9f5]/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-10">
        
        {/* BRAND / LOGO */}
        <a href="#home" className="flex items-center gap-3 group">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#c4a46a] bg-[#153d2c] font-display text-2xl text-[#d9bd83] transition group-hover:bg-[#a1834d]">
            D
          </div>
          <div>
            <h1 className="font-display text-xl font-bold tracking-wide text-[#26382e]">
              DEBREDAMO
            </h1>
            <p className="text-[9px] font-semibold tracking-[3px] text-[#a1834d] uppercase">
              112 Rooms & Hospitality
            </p>
          </div>
        </a>

        {/* DESKTOP NAVIGATION */}
        <nav className="hidden items-center gap-8 text-xs font-bold tracking-wider text-[#26382e] uppercase lg:flex">
          <a href="#home" className="hover:text-[#a1834d] transition">Home</a>
          <a href="#about" className="hover:text-[#a1834d] transition">About Us</a>
          <a href="#categories" className="hover:text-[#a1834d] transition">Digital Menu</a>
          <a href="#services" className="hover:text-[#a1834d] transition">Room Services</a>
          <a href="#contact" className="hover:text-[#a1834d] transition">Contact</a>
        </nav>

        {/* HEADER ACTIONS */}
        <div className="flex items-center gap-4">
          <button
            onClick={onOpenCart}
            className="flex items-center gap-2 bg-[#153d2c] px-5 py-2.5 text-xs font-bold tracking-wider text-white transition hover:bg-[#a1834d] relative"
            aria-label="View room order tray"
          >
            <ShoppingBag size={16} className="text-[#dfc28b]" />
            <span className="hidden sm:inline">ORDER TRAY</span>
            {cartCount > 0 && (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#dfc28b] text-[10px] font-bold text-[#153d2c]">
                {cartCount}
              </span>
            )}
          </button>

          {/* MOBILE TOGGLE BUTTON */}
          <button
            className="text-[#26382e] lg:hidden p-1"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* MOBILE NAVIGATION DRAWER */}
      {mobileMenuOpen && (
        <div className="border-t border-[#e8e5dc] bg-[#faf9f5] px-6 py-5 lg:hidden">
          <nav className="flex flex-col space-y-3 text-sm font-medium">
            {[
              ["Home", "#home"],
              ["About Us", "#about"],
              ["Digital Menu", "#categories"],
              ["Room Services", "#services"],
              ["Contact & Support", "#contact"],
            ].map(([label, link]) => (
              <a
                key={label}
                href={link}
                onClick={() => setMobileMenuOpen(false)}
                className="border-b border-[#e8e5dc] pb-2 text-[#26382e] hover:text-[#a1834d]"
              >
                {label}
              </a>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}