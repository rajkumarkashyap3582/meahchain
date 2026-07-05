import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Zap, Shield } from "lucide-react";
import { api } from "@/lib/api";
import { saveAdminAuth } from "@/lib/auth";

export default function AdminLogin() {
  const nav = useNavigate();
  const [form, setForm] = useState({ email: "admin@example.com", password: "Admin@123" });
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post("/admin/login", form);
      saveAdminAuth(data.token, data.admin);
      toast.success("Admin logged in");
      nav("/admin");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center relative overflow-hidden px-4">
      <div className="absolute inset-0 grid-bg opacity-40"></div>
      <div className="spot-yellow w-[500px] h-[500px] top-0 right-0"></div>

      <div className="w-full max-w-md relative">
        <Link to="/" className="flex items-center gap-2 justify-center mb-8">
          <div className="w-10 h-10 rounded-xl bg-yellow-400 flex items-center justify-center text-black">
            <Zap size={20} strokeWidth={2.5} />
          </div>
          <span className="font-display font-bold text-2xl">LearnStack</span>
        </Link>

        <div className="glass rounded-3xl p-8 sm:p-10">
          <div className="w-12 h-12 rounded-xl bg-yellow-400/10 flex items-center justify-center text-yellow-400 mb-4">
            <Shield size={22} />
          </div>
          <h1 className="font-display text-3xl font-bold mb-2">Admin Portal</h1>
          <p className="text-neutral-400 mb-8 text-sm">Restricted access. Authorized personnel only.</p>

          <form onSubmit={submit} className="space-y-4">
            <input
              data-testid="admin-email-input"
              required
              type="email"
              className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-3 focus:border-yellow-400 focus:ring-1 focus:ring-yellow-400 outline-none"
              placeholder="admin@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <input
              data-testid="admin-password-input"
              required
              type="password"
              className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-3 focus:border-yellow-400 focus:ring-1 focus:ring-yellow-400 outline-none"
              placeholder="Password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
            <button data-testid="admin-submit-button" className="btn-primary w-full justify-center" disabled={loading}>
              {loading ? "Logging in..." : "Log in as Admin"}
            </button>
          </form>
          <p className="text-xs text-neutral-500 text-center mt-6">
            Default: admin@example.com / Admin@123
          </p>
        </div>
      </div>
    </div>
  );
}
