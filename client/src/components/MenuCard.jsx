import React from "react";
import { Plus } from "lucide-react";

export default function MenuCard({ item, onAddToCart }) {
  // Ensure path starts with /images/ or use default fallback
  const imageSrc = item.image ? item.image : "/images/breakfast.png";

  return (
    <article className="bg-white border border-[#e8e5dc] flex flex-col justify-between group overflow-hidden transition hover:shadow-lg">
      <div>
        {/* IMAGE CONTAINER */}
        <div className="relative h-[220px] overflow-hidden bg-[#faf9f5]">
          <img
            src={imageSrc}
            alt={item.name}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            onError={(e) => {
              // Fallback if image fails to load
              e.target.src = "/images/breakfast.png";
            }}
          />
          {item.tag && (
            <span className="absolute left-4 top-4 bg-[#c6a36b] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#153d2c]">
              {item.tag}
            </span>
          )}
        </div>

        {/* CONTENT */}
        <div className="p-6">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-display text-xl text-[#26382e]">{item.name}</h3>
            <span className="whitespace-nowrap text-sm font-bold text-[#a1834d]">
              {item.price} ETB
            </span>
          </div>
          <p className="mt-3 text-xs leading-6 text-[#747b72]">
            {item.description}
          </p>
        </div>
      </div>

      {/* ACTION BUTTON */}
      <div className="p-6 pt-0">
        <button
          type="button"
          onClick={() => onAddToCart(item)}
          className="w-full flex items-center justify-center gap-2 bg-[#153d2c] py-3 text-xs font-bold tracking-wider text-white transition hover:bg-[#a1834d]"
        >
          <Plus size={15} /> ADD TO ROOM ORDER
        </button>
      </div>
    </article>
  );
}