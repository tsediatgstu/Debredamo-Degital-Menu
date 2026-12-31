import React, { useCallback, useEffect, useState } from "react";
import { UserPlus, KeyRound, Trash2, RefreshCw, Eye, EyeOff } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";
const ROLES = ["Admin", "Cashier", "Waiter", "Reception", "Kitchen"];
const SHIFTS = ["Day", "Evening", "Night", "Split"];

const FALLBACK_USERS = [
  { id: "1", fullName: "Selamawit Tadesse", username: "admin", role: "Admin", shift: "Day", active: true },
  { id: "2", fullName: "Dawit Mekonnen", username: "cashier1", role: "Cashier", shift: "Day", active: true },
  { id: "3", fullName: "Hanna Girma", username: "reception1", role: "Reception", shift: "Day", active: true },
  { id: "4", fullName: "Yohannes Bekele", username: "waiter1", role: "Waiter", shift: "Split", active: true },
  { id: "5", fullName: "Mekdes Alemu", username: "kitchen1", role: "Kitchen", shift: "Evening", active: true },
];

function normalizeUser(u) {
  return {
    id: u.id,
    fullName: u.fullName ?? u.full_name ?? u.name ?? "",
    username: u.username ?? "",
    role: u.role ?? "Waiter",
    shift: u.shift ?? "Day",
    active: u.active ?? u.is_active ?? true,
  };
}

