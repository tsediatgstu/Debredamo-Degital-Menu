import React, { useState } from 'react';

export default function LoginPage({ onLoginSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState('admin');
  const [error, setError] = useState('');

  const handleLogin = (e) => {
    e.preventDefault();
    setError('');

    // Role-based password validation (Admin default password is '123456')
    if (selectedRole === 'admin' && password !== '123456') {
      setError('Incorrect Admin password. (Default is 123456)');
      return;
    }
    // For other roles, you can set custom rules or default PINs
    if (selectedRole !== 'admin' && password !== '1234') {
      setError('Incorrect staff password. (Default is 1234)');
      return;
    }

    // Pass role and username back to App state
    onLoginSuccess({ username: username || selectedRole, role: selectedRole });
  };

  return (
    <div className="min-h-screen bg-[#faf9f5] text-[#26382e] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-emerald-900/10 p-8">
        <div className="text-center mb-6">
          <img src="/logo.png" alt="Debredamo Logo" className="h-14 mx-auto mb-3 object-contain" />
          <span className="text-emerald-800 text-xs font-bold uppercase tracking-widest px-3 py-1 bg-emerald-100 rounded-full">
            Debredamo Hospitality Suite
          </span>
          <h1 className="text-2xl font-extrabold text-[#1b2e24] mt-3">Staff & System Portal</h1>
          <p className="text-xs text-[#5c7568] mt-1">Select your department and enter your credentials.</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#26382e] mb-1">Select Role / Department</label>
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl bg-[#faf9f5] border border-emerald-900/20 text-[#26382e] focus:outline-none focus:ring-2 focus:ring-emerald-700"
            >
              <option value="admin">👑 Administrator (Full Control)</option>
              <option value="cashier">💵 Cashier / Billing</option>
              <option value="waiter">🛎️ Waiter / Floor Service</option>
              <option value="reception">🏨 Reception / Front Desk</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#26382e] mb-1">Username or Staff ID</label>
            <input
              type="text"
              required
              placeholder="e.g. tsedeke_admin"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-[#faf9f5] border border-emerald-900/20 text-[#26382e] focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#26382e] mb-1">Password / PIN</label>
            <input
              type="password"
              required
              placeholder="••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs tracking-widest rounded-xl bg-[#faf9f5] border border-emerald-900/20 text-[#26382e] focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
            <p className="text-[11px] text-[#5c7568] mt-1">Default Admin password is <strong className="text-emerald-800">123456</strong></p>
          </div>

          {error && <p className="text-xs text-red-600 font-bold text-center">{error}</p>}

          <button
            type="submit"
            className="w-full py-3 bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer mt-2"
          >
            Sign In to {selectedRole.toUpperCase()} Portal
          </button>
        </form>
      </div>
    </div>
  );
}