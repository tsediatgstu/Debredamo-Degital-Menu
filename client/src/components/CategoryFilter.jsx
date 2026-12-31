import React from "react";

const categories = [
  { name: "All", image: "/images/breakfast.png" },
  { name: "Breakfast", image: "/images/breakfast.png" },
  { name: "Lunch", image: "/images/lunch.png" },
  { name: "Dinner", image: "/images/dinner.jpg" },
  { name: "Drinks", image: "/images/drinks.jpg" },
  { name: "Coffee", image: "/images/coffee.jpg" },
  { name: "Dessert", image: "/images/dessert.jpg" },
];

export default function CategoryFilter({ selected = "All", onSelect }) {
  return (
    <nav className="mx-auto max-w-7xl px-4 py-6" aria-label="Menu categories">
      <div className="flex items-center gap-3 overflow-x-auto pb-2 pt-1 scrollbar-none sm:justify-center">
        {categories.map((cat) => {
          const isActive = selected === cat.name;

          return (
            <button
              key={cat.name}
              type="button"
              aria-pressed={isActive}
              onClick={() => onSelect(cat.name)}
              className={`whitespace-nowrap px-6 py-2.5 text-xs font-bold uppercase tracking-wider transition-all duration-200 border ${
                isActive
                  ? "bg-[#153d2c] text-[#dfc28b] border-[#153d2c] shadow-md scale-105"
                  : "bg-white text-[#26382e] border-[#e8e5dc] hover:border-[#c6a36b] hover:text-[#153d2c]"
              }`}
            >
              {cat.name}
            </button>
          );
        })}
      </div>
    </nav>
  );
}