import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Zap, User, Phone, Mail, Lock, ArrowRight } from "lucide-react";
import { api } from "@/lib/api";

export default function Register() {
  const nav = useNavigate();
  const [form, setForm] = useState({
    full_name: "",
    mobile: "",
    email: "",
    password: "",
    confirm_password: "",
  });
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm_password) {
      toast.error("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post("/auth/register", form);
      toast.success("OTP sent!");
      const params = new URLSearchParams({ user_id: data.user_id });
      if (data.dev_email_otp) params.set("email_otp", data.dev_email_otp);
      if (data.dev_mobile_otp) params.set("mobile_otp", data.dev_mobile_otp);
      nav(`/verify-otp?${params.toString()}`);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const fields = [
    { key: "full_name", label: "Full Name", icon: User, placeholder: "Aditya Sharma", type: "text" },
    { key: "mobile", label: "Mobile Number", icon: Phone, placeholder: "9999999999", type: "tel" },
    { key: "email", label: "Email Address", icon: Mail, placeholder: "you@email.com", type: "email" },
    { key: "password", label: "Password", icon: Lock, placeholder: "Min 6 characters", type: "password" },
    { key: "confirm_password", label: "Confirm Password", icon: Lock, placeholder: "Repeat password", type: "password" },
  ];

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center relative overflow-hidden px-4 py-12">
      <div className="absolute inset-0 grid-bg opacity-40"></div>
      <div className="spot-yellow w-[500px] h-[500px] top-0 right-0"></div>

      <div className="w-full max-w-md relative">
        <Link to="/" className="flex items-center gap-2 justify-center mb-8" data-testid="register-logo">
          <div className="w-10 h-10 rounded-xl bg-yellow-400 flex items-center justify-center text-black">
            <Zap size={20} strokeWidth={2.5} />
          </div>
          <span className="font-display font-bold text-2xl">LearnStack</span>
        </Link>

        <div className="glass rounded-3xl p-8 sm:p-10">
          <h1 className="font-display text-3xl font-bold mb-2">Create your account</h1>
          <p className="text-neutral-400 mb-8 text-sm">Start learning today · Free to sign up</p>

          <form onSubmit={submit} className="space-y-4">
            {fields.map((f) => (
              <div key={f.key}>
                <label className="text-xs uppercase tracking-widest text-neutral-500 font-semibold">
                  {f.label}
                </label>
                <div className="relative mt-1">
                  <f.icon className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" size={16} />
                  <input
                    data-testid={`register-${f.key}-input`}
                    required
                    type={f.type}
                    className="w-full bg-black/50 border border-white/10 rounded-lg pl-10 pr-4 py-3 focus:border-yellow-400 focus:ring-1 focus:ring-yellow-400 outline-none"
                    placeholder={f.placeholder}
                    value={form[f.key]}
                    onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                  />
                </div>
              </div>
            ))}

            <button
              type="submit"
              disabled={loading}
              data-testid="register-submit-button"
              className="btn-primary w-full justify-center mt-2"
            >
              {loading ? "Creating account..." : "Create Account"} <ArrowRight size={16} />
            </button>
          </form>

          <p className="text-center text-sm text-neutral-400 mt-6">
            Already have an account?{" "}
            <Link to="/login" className="text-yellow-400 hover:text-yellow-300 font-semibold" data-testid="register-login-link">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
