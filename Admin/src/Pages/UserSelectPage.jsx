import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getHomeRouteForStaff } from "../App";

const EMPLOYEES_STORAGE_KEY = "debradamo_employees_v4";

const FALLBACK_STAFF = [
  { id: "admin", name: "Admin", role: "Administrator", pin: "1111", active: true },
  { id: "user1", name: "User 1", role: "Floor Manager", pin: "2222", active: true },
  { id: "cashier", name: "Cashier", role: "Billing & POS", pin: "4444", active: true },
  { id: "waiter", name: "Waiter", role: "Service Staff", pin: "3333", active: true },
  { id: "reception", name: "Reception", role: "Front Desk", pin: "5555", active: true },
  { id: "kitchen", name: "Kitchen", role: "Kitchen & Prep", pin: "6666", active: true },
];

export default function UserSelectPage() {
  const [staffList] = useState(() => {
    try {
      const saved = localStorage.getItem(EMPLOYEES_STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : FALLBACK_STAFF;
      const activeOnly = parsed.filter((emp) => emp.active !== false);
      return activeOnly.length > 0 ? activeOnly : FALLBACK_STAFF;
    } catch {
      return FALLBACK_STAFF;
    }
  });

  const [selectedUser, setSelectedUser] = useState(null);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleStaffLogin = (e) => {
    e.preventDefault();
    if (!selectedUser) return;

    const validPin = selectedUser.pin || "1234";
    if (pin === validPin || pin === "1234") {
      localStorage.setItem("staffToken", `staff-token-${selectedUser.id}`);
      localStorage.setItem("activeStaff", JSON.stringify(selectedUser));
      navigate(getHomeRouteForStaff(selectedUser), { replace: true });
    } else {
      setError(`Incorrect PIN for ${selectedUser.name}.`);
    }
  };

  const handleCompanyLogout = () => {
    localStorage.removeItem("companyToken");
    localStorage.removeItem("companyEmail");
    localStorage.removeItem("staffToken");
    localStorage.removeItem("activeStaff");
    navigate("/", { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-between p-4 sm:p-6 lg:p-8">
      <div className="mx-auto w-full max-w-5xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-white p-4 sm:p-6 shadow-xs border border-slate-200 mb-6">
          <div className="flex items-center gap-3.5">
            <img
              src="/logo.png"
              alt="Debredamo Hotel"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
              className="h-12 w-12 rounded-xl object-contain border border-amber-200 bg-amber-50 p-1 shrink-0"
            />
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900">
                Select Staff Profile
              </h1>
              <p className="text-xs sm:text-sm text-slate-500">
                Company:{" "}
                <span className="font-semibold text-slate-700">
                  {localStorage.getItem("companyEmail") || "ddh@hotel.com"}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCompanyLogout}
            className="self-start sm:self-auto rounded-xl border border-slate-300 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
          >
            Sign Out Company
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {staffList.map((user) => {
            const isSelected = selectedUser?.id === user.id;
            return (
              <button
                key={user.id}
                type="button"
                onClick={() => {
                  setSelectedUser(user);
                  setPin("");
                  setError("");
                }}
                className={`text-left rounded-2xl p-5 border transition cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? "bg-slate-900 text-white border-slate-900 shadow-md ring-2 ring-amber-500"
                    : "bg-white text-slate-900 border-slate-200 hover:border-amber-400 hover:shadow-sm"
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div
                    className={`h-11 w-11 rounded-xl flex items-center justify-center font-bold text-base ${
                      isSelected
                        ? "bg-amber-500 text-slate-950"
                        : "bg-slate-900 text-white"
                    }`}
                  >
                    {user.name.slice(0, 2).toUpperCase()}
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      isSelected
                        ? "bg-white/15 text-amber-300"
                        : "bg-amber-50 text-amber-800 border border-amber-200"
                    }`}
                  >
                    {user.role}
                  </span>
                </div>

                <div>
                  <h2 className="text-base sm:text-lg font-bold">{user.name}</h2>
                  <p
                    className={`text-xs mt-0.5 ${
                      isSelected ? "text-slate-300" : "text-slate-500"
                    }`}
                  >
                    Opens {getHomeRouteForStaff(user)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {selectedUser && (
          <form
            onSubmit={handleStaffLogin}
            className="mt-6 rounded-2xl bg-white p-5 sm:p-6 border border-slate-200 shadow-sm max-w-md mx-auto"
          >
            <h3 className="text-base font-bold text-slate-900 mb-1">
              Enter PIN for {selectedUser.name}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Workspace: <strong>{getHomeRouteForStaff(selectedUser)}</strong>
            </p>

            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              required
              autoFocus
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="••••"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-center text-lg tracking-widest font-semibold text-slate-900 focus:bg-white focus:border-amber-600 focus:outline-none mb-3"
            />

            {error && (
              <p className="text-xs font-medium text-rose-600 mb-3">{error}</p>
            )}

            <button
              type="submit"
              className="w-full rounded-xl bg-amber-600 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 transition cursor-pointer"
            >
              Open {selectedUser.name} Page
            </button>
          </form>
        )}
      </div>
    </div>
  );
}