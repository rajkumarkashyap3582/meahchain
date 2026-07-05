import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Play,
  ShoppingBag,
  Star,
  User as UserIcon,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { api } from "@/lib/api";
import { getUser, getToken } from "@/lib/auth";

export default function CourseDetails() {
  const { id } = useParams();
  const nav = useNavigate();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [enrolled, setEnrolled] = useState(false);
  const [buying, setBuying] = useState(false);

  useEffect(() => {
    api.get(`/courses/${id}`).then((r) => setCourse(r.data)).catch(() => {}).finally(() => setLoading(false));
    if (getToken()) {
      api.get("/my/enrollments").then((r) => {
        setEnrolled(r.data.some((e) => e.course_id === id));
      }).catch(() => {});
    }
  }, [id]);

  const loadRazorpay = () =>
    new Promise((resolve) => {
      if (window.Razorpay) return resolve(true);
      const s = document.createElement("script");
      s.src = "https://checkout.razorpay.com/v1/checkout.js";
      s.onload = () => resolve(true);
      s.onerror = () => resolve(false);
      document.body.appendChild(s);
    });

  const handleBuy = async () => {
    if (!getToken()) {
      toast.info("Please log in to purchase");
      nav("/login");
      return;
    }
    setBuying(true);
    try {
      const { data: order } = await api.post("/payments/create-order", { course_id: id });

      if (order.mock_mode || !order.key_id) {
        // Mock flow — verify directly (dev/no keys)
        toast.info("Demo purchase — Razorpay keys not configured");
        await api.post("/payments/verify", {
          course_id: id,
          razorpay_order_id: order.order_id,
          razorpay_payment_id: `pay_mock_${Date.now()}`,
          razorpay_signature: "",
        });
        toast.success("Enrolled successfully!");
        nav(`/learn/${id}`);
        return;
      }

      const ok = await loadRazorpay();
      if (!ok) {
        toast.error("Failed to load Razorpay");
        return;
      }
      const rzp = new window.Razorpay({
        key: order.key_id,
        amount: order.amount,
        currency: order.currency,
        order_id: order.order_id,
        name: "LearnStack",
        description: order.course_title,
        prefill: {
          name: order.user_name,
          email: order.user_email,
          contact: order.user_mobile,
        },
        theme: { color: "#FACC15" },
        handler: async (res) => {
          try {
            await api.post("/payments/verify", {
              course_id: id,
              razorpay_order_id: res.razorpay_order_id,
              razorpay_payment_id: res.razorpay_payment_id,
              razorpay_signature: res.razorpay_signature,
            });
            toast.success("Payment successful!");
            nav(`/learn/${id}`);
          } catch (err) {
            toast.error("Verification failed");
          }
        },
      });
      rzp.open();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Purchase failed");
    } finally {
      setBuying(false);
    }
  };

  if (loading) return <div className="min-h-screen bg-black text-neutral-500 flex items-center justify-center">Loading...</div>;
  if (!course) return <div className="min-h-screen bg-black text-neutral-500 flex items-center justify-center">Course not found</div>;

  return (
    <div className="min-h-screen bg-black text-white" data-testid="course-details-page">
      <Navbar />

      {/* Banner */}
      <section className="relative pt-32 pb-12">
        <div className="absolute inset-0 opacity-40">
          <img src={course.banner || course.thumbnail} alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/80 to-black"></div>
        </div>
        <div className="container-x relative">
          <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm text-neutral-400 hover:text-yellow-400 mb-6" data-testid="course-back-link">
            <ArrowLeft size={16} /> Back
          </Link>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            <div className="lg:col-span-2">
              <p className="text-yellow-400 text-sm font-semibold uppercase tracking-widest mb-3">
                {course.curriculum_summary}
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight">{course.title}</h1>
              <p className="text-neutral-300 mt-4 text-lg leading-relaxed">{course.description}</p>
              <div className="flex items-center gap-6 mt-6 text-sm text-neutral-400">
                <span className="flex items-center gap-1"><Star size={14} className="text-yellow-400 fill-yellow-400" /> 4.9</span>
                <span className="flex items-center gap-1"><UserIcon size={14} /> 2,000+ enrolled</span>
                <span className="flex items-center gap-1"><Clock size={14} /> {course.total_lessons} lessons</span>
              </div>
            </div>

            {/* Buy card */}
            <div className="lg:col-span-1">
              <div className="glass rounded-3xl overflow-hidden sticky top-28" data-testid="course-buy-card">
                <div className="aspect-video bg-neutral-900">
                  {course.demo_video ? (
                    <iframe
                      src={course.demo_video}
                      title="Demo"
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <img src={course.thumbnail} alt="" className="w-full h-full object-cover" />
                  )}
                </div>
                <div className="p-6">
                  <div className="flex items-baseline gap-3 mb-4">
                    <span className="text-3xl font-display font-bold text-yellow-400">
                      ₹{course.price.toLocaleString()}
                    </span>
                    {course.original_price > 0 && (
                      <span className="text-neutral-500 line-through">₹{course.original_price.toLocaleString()}</span>
                    )}
                  </div>
                  {enrolled ? (
                    <Link
                      to={`/learn/${course.id}`}
                      data-testid="course-goto-library"
                      className="btn-primary w-full justify-center"
                    >
                      <Play size={16} /> Go to Library
                    </Link>
                  ) : (
                    <button
                      onClick={handleBuy}
                      disabled={buying}
                      data-testid="course-buy-now"
                      className="btn-primary w-full justify-center"
                    >
                      <ShoppingBag size={16} /> {buying ? "Processing..." : "Buy Now"}
                    </button>
                  )}
                  <p className="text-xs text-neutral-500 text-center mt-3">
                    Instant access · 7-day refund · Lifetime updates
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Curriculum + Benefits + Instructor */}
      <section className="py-16">
        <div className="container-x grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2 space-y-10">
            {/* Curriculum */}
            <div>
              <h2 className="font-display text-3xl font-bold mb-6">Curriculum</h2>
              <div className="glass rounded-2xl overflow-hidden">
                {course.videos?.map((v, i) => (
                  <div key={v.id} className="flex items-center gap-4 p-5 border-b border-white/5 last:border-b-0" data-testid={`curriculum-item-${i}`}>
                    <div className="w-9 h-9 rounded-full bg-yellow-400/10 flex items-center justify-center text-yellow-400 flex-shrink-0">
                      <Play size={14} />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold">{v.title}</p>
                      <p className="text-xs text-neutral-500">{v.duration}</p>
                    </div>
                    {v.is_free_preview && (
                      <span className="text-xs px-2 py-1 rounded-full bg-yellow-400/10 text-yellow-400">Preview</span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Benefits */}
            <div>
              <h2 className="font-display text-3xl font-bold mb-6">What you'll get</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {course.benefits?.map((b, i) => (
                  <div key={i} className="glass rounded-xl p-5 flex items-start gap-3" data-testid={`benefit-${i}`}>
                    <CheckCircle2 className="text-yellow-400 flex-shrink-0 mt-0.5" size={20} />
                    <span className="text-neutral-200">{b}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Instructor */}
          <div>
            <h2 className="font-display text-3xl font-bold mb-6">Instructor</h2>
            <div className="glass rounded-2xl p-6" data-testid="instructor-card">
              <img src={course.instructor_avatar} alt="" className="w-20 h-20 rounded-full object-cover mb-4" />
              <h3 className="font-display text-xl font-bold">{course.instructor_name}</h3>
              <p className="text-neutral-400 text-sm mt-2 leading-relaxed">{course.instructor_bio}</p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
