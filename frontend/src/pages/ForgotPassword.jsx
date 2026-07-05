import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Zap } from "lucide-react";
import { api } from "@/lib/api";

export default function ForgotPassword() {
  const nav = useNavigate();
  const [step, setStep] = useState(1);
  const [identifier, setIdentifier] = useState("");
  const [userId, setUserId] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const requestOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post("/auth/forgot-password", { identifier });
      setUserId(data.user_id);
      if (data.dev_otp) setOtp(data.dev_otp);
      toast.success("Reset OTP sent");
      setStep(2);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed");
    } finally {
      setLoading(false);
    }
  };

  const reset = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/auth/reset-password", { user_id: userId, otp, new_password: newPassword });
      toast.success("Password reset successful!");
      nav("/login");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center relative overflow-hidden px-4">
      <div className="absolute inset-0 grid-bg opacity-40"></div>
      <div className="spot-yellow w-[500px] h-[500px] top-0 left-0"></div>

      <div className="w-full max-w-md relative">
        <Link to="/" className="flex items-center gap-2 justify-center mb-8">
          <div className="w-10 h-10 rounded-xl bg-yellow-400 flex items-center justify-center text-black">
            <Zap size={20} strokeWidth={2.5} />
          </div>
          <span className="font-display font-bold text-2xl">LearnStack</span>
        </Link>

        <div className="glass rounded-3xl p-8 sm:p-10">
          <h1 className="font-display text-3xl font-bold mb-2">Reset Password</h1>
          <p className="text-neutral-400 mb-8 text-sm">
            {step === 1 ? "Enter your email or mobile to receive an OTP." : "Enter OTP and set new password."}
          </p>

          {step === 1 ? (
            <form onSubmit={requestOtp} className="space-y-4">
              <input
                data-testid="forgot-identifier-input"
                required
                className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-3 focus:border-yellow-400 focus:ring-1 focus:ring-yellow-400 outline-none"
                placeholder="Email or mobile"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
              <button data-testid="forgot-request-button" className="btn-primary w-full justify-center" disabled={loading}>
                {loading ? "Sending..." : "Send OTP"}
              </button>
            </form>
          ) : (
            <form onSubmit={reset} className="space-y-4">
              <input
                data-testid="forgot-otp-input"
                required
                className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-3 focus:border-yellow-400 focus:ring-1 focus:ring-yellow-400 outline-none text-center tracking-widest"
                placeholder="OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
              />
              <input
                data-testid="forgot-new-password-input"
                required
                type="password"
                className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-3 focus:border-yellow-400 focus:ring-1 focus:ring-yellow-400 outline-none"
                placeholder="New password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <button data-testid="forgot-reset-button" className="btn-primary w-full justify-center" disabled={loading}>
                {loading ? "Resetting..." : "Reset Password"}
              </button>
            </form>
          )}

          <p className="text-center text-sm text-neutral-400 mt-6">
            <Link to="/login" className="text-yellow-400 hover:text-yellow-300">
              Back to login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
