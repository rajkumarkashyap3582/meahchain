import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Zap, Phone, Mail, Lock, ArrowRight } from "lucide-react";
import { api } from "@/lib/api";
import { saveAuth } from "@/lib/auth";

export default function Login() {
  const nav = useNavigate();
  const [form, setForm] = useState({ identifier: "", password: "" });
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post("/auth/login", form);
      saveAuth(data.token, data.user);
      toast.success("Welcome back!");
      nav("/dashboard");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center relative overflow-hidden px-4">
      <div className="absolute inset-0 grid-bg opacity-40"></div>
      <div className="spot-yellow w-[500px] h-[500px] top-1/4 left-1/4"></div>
      <div className="spot-yellow w-[400px] h-[400px] bottom-0 right-0 opacity-60"></div>

      <div className="w-full max-w-md relative">
        <Link to="/" className="flex items-center gap-2 justify-center mb-8" data-testid="login-logo">
          <div className="w-10 h-10 rounded-xl bg-yellow-400 flex items-center justify-center text-black">
            <Zap size={20} strokeWidth={2.5} />
          </div>
          <span className="font-display font-bold text-2xl">LearnStack</span>
        </Link>

        <div className="glass rounded-3xl p-8 sm:p-10">
          <h1 className="font-display text-3xl font-bold mb-2">Welcome back</h1>
          <p className="text-neutral-400 mb-8 text-sm">Log in with email or mobile</p>

          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="text-xs uppercase tracking-widest text-neutral-500 font-semibold">
                Email or Mobile
              </label>
              <div className="relative mt-1">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" size={16} />
                <input
                  data-testid="login-identifier-input"
                  required
                  className="w-full bg-black/50 border border-white/10 rounded-lg pl-10 pr-4 py-3 focus:border-yellow-400 focus:ring-1 focus:ring-yellow-400 outline-none"
                  placeholder="you@email.com or 9999999999"
                  value={form.identifier}
                  onChange={(e) => setForm({ ...form, identifier: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="text-xs uppercase tracking-widest text-neutral-500 font-semibold">
                Password
              </label>
              <div className="relative mt-1">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" size={16} />
                <input
                  data-testid="login-password-input"
                  required
                  type="password"
                  className="w-full bg-black/50 border border-white/10 rounded-lg pl-10 pr-4 py-3 focus:border-yellow-400 focus:ring-1 focus:ring-yellow-400 outline-none"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-neutral-400">
                <input type="checkbox" data-testid="login-remember-me" className="accent-yellow-400" /> Remember me
              </label>
              <Link to="/forgot-password" className="text-yellow-400 hover:text-yellow-300" data-testid="login-forgot-link">
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              data-testid="login-submit-button"
              className="btn-primary w-full justify-center mt-2"
            >
              {loading ? "Logging in..." : "Log in"} <ArrowRight size={16} />
            </button>
          </form>

          <p className="text-center text-sm text-neutral-400 mt-8">
            Don't have an account?{" "}
            <Link to="/register" className="text-yellow-400 hover:text-yellow-300 font-semibold" data-testid="login-register-link">
              Sign up
            </Link>
          </p>
          <p className="text-center text-xs text-neutral-500 mt-3">
            <Link to="/admin/login" className="hover:text-yellow-400" data-testid="login-admin-link">Admin login →</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