export default function UserManagementPanel() {
  const [users, setUsers] = useState(FALLBACK_USERS);
  const [loading, setLoading] = useState(false);
  const [sourceLabel, setSourceLabel] = useState("Local Preview");
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState("");

  const [form, setForm] = useState({
    fullName: "",
    username: "",
    password: "",
    pin: "",
    role: "Waiter",
    shift: "Day",
  });

  const [resetTarget, setResetTarget] = useState(null);
  const [resetPassword, setResetPassword] = useState("");
  const [resetPin, setResetPin] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const token =
        localStorage.getItem("staffToken") || localStorage.getItem("companyToken");
      const res = await fetch(`${API_BASE}/api/users`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setUsers(data.map(normalizeUser));
        setSourceLabel("PostgreSQL Live");
      }
    } catch {
      setSourceLabel("Local Preview");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  async function handleCreate(e) {
    e.preventDefault();
    if (!form.fullName.trim() || !form.username.trim() || form.password.length < 6) {
      setNotice("Enter full name, username, and a password (min 6 characters).");
      return;
    }

    const payload = {
      fullName: form.fullName.trim(),
      username: form.username.trim().toLowerCase(),
      password: form.password,
      pin: form.pin.trim() || null,
      role: form.role,
      shift: form.shift,
      active: true,
    };

    try {
      const res = await fetch(`${API_BASE}/api/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const created = normalizeUser(await res.json());
        setUsers((prev) => [created, ...prev]);
        setSourceLabel("PostgreSQL Live");
        setNotice(`Saved ${created.username} to PostgreSQL.`);
      } else {
        setUsers((prev) => [{ id: String(Date.now()), ...payload }, ...prev]);
        setNotice("Added to local preview (check /api/users on backend).");
      }
    } catch {
      setUsers((prev) => [{ id: String(Date.now()), ...payload }, ...prev]);
      setNotice("Backend unreachable; kept in local preview.");
    }

    setForm({ fullName: "", username: "", password: "", pin: "", role: "Waiter", shift: "Day" });
  }

  async function toggleActive(user) {
    const nextActive = !user.active;
    setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, active: nextActive } : u)));
    try {
      await fetch(`${API_BASE}/api/users/${encodeURIComponent(user.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: nextActive }),
      });
    } catch {
      // keep optimistic state
    }
  }

  async function updateRole(userId, role) {
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role } : u)));
    try {
      await fetch(`${API_BASE}/api/users/${encodeURIComponent(userId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
    } catch {
      // keep optimistic state
    }
  }

  async function handleSaveCredentials(e) {
    e.preventDefault();
    if (!resetTarget) return;
    if (resetPassword.length < 6 && !/^\d{4,6}$/.test(resetPin)) {
      setNotice("Provide a new password (6+ chars) or a 4-6 digit PIN.");
      return;
    }

    try {
      const res = await fetch(
        `${API_BASE}/api/users/${encodeURIComponent(resetTarget.id)}/password`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            password: resetPassword || undefined,
            pin: /^\d{4,6}$/.test(resetPin) ? resetPin : undefined,
          }),
        }
      );
      setNotice(
        res.ok
          ? `Credentials updated for ${resetTarget.username}.`
          : `Reset request sent for ${resetTarget.username} (verify backend route).`
      );
    } catch {
      setNotice("Backend unreachable; credentials not persisted.");
    }

    setResetTarget(null);
    setResetPassword("");
    setResetPin("");
  }

  async function removeUser(userId) {
    setUsers((prev) => prev.filter((u) => u.id !== userId));
    try {
      await fetch(`${API_BASE}/api/users/${encodeURIComponent(userId)}`, {
        method: "DELETE",
      });
    } catch {
      // keep optimistic state
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-[#132A22]">User Management</h2>
          <p className="text-xs text-[#5B6B63]">
            Create staff accounts with hashed passwords/PINs, assign roles & shifts, and manage access.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs px-3 py-1 rounded-full bg-[#132A22]/10 text-[#132A22] font-medium">
            {sourceLabel}
          </span>
          <button
            type="button"
            onClick={loadUsers}
            className="p-2 rounded-xl border border-[#E3DCC8] bg-white hover:bg-[#FAF8F3]"
            title="Reload users"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {notice && (
        <div className="text-xs px-3.5 py-2 rounded-xl bg-emerald-900/10 text-emerald-900 font-medium">
          {notice}
        </div>
      )}

      <form
        onSubmit={handleCreate}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 bg-[#FAF8F3] p-4 rounded-2xl border border-[#E3DCC8]"
      >
        <input
          required
          value={form.fullName}
          onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          placeholder="Full name"
          className="lg:col-span-2 rounded-xl border border-[#D8D0BA] bg-white px-3 py-2 text-sm"
        />
        <input
          required
          value={form.username}
          onChange={(e) => setForm({ ...form, username: e.target.value })}
          placeholder="Username"
          className="rounded-xl border border-[#D8D0BA] bg-white px-3 py-2 text-sm"
        />
        <div className="relative">
          <input
            required
            type={showPassword ? "text" : "password"}
            minLength={6}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="Password (6+ chars)"
            className="w-full rounded-xl border border-[#D8D0BA] bg-white px-3 py-2 pr-9 text-sm"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5B6B63]"
            aria-label="Toggle password visibility"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        <input
          type="password"
          inputMode="numeric"
          maxLength={6}
          value={form.pin}
          onChange={(e) => setForm({ ...form, pin: e.target.value.replace(/\D/g, "") })}
          placeholder="PIN (optional)"
          className="rounded-xl border border-[#D8D0BA] bg-white px-3 py-2 text-sm"
        />
        <select
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value })}
          className="rounded-xl border border-[#D8D0BA] bg-white px-3 py-2 text-sm"
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
        <select
          value={form.shift}
          onChange={(e) => setForm({ ...form, shift: e.target.value })}
          className="rounded-xl border border-[#D8D0BA] bg-white px-3 py-2 text-sm"
        >
          {SHIFTS.map((s) => (
            <option key={s} value={s}>{s} Shift</option>
          ))}
        </select>
        <button
          type="submit"
          className="lg:col-span-5 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#132A22] text-[#F6F3EB] px-4 py-2.5 text-sm font-medium hover:bg-[#1d3d32]"
        >
          <UserPlus className="w-4 h-4" />
          Create Staff Account
        </button>
      </form>

      {resetTarget && (
        <form
          onSubmit={handleSaveCredentials}
          className="flex flex-wrap items-center gap-3 bg-amber-50 border border-amber-200 p-4 rounded-2xl"
        >
          <span className="text-xs font-semibold text-[#132A22]">
            Reset credentials for {resetTarget.username}:
          </span>
          <input
            type="password"
            value={resetPassword}
            onChange={(e) => setResetPassword(e.target.value)}
            placeholder="New password (6+ chars)"
            className="rounded-xl border border-[#D8D0BA] bg-white px-3 py-1.5 text-xs"
          />
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={resetPin}
            onChange={(e) => setResetPin(e.target.value.replace(/\D/g, ""))}
            placeholder="New 4-6 digit PIN"
            className="rounded-xl border border-[#D8D0BA] bg-white px-3 py-1.5 text-xs"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#132A22] text-white px-3.5 py-1.5 text-xs font-semibold"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => setResetTarget(null)}
            className="text-xs text-[#5B6B63]"
          >
            Cancel
          </button>
        </form>
      )}

      <div className="overflow-x-auto bg-white rounded-2xl border border-[#E3DCC8]">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-[#E3DCC8] text-xs uppercase text-[#5B6B63] bg-[#FAF8F3]">
            <tr>
              <th className="py-3 px-4">Staff Member</th>
              <th className="py-3 px-4">Username</th>
              <th className="py-3 px-4">Role</th>
              <th className="py-3 px-4">Shift</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFEADF]">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="py-3 px-4 font-medium">{u.fullName}</td>
                <td className="py-3 px-4 text-[#5B6B63]">{u.username}</td>
                <td className="py-3 px-4">
                  <select
                    value={u.role}
                    onChange={(e) => updateRole(u.id, e.target.value)}
                    className="rounded-lg border border-[#D8D0BA] bg-white px-2 py-1 text-xs"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </td>
                <td className="py-3 px-4 text-xs">{u.shift}</td>
                <td className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => toggleActive(u)}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      u.active
                        ? "bg-emerald-900/10 text-emerald-900"
                        : "bg-stone-200 text-stone-700"
                    }`}
                  >
                    {u.active ? "Active" : "Disabled"}
                  </button>
                </td>
                <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => {
                      setResetTarget(u);
                      setResetPassword("");
                      setResetPin("");
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E3DCC8] text-xs hover:bg-[#F6F3EB]"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    Reset Password / PIN
                  </button>
                  {u.username !== "admin" && (
                    <button
                      type="button"
                      onClick={() => removeUser(u.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-red-700 text-xs hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
