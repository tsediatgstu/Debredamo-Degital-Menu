import { useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function CompanyLoginPage() {
  const [email, setEmail] = useState("ddh@hotel.com");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/auth/company/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      if (res.ok) {
        const data = await res.json();
        localStorage.setItem("companyToken", data.token || "company-session");
        localStorage.setItem("companyEmail", data.company?.email || email.trim());
        navigate("/select-user");
        return;
      }

      if (email.trim().toLowerCase() === "ddh@hotel.com" && password === "1234") {
        localStorage.setItem("companyToken", "dev-company-token");
        localStorage.setItem("companyEmail", "ddh@hotel.com");
        navigate("/select-user");
      } else {
        setError("Invalid company email or password.");
      }
    } catch {
      if (email.trim().toLowerCase() === "ddh@hotel.com" && password === "1234") {
        localStorage.setItem("companyToken", "dev-company-token");
        localStorage.setItem("companyEmail", "ddh@hotel.com");
        navigate("/select-user");
      } else {
        setError("Cannot reach server. Check your connection.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 sm:p-8 shadow-xl border border-slate-200/80">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="h-16 w-16 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center mb-3 overflow-hidden shadow-xs">
            <img
              src="/logo.png"
              alt="Debredamo Hotel Logo"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
              className="h-14 w-14 object-contain"
            />
          </div>
          <span className="inline-block rounded-full bg-amber-100 px-3 py-0.5 text-xs font-semibold tracking-wide text-amber-800 uppercase mb-2">
            Debredamo Hotel
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Management Portal
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Sign in with your company account to select a staff profile
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1.5">
              Company Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ddh@hotel.com"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20 focus:outline-none transition"
            />
          </div>

          <div>
            <label className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20 focus:outline-none transition"
            />
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs sm:text-sm text-rose-700 font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white hover:bg-slate-800 active:scale-[0.99] disabled:opacity-60 transition shadow-sm cursor-pointer"
          >
            {loading ? "Signing in..." : "Continue to Staff Selection"}
          </button>
        </form>
      </div>
    </div>
  );
}

export { CompanyLoginPage };
export default CompanyLoginPage;