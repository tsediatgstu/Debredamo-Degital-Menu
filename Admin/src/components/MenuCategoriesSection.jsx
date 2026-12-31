import React, { useMemo, useState } from "react";
import { Plus, UtensilsCrossed, Tag } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function MenuCategoriesSection({
  categories = [],
  menuItems = [],
  onCatalogChange,
}) {
  const [categoryName, setCategoryName] = useState("");
  const [dishForm, setDishForm] = useState({
    name: "",
    category: "",
    price: "",
    description: "",
    venues: ["restaurant", "room"],
  });
  const [saving, setSaving] = useState(false);

  const normalizedCategories = useMemo(() => {
    const fromApi = (Array.isArray(categories) ? categories : []).map((c) =>
      typeof c === "string" ? c : c?.name
    );
    const fromItems = (Array.isArray(menuItems) ? menuItems : [])
      .map((m) => m?.category)
      .filter(Boolean);
    return Array.from(new Set([...fromApi, ...fromItems].filter(Boolean)));
  }, [categories, menuItems]);

  const activeCategoryForForm = dishForm.category || normalizedCategories[0] || "Main Dish";

  const itemsByCategory = useMemo(() => {
    const map = new Map();
    for (const cat of normalizedCategories) map.set(cat, []);
    for (const item of Array.isArray(menuItems) ? menuItems : []) {
      const cat = item?.category || "Uncategorized";
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat).push(item);
    }
    return Array.from(map.entries());
  }, [normalizedCategories, menuItems]);

  async function handleAddCategory(e) {
    e.preventDefault();
    const name = categoryName.trim();
    if (!name) return;
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/categories`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (res.ok) {
        setCategoryName("");
        setDishForm((prev) => ({ ...prev, category: name }));
        await onCatalogChange?.();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleAddDish(e) {
    e.preventDefault();
    if (!dishForm.name.trim() || dishForm.price === "") return;
    setSaving(true);
    try {
      const venues = Array.isArray(dishForm.venues) && dishForm.venues.length
        ? dishForm.venues
        : ["restaurant", "room"];

      const res = await fetch(`${API_BASE}/api/menu-items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: dishForm.name.trim(),
          category: activeCategoryForForm,
          price: Number(dishForm.price),
          description: dishForm.description.trim(),
          venues,
          available: true,
        }),
      });
      if (res.ok) {
        setDishForm((prev) => ({ ...prev, name: "", price: "", description: "" }));
        await onCatalogChange?.();
      }
    } finally {
      setSaving(false);
    }
  }

  async function toggleAvailability(item) {
    const res = await fetch(`${API_BASE}/api/menu-items/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ available: !item.available }),
    });
    if (res.ok) await onCatalogChange?.();
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <form
          onSubmit={handleAddCategory}
          className="bg-white rounded-2xl border border-[#E3DCC8] p-4 space-y-3"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-[#132A22]">
            <Tag className="w-4 h-4 text-[#C89D54]" />
            <span>New Menu Category</span>
          </div>
          <input
            value={categoryName}
            onChange={(e) => setCategoryName(e.target.value)}
            placeholder="e.g. Fasting Specials, Mocktails"
            className="w-full rounded-xl border border-[#D8D0BA] px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#132A22] text-[#F6F3EB] py-2 text-sm font-medium disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            Add Category
          </button>
        </form>

        <form
          onSubmit={handleAddDish}
          className="lg:col-span-2 bg-white rounded-2xl border border-[#E3DCC8] p-4 space-y-3"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-[#132A22]">
            <UtensilsCrossed className="w-4 h-4 text-[#C89D54]" />
            <span>Add Dish / Beverage to Category</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              value={dishForm.name}
              onChange={(e) => setDishForm({ ...dishForm, name: e.target.value })}
              placeholder="Item name (e.g. Kitfo Special)"
              className="rounded-xl border border-[#D8D0BA] px-3 py-2 text-sm"
            />
            <select
              value={activeCategoryForForm}
              onChange={(e) => setDishForm({ ...dishForm, category: e.target.value })}
              className="rounded-xl border border-[#D8D0BA] px-3 py-2 text-sm bg-white"
            >
              {normalizedCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <input
              required
              type="number"
              min="0"
              value={dishForm.price}
              onChange={(e) => setDishForm({ ...dishForm, price: e.target.value })}
              placeholder="Price (ETB)"
              className="rounded-xl border border-[#D8D0BA] px-3 py-2 text-sm"
            />
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              value={dishForm.description}
              onChange={(e) => setDishForm({ ...dishForm, description: e.target.value })}
              placeholder="Short description (optional)"
              className="flex-1 rounded-xl border border-[#D8D0BA] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#C89D54] text-[#132A22] text-sm font-semibold disabled:opacity-50"
            >
              Add Item
            </button>
          </div>
        </form>
      </div>

      {/* Categories with items grouped underneath each */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {itemsByCategory.map(([category, items]) => (
          <div
            key={category}
            className="bg-white rounded-2xl border border-[#E3DCC8] overflow-hidden"
          >
            <div className="px-4 py-3 bg-[#132A22] text-[#F6F3EB] flex items-center justify-between">
              <h3 className="text-sm font-semibold">{category}</h3>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#C89D54]/20 text-[#E9C98B] tabular-nums">
                {items.length} {items.length === 1 ? "item" : "items"}
              </span>
            </div>

            {items.length === 0 ? (
              <p className="p-4 text-xs text-[#5B6B63]">
                No items in this category yet.
              </p>
            ) : (
              <ul className="divide-y divide-[#EFEADF]">
                {items.map((item) => {
                  const venues = Array.isArray(item.venues)
                    ? item.venues.join(", ")
                    : "restaurant, room";
                  return (
                    <li
                      key={item.id ?? `${category}-${item.name}`}
                      className="px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#132A22] truncate">
                          {item.name}
                        </p>
                        <p className="text-xs text-[#5B6B63] truncate">
                          {Number(item.price || 0).toLocaleString()} ETB · {venues}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleAvailability(item)}
                        className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold ${
                          item.available !== false
                            ? "bg-emerald-900/10 text-emerald-900"
                            : "bg-red-900/10 text-red-900"
                        }`}
                      >
                        {item.available !== false ? "Available" : "Sold Out"}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}