import React from 'react';

export default function MenuCard({ item, onAddToCart, inCartQty, onUpdateQty }) {
  return (
    <div className="bg-slate-800/70 border border-slate-700/80 rounded-2xl overflow-hidden shadow-xl hover:border-amber-500/50 transition-all flex flex-col justify-between group">
      <div>
        <div className="relative h-48 overflow-hidden bg-slate-900">
          <img
            src={item.image}
            alt={item.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <span className="absolute top-3 right-3 bg-slate-950/80 backdrop-blur-md text-amber-400 border border-amber-500/30 text-xs font-bold px-2.5 py-1 rounded-full">
            {item.badge}
          </span>
        </div>
        <div className="p-5">
          <div className="flex justify-between items-start gap-2 mb-2">
            <h3 className="text-lg font-bold text-white group-hover:text-amber-400 transition-colors">
              {item.name}
            </h3>
            <span className="text-amber-400 font-extrabold text-sm whitespace-nowrap bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20">
              {item.price} ETB
            </span>
          </div>
          <p className="text-slate-400 text-xs leading-relaxed line-clamp-2">
            {item.description}
          </p>
        </div>
      </div>

      <div className="p-5 pt-0">
        {inCartQty ? (
          <div className="flex items-center justify-between bg-slate-900 border border-amber-500/40 rounded-xl p-1.5">
            <button
              onClick={() => onUpdateQty(item.id, -1)}
              className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold"
            >
              -
            </button>
            <span className="text-sm font-bold text-amber-400">{inCartQty} in Order</span>
            <button
              onClick={() => onUpdateQty(item.id, 1)}
              className="w-9 h-9 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold"
            >
              +
            </button>
          </div>
        ) : (
          <button
            onClick={() => onAddToCart(item)}
            className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 active:scale-[0.98] text-white font-semibold text-xs rounded-xl transition-all shadow-md shadow-amber-600/20"
          >
            + Add to Order
          </button>
        )}
      </div>
    </div>
  );
}