import React, { useState } from "react";
import {
  Coffee,
  Utensils,
  Wine,
  ShoppingBag,
  Menu as MenuIcon,
  X,
  Plus,
  Minus,
  CheckCircle2,
  Phone,
  MapPin,
  Clock,
  Star
} from "lucide-react";

// Responsive Category List
const categories = [
  { name: "All", image: "/images/breakfast.png" },
  { name: "Breakfast", image: "/images/breakfast.png" },
  { name: "Lunch", image: "/images/lunch.png" },
  { name: "Dinner", image: "/images/dinner.jpg" },
  { name: "Drinks", image: "/images/drinks.jpg" },
  { name: "Coffee", image: "/images/coffee.jpg" },
  { name: "Dessert", image: "/images/dessert.jpg" },
];

// Sample Localized Items
const menuItems = [
  {
    id: 1,
    category: "Breakfast",
    name: "Traditional Ethiopian Breakfast",
    description: "Injera firfir with spiced butter, berbere, and fresh organic curd cheese (ayib).",
    price: 280,
    image: "/images/breakfast.png",
    tag: "Guest Favorite",
  },
  {
    id: 2,
    category: "Coffee",
    name: "Traditional Jebena Coffee Brew",
    description: "Aromatic freshly roasted wild coffee served in a traditional clay jebena.",
    price: 80,
    image: "/images/coffee.jpg",
    tag: "Must Try",
  },
  {
    id: 3,
    category: "Lunch",
    name: "Debre Damo Special Doro Tibs",
    description: "Tender cubed chicken sauteed with rosemary, onions, garlic, and seasoned hot pepper.",
    price: 450,
    image: "/images/lunch.png",
    tag: "Chef's Choice",
  },
  {
    id: 4,
    category: "Dinner",
    name: "Prime Grilled Ribeye",
    description: "Highland beef cooked with garlic herb butter and served with roasted potatoes.",
    price: 650,
    image: "/images/dinner.jpg",
    tag: "Premium",
  },
  {
    id: 5,
    category: "Drinks",
    name: "Fresh Avocado & Mango Smoothie",
    description: "Layered seasonal fresh fruit smoothie topped with lime.",
    price: 150,
    image: "/images/drinks.jpg",
    tag: "Refreshing",
  },
  {
    id: 6,
    category: "Dessert",
    name: "House Specialty Dessert",
    description: "Delicious sweet treat crafted by our pastry chef.",
    price: 180,
    image: "/images/dessert.jpg",
    tag: "Sweet Delight",
  },
];

