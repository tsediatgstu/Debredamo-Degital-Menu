import React, { useState } from 'react';

export default function AdminStaffDashboard({ orders, onUpdateOrderStatus, onBackToMenu }) {
  const [filter, setFilter] = useState('all');

  const filteredOrders = orders.filter((o) => filter === 'all' || o.status === filter);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between pb-6 border-b border-slate-800">
          <div>
            <span className="text-emerald-400 text-xs font-bold uppercase tracking-wider bg-emerald-950/80 px-3 py-1 rounded-full border border-emerald-800/50">
              Staff Management Portal
            </span>
            <h1 className="text-2xl font-extrabold text-white mt-2">Live Kitchen & Bar Orders</h1>
          </div>
          <button
            onClick={onBackToMenu}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-semibold rounded-xl border border-slate-700 transition-all"
          >
            ← Back to Menu View
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 my-6">
          {['all', 'pending', 'accepted', 'rejected'].map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-4 py-2 rounded-xl text-xs font-bold capitalize transition-all ${
                filter === tab ? 'bg-emerald-600 text-white shadow-lg' : 'bg-slate-900 text-slate-400 border border-slate-800'
              }`}
            >
              {tab} orders
            </button>
          ))}
        </div>

        {/* Orders Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredOrders.length === 0 ? (
            <div className="col-span-full py-16 text-center bg-slate-900/50 border border-slate-800 rounded-2xl">
              <p className="text-slate-400 text-sm">No orders found in this category.</p>
            </div>
          ) : (
            filteredOrders.map((order) => (
              <div key={order.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">{order.locationType}</span>
                      <h3 className="text-lg font-bold text-white mt-0.5">{order.tableLabel}</h3>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider ${
                      order.status === 'pending' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30' :
                      order.status === 'accepted' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' :
                      'bg-red-500/10 text-red-400 border border-red-500/30'
                    }`}>
                      {order.status}
                    </span>
                  </div>

                  <div className="space-y-2 my-4 border-y border-slate-800 py-3">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between text-xs text-slate-300">
                        <span>{item.qty}x {item.name}</span>
                        <span className="text-emerald-400">{item.price * item.qty} ETB</span>
                      </div>
                    ))}
                  </div>

                  {order.note && (
                    <p className="text-xs text-slate-400 bg-slate-950 p-2.5 rounded-xl border border-slate-800 mb-4">
                      <strong className="text-slate-300">Note:</strong> {order.note}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-800">
                  <span className="text-sm font-bold text-white">Total: <span className="text-emerald-400">{order.totalPrice} ETB</span></span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => onUpdateOrderStatus(order.id, 'accepted')}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-all"
                    >
                      Accept
                    </button>
                    <button
                      onClick={() => onUpdateOrderStatus(order.id, 'rejected')}
                      className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-xl transition-all"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}