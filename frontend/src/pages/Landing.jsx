import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Play,
  Star,
  Zap,
  Trophy,
  Users,
  BadgeCheck,
  Sparkles,
  Rocket,
  Target,
  Clock,
  ShieldCheck,
  ChevronDown,
  Check,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { api } from "@/lib/api";

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.55, ease: "easeOut" },
};

export default function Landing() {
  const [courses, setCourses] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    api.get("/courses").then((r) => setCourses(r.data.slice(0, 4))).catch(() => {});
    api.get("/testimonials").then((r) => setTestimonials(r.data)).catch(() => {});
    api.get("/faqs").then((r) => setFaqs(r.data)).catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-black text-white overflow-x-hidden" data-testid="landing-root">
      <Navbar />

      {/* HERO */}
      <section className="relative pt-40 pb-24 overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-60"></div>
        <div className="spot-yellow w-[500px] h-[500px] -top-40 -right-40"></div>
        <div className="spot-yellow w-[400px] h-[400px] top-40 -left-40 opacity-60"></div>

        <div className="container-x relative">
          <motion.div {...fadeUp} className="flex justify-center mb-6">
            <div className="glass rounded-full px-4 py-2 flex items-center gap-2 text-sm">
              <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse"></span>
              <span className="text-neutral-300">
                Trusted by 20,000+ learners across India
              </span>
            </div>
          </motion.div>

          <motion.h1
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: 0.1 }}
            className="text-center text-5xl sm:text-6xl lg:text-7xl font-display font-bold tracking-tight max-w-5xl mx-auto"
          >
            Ship real products.
            <br />
            <span className="text-yellow-400">Land dream roles.</span>
          </motion.h1>

          <motion.p
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: 0.2 }}
            className="text-center text-lg text-neutral-400 mt-6 max-w-2xl mx-auto leading-relaxed"
          >
            Premium, no-fluff courses taught by operators who've done it. Build
            production-grade projects, join a private community, and get hired.
          </motion.p>

          <motion.div
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: 0.3 }}
            className="flex flex-col sm:flex-row gap-4 justify-center mt-10"
          >
            <Link to="/register" className="btn-primary" data-testid="hero-cta-register">
              Start Learning Now <ArrowRight size={18} />
            </Link>
            <a href="#courses" className="btn-secondary" data-testid="hero-cta-explore">
              <Play size={16} /> Explore Courses
            </a>
          </motion.div>

          {/* Marquee logos */}
          <div className="mt-20 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_20%,black_80%,transparent)]">
            <p className="text-center text-sm text-neutral-500 mb-6">
              Our students now work at
            </p>
            <div className="flex gap-16 marquee whitespace-nowrap">
              {[
                "Google","Amazon","Razorpay","Zomato","Swiggy","Flipkart",
                "Stripe","CRED","Uber","Meta","Microsoft","OpenAI",
              ].concat([
                "Google","Amazon","Razorpay","Zomato","Swiggy","Flipkart",
                "Stripe","CRED","Uber","Meta","Microsoft","OpenAI",
              ]).map((brand, i) => (
                <span key={i} className="text-2xl font-display font-bold text-neutral-500">
                  {brand}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="py-24 relative">
        <div className="container-x">
          <motion.div {...fadeUp} className="max-w-2xl">
            <p className="text-yellow-400 text-sm font-semibold mb-3 uppercase tracking-widest">
              Why LearnStack
            </p>
            <h2 className="text-4xl sm:text-5xl font-display font-bold tracking-tight">
              Built for people who <span className="text-yellow-400">actually ship.</span>
            </h2>
            <p className="text-neutral-400 mt-4 text-lg">
              No filler content. No motivational videos. Just the exact
              frameworks, code, and mentorship that took successful founders
              years to build.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-16">
            {[
              { icon: Rocket, title: "Real projects", desc: "Ship 6+ production-grade apps you can put on your resume." },
              { icon: Users, title: "Private community", desc: "Get answers in <3 hours from students who now work at FAANG." },
              { icon: Target, title: "Placement support", desc: "Mock interviews, resume review, referrals to hiring partners." },
              { icon: Trophy, title: "Verified certification", desc: "Skill-based certificates recognised by 200+ hiring companies." },
              { icon: Clock, title: "Lifetime access", desc: "Learn at your pace. Every future update included, forever." },
              { icon: ShieldCheck, title: "7-day guarantee", desc: "Not for you? Get a full refund, no questions asked." },
            ].map((f, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
                className="glass glass-hover rounded-2xl p-8"
              >
                <div className="w-12 h-12 rounded-xl bg-yellow-400/10 flex items-center justify-center text-yellow-400 mb-5">
                  <f.icon size={22} />
                </div>
                <h3 className="text-xl font-display font-bold mb-2">{f.title}</h3>
                <p className="text-neutral-400 leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* COURSES */}
      <section id="courses" className="py-24 relative">
        <div className="spot-yellow w-[500px] h-[500px] top-40 right-0 opacity-40"></div>
        <div className="container-x relative">
          <motion.div {...fadeUp} className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div className="max-w-2xl">
              <p className="text-yellow-400 text-sm font-semibold mb-3 uppercase tracking-widest">
                Featured Courses
              </p>
              <h2 className="text-4xl sm:text-5xl font-display font-bold tracking-tight">
                Curated to make you <span className="text-yellow-400">unignorable.</span>
              </h2>
            </div>
            <Link to="/register" className="btn-secondary self-start md:self-end" data-testid="courses-cta-view-all">
              Enroll Today <ArrowRight size={16} />
            </Link>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {courses.map((c, i) => (
              <motion.div
                key={c.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="glass glass-hover rounded-2xl overflow-hidden group"
                data-testid={`landing-course-card-${i}`}
              >
                <div className="aspect-video overflow-hidden bg-neutral-900 relative">
                  <img
                    src={c.thumbnail}
                    alt={c.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 left-3 glass rounded-full px-3 py-1 text-xs font-semibold flex items-center gap-1">
                    <Sparkles size={12} className="text-yellow-400" /> Bestseller
                  </div>
                </div>
                <div className="p-6">
                  <h3 className="font-display font-bold text-lg mb-2 line-clamp-1">{c.title}</h3>
                  <p className="text-neutral-400 text-sm mb-4 line-clamp-2 h-10">{c.short_description}</p>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-xl font-bold text-yellow-400">₹{c.price.toLocaleString()}</span>
                        {c.original_price > 0 && (
                          <span className="text-sm text-neutral-500 line-through">
                            ₹{c.original_price.toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>
                    <Link
                      to={`/course/${c.id}`}
                      className="text-yellow-400 hover:text-yellow-300 flex items-center gap-1 text-sm font-semibold"
                      data-testid={`landing-course-view-${i}`}
                    >
                      View <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* BENEFITS - split */}
      <section className="py-24">
        <div className="container-x grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <motion.div {...fadeUp}>
            <p className="text-yellow-400 text-sm font-semibold mb-3 uppercase tracking-widest">
              Made for outcomes
            </p>
            <h2 className="text-4xl sm:text-5xl font-display font-bold tracking-tight">
              Not another <span className="text-neutral-500 line-through">tutorial</span>
              <br />An <span className="text-yellow-400">unfair advantage.</span>
            </h2>
            <div className="mt-8 space-y-4">
              {[
                "Ship 6 real projects — not TODO apps.",
                "Weekly live doubt sessions with instructors.",
                "Referrals to 40+ hiring partners.",
                "Access to a $500 credits API sandbox.",
                "Verified skills-based certificates.",
              ].map((b, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-yellow-400 flex items-center justify-center text-black flex-shrink-0 mt-0.5">
                    <Check size={14} strokeWidth={3} />
                  </div>
                  <p className="text-neutral-300">{b}</p>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div {...fadeUp} className="relative">
            <div className="spot-yellow w-[400px] h-[400px] top-10 left-10"></div>
            <div className="glass rounded-3xl p-8 relative">
              <div className="grid grid-cols-2 gap-6">
                {[
                  { value: "20k+", label: "Learners" },
                  { value: "4.9", label: "Avg rating" },
                  { value: "92%", label: "Completion" },
                  { value: "60d", label: "Avg time to hire" },
                ].map((s, i) => (
                  <div key={i} className="glass rounded-2xl p-6">
                    <div className="text-3xl sm:text-4xl font-display font-bold text-yellow-400">{s.value}</div>
                    <div className="text-neutral-400 text-sm mt-1">{s.label}</div>
                  </div>
                ))}
              </div>
              <div className="mt-6 flex items-center gap-3 p-4 rounded-2xl bg-yellow-400/10 border border-yellow-400/20">
                <BadgeCheck className="text-yellow-400" size={22} />
                <p className="text-sm text-neutral-200">
                  Featured in TechCrunch, YourStory & IndieHackers
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section id="testimonials" className="py-24">
        <div className="container-x">
          <motion.div {...fadeUp} className="text-center mb-14">
            <p className="text-yellow-400 text-sm font-semibold mb-3 uppercase tracking-widest">
              Success Stories
            </p>
            <h2 className="text-4xl sm:text-5xl font-display font-bold tracking-tight max-w-3xl mx-auto">
              People who stopped watching and <span className="text-yellow-400">started shipping.</span>
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {testimonials.map((t, i) => (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.08 }}
                className="glass rounded-2xl p-8"
                data-testid={`testimonial-${i}`}
              >
                <div className="flex gap-1 mb-4">
                  {[...Array(5)].map((_, i) => <Star key={i} size={16} className="fill-yellow-400 text-yellow-400" />)}
                </div>
                <p className="text-neutral-200 text-lg leading-relaxed mb-6">"{t.quote}"</p>
                <div className="flex items-center gap-3">
                  <img src={t.avatar} alt={t.name} className="w-11 h-11 rounded-full object-cover" />
                  <div>
                    <p className="font-semibold">{t.name}</p>
                    <p className="text-neutral-400 text-sm">{t.role}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="py-24 relative">
        <div className="spot-yellow w-[600px] h-[600px] top-20 left-1/2 -translate-x-1/2 opacity-30"></div>
        <div className="container-x relative">
          <motion.div {...fadeUp} className="text-center mb-14">
            <p className="text-yellow-400 text-sm font-semibold mb-3 uppercase tracking-widest">
              Simple Pricing
            </p>
            <h2 className="text-4xl sm:text-5xl font-display font-bold tracking-tight">
              One plan. <span className="text-yellow-400">Everything included.</span>
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {[
              {
                name: "Starter",
                price: "₹2,999",
                sub: "Best to try things out",
                perks: ["Access to 1 course", "Community access", "Certificate", "Mobile & desktop"],
                popular: false,
              },
              {
                name: "Career",
                price: "₹9,999",
                sub: "Most popular for job-seekers",
                perks: ["Access to all 4 courses", "Weekly live doubts", "Placement support", "Priority community", "Lifetime access"],
                popular: true,
              },
              {
                name: "Founder",
                price: "₹19,999",
                sub: "For serious builders",
                perks: ["Everything in Career", "1-on-1 mentor call", "Portfolio review", "$500 API credits", "Priority DM"],
                popular: false,
              },
            ].map((p, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className={`relative rounded-2xl p-8 ${
                  p.popular
                    ? "bg-yellow-400 text-black"
                    : "glass"
                }`}
                data-testid={`pricing-card-${i}`}
              >
                {p.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-black text-yellow-400 text-xs font-bold px-3 py-1 rounded-full">
                    MOST POPULAR
                  </div>
                )}
                <h3 className={`font-display font-bold text-2xl mb-1`}>{p.name}</h3>
                <p className={`text-sm mb-6 ${p.popular ? "text-black/70" : "text-neutral-400"}`}>
                  {p.sub}
                </p>
                <div className="flex items-baseline gap-1 mb-6">
                  <span className="text-5xl font-display font-bold">{p.price}</span>
                  <span className={p.popular ? "text-black/70" : "text-neutral-400"}>/one-time</span>
                </div>
                <ul className="space-y-3 mb-8">
                  {p.perks.map((perk, j) => (
                    <li key={j} className="flex items-start gap-2 text-sm">
                      <Check size={16} className={p.popular ? "text-black" : "text-yellow-400"} strokeWidth={3} />
                      <span className={p.popular ? "text-black" : "text-neutral-300"}>{perk}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  to="/register"
                  className={`block w-full text-center py-3 rounded-full font-semibold transition-all ${
                    p.popular
                      ? "bg-black text-yellow-400 hover:bg-neutral-900"
                      : "bg-yellow-400 text-black hover:bg-yellow-500"
                  }`}
                  data-testid={`pricing-cta-${i}`}
                >
                  Get {p.name}
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-24">
        <div className="container-x max-w-3xl">
          <motion.div {...fadeUp} className="text-center mb-14">
            <p className="text-yellow-400 text-sm font-semibold mb-3 uppercase tracking-widest">
              Frequently Asked
            </p>
            <h2 className="text-4xl sm:text-5xl font-display font-bold tracking-tight">
              Got questions? <span className="text-yellow-400">We got answers.</span>
            </h2>
          </motion.div>

          <div className="space-y-3">
            {faqs.map((f, i) => (
              <div
                key={f.id}
                className="glass rounded-2xl overflow-hidden"
                data-testid={`faq-item-${i}`}
              >
                <button
                  onClick={() => setOpenFaq(openFaq === i ? -1 : i)}
                  className="w-full flex items-center justify-between px-6 py-5 text-left"
                  data-testid={`faq-toggle-${i}`}
                >
                  <span className="font-semibold pr-4">{f.question}</span>
                  <ChevronDown
                    size={20}
                    className={`text-yellow-400 flex-shrink-0 transition-transform ${
                      openFaq === i ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {openFaq === i && (
                  <div className="px-6 pb-5 text-neutral-400 leading-relaxed">
                    {f.answer}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="py-24">
        <div className="container-x">
          <div className="relative glass rounded-3xl p-12 sm:p-16 text-center overflow-hidden">
            <div className="spot-yellow w-[400px] h-[400px] top-0 left-1/2 -translate-x-1/2"></div>
            <div className="relative">
              <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-2 text-sm mb-6">
                <Zap className="text-yellow-400" size={14} />
                <span className="text-neutral-300">Limited seats · 30% off ends soon</span>
              </div>
              <h2 className="text-4xl sm:text-6xl font-display font-bold tracking-tight max-w-3xl mx-auto">
                Stop consuming. <span className="text-yellow-400">Start shipping.</span>
              </h2>
              <p className="text-neutral-400 mt-4 max-w-xl mx-auto text-lg">
                Join 20,000+ builders who traded endless YouTube for real projects, real feedback, real outcomes.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
                <Link to="/register" className="btn-primary" data-testid="final-cta-register">
                  Claim Your Seat <ArrowRight size={18} />
                </Link>
                <a href="#pricing" className="btn-secondary">
                  See Pricing
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