export default function App() {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [roomNumber, setRoomNumber] = useState("");
  const [orderPlaced, setOrderPlaced] = useState(false);

  // Cart Functions
  const addToCart = (item) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      if (existing) {
        return prev.map((i) => (i.id === item.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { ...item, qty: 1 }];
    });
  };

  const updateQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const totalCartPrice = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const totalItemsCount = cart.reduce((sum, item) => sum + item.qty, 0);

  const filteredItems =
    selectedCategory === "All"
      ? menuItems
      : menuItems.filter((i) => i.category === selectedCategory);

  const handleCheckout = (e) => {
    e.preventDefault();
    if (!roomNumber) {
      alert("Please enter your Room Number (1 - 112)");
      return;
    }
    setOrderPlaced(true);
    setTimeout(() => {
      setCart([]);
    }, 500);
  };

  return (
    <div className="min-h-screen bg-[#faf9f5] text-[#26382e] font-sans relative pb-20 sm:pb-0">
      
      {/* 1. RESPONSIVE NAVIGATION HEADER */}
      <header className="sticky top-0 z-40 border-b border-[#e8e5dc] bg-[#faf9f5]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-10">
          <a href="#" className="flex items-center gap-3">
            <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full border border-[#c4a46a] bg-[#153d2c] font-display text-xl sm:text-2xl text-[#d9bd83]">
              D
            </div>
            <div>
              <h1 className="font-display text-lg sm:text-xl font-bold tracking-wide text-[#26382e]">
                DEBREDAMO
              </h1>
              <p className="text-[8px] sm:text-[9px] font-semibold tracking-[2px] text-[#a1834d] uppercase">
                Digital Menu Portal
              </p>
            </div>
          </a>

          {/* Desktop Navigation Links */}
          <nav className="hidden items-center gap-8 text-xs font-bold tracking-wider text-[#26382e] uppercase lg:flex">
            <a href="#home" className="hover:text-[#a1834d] transition">Home</a>
            <a href="#menu" className="hover:text-[#a1834d] transition">Our Menu</a>
            <a href="#contact" className="hover:text-[#a1834d] transition">Contact Desk</a>
          </nav>

          {/* Desktop & Tablet Order Tray Button */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsCartOpen(true)}
              className="flex items-center gap-2 bg-[#153d2c] px-4 py-2.5 text-xs font-bold tracking-wider text-white transition hover:bg-[#a1834d]"
            >
              <ShoppingBag size={16} className="text-[#dfc28b]" />
              <span className="hidden sm:inline">VIEW ORDER</span>
              {totalItemsCount > 0 && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#dfc28b] text-[10px] font-bold text-[#153d2c]">
                  {totalItemsCount}
                </span>
              )}
            </button>

            {/* Mobile Hamburger Toggle */}
            <button
              className="p-1 text-[#26382e] lg:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X size={24} /> : <MenuIcon size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="border-t border-[#e8e5dc] bg-[#faf9f5] px-6 py-4 lg:hidden">
            <nav className="flex flex-col space-y-3 text-sm font-medium">
              <a href="#home" onClick={() => setMobileMenuOpen(false)}>Home</a>
              <a href="#menu" onClick={() => setMobileMenuOpen(false)}>Digital Menu</a>
              <a href="#contact" onClick={() => setMobileMenuOpen(false)}>Contact Front Desk</a>
            </nav>
          </div>
        )}
      </header>

      {/* 2. RESPONSIVE HERO BANNER */}
      <section id="home" className="relative min-h-[400px] sm:min-h-[500px] lg:min-h-[600px] overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=2000"
          alt="Debre Damo Hotel Dining"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#102b20]/90 via-[#102b20]/70 to-black/30" />

        <div className="relative mx-auto flex min-h-[400px] sm:min-h-[500px] lg:min-h-[600px] max-w-7xl items-center justify-center px-4 py-16 text-center sm:px-6 lg:px-10">
          <div className="max-w-3xl text-white">
            <div className="mb-4 flex items-center justify-center gap-2 text-[10px] sm:text-xs font-semibold tracking-[3px] text-[#e0c58f]">
              <span className="h-px w-8 bg-[#c6a36b]" />
              DEBREDAMO HOTEL & HOSPITALITY
              <span className="h-px w-8 bg-[#c6a36b]" />
            </div>

            <h2 className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold leading-tight">
              In-Room Dining & <span className="italic text-[#dfc28b] block">Digital Menu</span>
            </h2>

            <p className="mt-4 sm:mt-6 mx-auto max-w-xl text-xs sm:text-base leading-relaxed text-white/80">
              Browse our food and drinks selection dynamically on your mobile phone or tablet.
            </p>
          </div>
        </div>
      </section>

      {/* 3. RESPONSIVE CATEGORY FILTER (SCROLLABLE ON PHONES) */}
      <section id="menu" className="pt-10 bg-[#faf9f5]">
        <div className="text-center px-4">
          <p className="text-[10px] sm:text-xs font-bold tracking-[3px] text-[#a1834d] uppercase">Selection</p>
          <h2 className="mt-1 font-display text-2xl sm:text-4xl font-bold">Explore Our Menu</h2>
        </div>

        <div className="mx-auto max-w-7xl px-4 py-6">
          <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto pb-2 pt-1 scrollbar-none sm:justify-center">
            {categories.map((cat) => {
              const isActive = selectedCategory === cat.name;
              return (
                <button
                  key={cat.name}
                  onClick={() => setSelectedCategory(cat.name)}
                  className={`whitespace-nowrap px-4 py-2 sm:px-6 sm:py-2.5 text-[11px] sm:text-xs font-bold uppercase tracking-wider transition-all border ${
                    isActive
                      ? "bg-[#153d2c] text-[#dfc28b] border-[#153d2c] shadow-md scale-105"
                      : "bg-white text-[#26382e] border-[#e8e5dc] hover:border-[#c6a36b]"
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. RESPONSIVE MENU GRID (1 col mobile, 2 col tablet, 3 col desktop) */}
      <main className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-10">
        <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => (
            <article key={item.id} className="bg-white border border-[#e8e5dc] flex flex-col justify-between group overflow-hidden transition hover:shadow-lg">
              <div>
                <div className="relative h-[200px] sm:h-[220px] overflow-hidden bg-[#faf9f5]">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    onError={(e) => {
                      e.target.src = "/images/breakfast.png";
                    }}
                  />
                  {item.tag && (
                    <span className="absolute left-3 top-3 bg-[#c6a36b] px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-[#153d2c]">
                      {item.tag}
                    </span>
                  )}
                </div>

                <div className="p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-lg sm:text-xl font-bold">{item.name}</h3>
                    <span className="whitespace-nowrap text-xs sm:text-sm font-bold text-[#a1834d]">
                      {item.price} ETB
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-[#747b72]">{item.description}</p>
                </div>
              </div>

              <div className="p-5 pt-0">
                <button
                  type="button"
                  onClick={() => addToCart(item)}
                  className="w-full flex items-center justify-center gap-2 bg-[#153d2c] py-2.5 text-xs font-bold tracking-wider text-white transition hover:bg-[#a1834d]"
                >
                  <Plus size={14} /> ADD TO ORDER
                </button>
              </div>
            </article>
          ))}
        </div>
      </main>

      {/* 5. FLOATING MOBILE ORDER BAR (FOR PHONE USERS) */}
      {totalItemsCount > 0 && (
        <div className="fixed bottom-4 left-4 right-4 z-40 sm:hidden">
          <button
            onClick={() => setIsCartOpen(true)}
            className="w-full flex items-center justify-between rounded-lg bg-[#153d2c] px-5 py-3.5 text-white shadow-2xl"
          >
            <div className="flex items-center gap-2">
              <ShoppingBag size={18} className="text-[#dfc28b]" />
              <span className="text-xs font-bold uppercase tracking-wider">Order Tray ({totalItemsCount})</span>
            </div>
            <span className="text-xs font-bold text-[#dfc28b]">{totalCartPrice} ETB</span>
          </button>
        </div>
      )}

      {/* 6. ORDER DRAWER SLIDE-OVER */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white h-full flex flex-col p-6 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[#e8e5dc]">
              <h3 className="font-display text-lg font-bold">Your Room Order</h3>
              <button onClick={() => setIsCartOpen(false)} aria-label="Close tray">
                <X size={20} />
              </button>
            </div>

            {orderPlaced ? (
              <div className="py-12 text-center space-y-4">
                <CheckCircle2 className="mx-auto text-emerald-600" size={48} />
                <h4 className="font-display text-xl font-bold">Order Confirmed!</h4>
                <p className="text-xs text-[#747b72]">
                  Your order has been routed to the kitchen for Room <strong>{roomNumber}</strong>.
                </p>
                <button
                  onClick={() => {
                    setOrderPlaced(false);
                    setIsCartOpen(false);
                  }}
                  className="bg-[#153d2c] text-white px-6 py-2.5 text-xs font-bold uppercase tracking-wider"
                >
                  Done
                </button>
              </div>
            ) : cart.length === 0 ? (
              <p className="py-16 text-center text-xs text-[#747b72]">Your order tray is empty.</p>
            ) : (
              <div className="mt-6 space-y-6">
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div key={item.id} className="flex items-center justify-between border-b border-[#e8e5dc] pb-3 text-xs">
                      <div>
                        <p className="font-bold">{item.name}</p>
                        <p className="text-[#a1834d]">{item.price} ETB each</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => updateQty(item.id, -1)} className="border px-2 py-1">-</button>
                        <span className="font-bold">{item.qty}</span>
                        <button onClick={() => updateQty(item.id, 1)} className="border px-2 py-1">+</button>
                      </div>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleCheckout} className="space-y-4 border-t pt-4">
                  <div>
                    <label className="block text-[10px] font-bold tracking-wider text-[#747b72] mb-1 uppercase">
                      Room Number (1 - 112) *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Room 302"
                      value={roomNumber}
                      onChange={(e) => setRoomNumber(e.target.value)}
                      className="w-full border px-3 py-2 text-sm focus:outline-none focus:border-[#153d2c]"
                    />
                  </div>

                  <div className="flex justify-between font-display text-base pt-2 border-t">
                    <span>Total Amount:</span>
                    <span className="text-[#a1834d] font-bold">{totalCartPrice} ETB</span>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-[#153d2c] py-3 text-xs font-bold tracking-wider text-white transition hover:bg-[#a1834d]"
                  >
                    SEND ORDER TO KITCHEN
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 7. FOOTER */}
      <footer id="contact" className="bg-[#102b20] text-white py-10 px-4 sm:px-6 lg:px-10 border-t border-[#1e4635]">
        <div className="mx-auto max-w-7xl flex flex-col sm:flex-row justify-between items-center text-center sm:text-left gap-4 text-xs text-white/60">
          <p>© {new Date().getFullYear()} Debredamo Hotel. All rights reserved.</p>
          <p className="italic text-[#dfc28b]">Thank you for choosing Debredamo Hotel.</p>
        </div>
      </footer>

    </div>
  );
}