import { useState, useEffect } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { toast } from "sonner";
import { Zap, ShieldCheck } from "lucide-react";
import { api } from "@/lib/api";
import { saveAuth } from "@/lib/auth";

export default function OtpVerify() {
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const user_id = sp.get("user_id");
  const [emailOtp, setEmailOtp] = useState(sp.get("email_otp") || "");
  const [mobileOtp, setMobileOtp] = useState(sp.get("mobile_otp") || "");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user_id) nav("/register");
  }, [user_id, nav]);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post("/auth/verify-otp", {
        user_id,
        email_otp: emailOtp,
        mobile_otp: mobileOtp,
      });
      saveAuth(data.token, data.user);
      toast.success("Account verified!");
      nav("/dashboard");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  const devHint = sp.get("email_otp") || sp.get("mobile_otp");

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center relative overflow-hidden px-4">
      <div className="absolute inset-0 grid-bg opacity-40"></div>
      <div className="spot-yellow w-[500px] h-[500px] top-1/4 right-1/4"></div>

      <div className="w-full max-w-md relative">
        <Link to="/" className="flex items-center gap-2 justify-center mb-8">
          <div className="w-10 h-10 rounded-xl bg-yellow-400 flex items-center justify-center text-black">
            <Zap size={20} strokeWidth={2.5} />
          </div>
          <span className="font-display font-bold text-2xl">LearnStack</span>
        </Link>

        <div className="glass rounded-3xl p-8 sm:p-10">
          <div className="w-12 h-12 rounded-xl bg-yellow-400/10 flex items-center justify-center text-yellow-400 mb-4">
            <ShieldCheck size={22} />
          </div>
          <h1 className="font-display text-3xl font-bold mb-2">Verify OTP</h1>
          <p className="text-neutral-400 mb-8 text-sm">
            Enter the 6-digit codes sent to your email & mobile.
          </p>

          {devHint && (
            <div className="mb-4 p-3 rounded-lg bg-yellow-400/10 border border-yellow-400/30 text-xs text-yellow-200">
              Dev mode: OTPs auto-filled. Just click Verify.
            </div>
          )}

          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="text-xs uppercase tracking-widest text-neutral-500 font-semibold">
                Email OTP
              </label>
              <input
                data-testid="otp-email-input"
                required
                maxLength={6}
                className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-3 mt-1 focus:border-yellow-400 focus:ring-1 focus:ring-yellow-400 outline-none tracking-widest text-center text-lg"
                value={emailOtp}
                onChange={(e) => setEmailOtp(e.target.value)}
              />
            </div>

            <div>
              <label className="text-xs uppercase tracking-widest text-neutral-500 font-semibold">
                Mobile OTP
              </label>
              <input
                data-testid="otp-mobile-input"
                required
                maxLength={6}
                className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-3 mt-1 focus:border-yellow-400 focus:ring-1 focus:ring-yellow-400 outline-none tracking-widest text-center text-lg"
                value={mobileOtp}
                onChange={(e) => setMobileOtp(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              data-testid="otp-verify-button"
              className="btn-primary w-full justify-center mt-2"
            >
              {loading ? "Verifying..." : "Verify & Continue"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
