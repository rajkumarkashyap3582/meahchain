import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, PlayCircle, ShoppingBag } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { api } from "@/lib/api";
import { getUser, getToken } from "@/lib/auth";

export default function StudentDashboard() {
  const nav = useNavigate();
  const [user] = useState(getUser());
  const [courses, setCourses] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getToken()) {
      nav("/login");
      return;
    }
    Promise.all([
      api.get("/courses"),
      api.get("/my/enrollments"),
    ])
      .then(([c, e]) => {
        setCourses(c.data.slice(0, 4));
        setEnrollments(e.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [nav]);

  const enrolledCourseIds = new Set(enrollments.map((e) => e.course_id));

  return (
    <div className="min-h-screen bg-black text-white" data-testid="student-dashboard">
      <Navbar />

      <section className="pt-32 pb-12">
        <div className="container-x">
          <div className="glass rounded-3xl p-8 sm:p-10 relative overflow-hidden">
            <div className="spot-yellow w-[300px] h-[300px] -top-20 -right-20"></div>
            <p className="text-yellow-400 text-sm font-semibold uppercase tracking-widest">Welcome back</p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold mt-2">
              Hi {user?.full_name?.split(" ")[0] || "Learner"} 👋
            </h1>
            <p className="text-neutral-400 mt-2">
              You have {enrollments.length} active course{enrollments.length !== 1 ? "s" : ""}. Keep the streak going.
            </p>
          </div>
        </div>
      </section>

      {/* Enrolled courses */}
      {enrollments.length > 0 && (
        <section className="pb-12">
          <div className="container-x">
            <h2 className="font-display text-2xl font-bold mb-6">Continue Learning</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {enrollments.map((e, i) => (
                <div key={e.id} className="glass rounded-2xl overflow-hidden" data-testid={`enrolled-card-${i}`}>
                  <div className="aspect-video bg-neutral-900 relative">
                    <img src={e.course?.thumbnail} alt="" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                      <PlayCircle className="text-yellow-400" size={48} />
                    </div>
                  </div>
                  <div className="p-5">
                    <h3 className="font-display font-bold text-lg mb-2 line-clamp-1">{e.course?.title}</h3>
                    <Link
                      to={`/learn/${e.course_id}`}
                      data-testid={`enrolled-continue-${i}`}
                      className="btn-primary w-full justify-center py-2.5 text-sm"
                    >
                      Continue Learning <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* All courses */}
      <section className="pb-24">
        <div className="container-x">
          <div className="flex items-baseline justify-between mb-6">
            <h2 className="font-display text-2xl font-bold">Explore Courses</h2>
            <span className="text-sm text-neutral-500">{courses.length} courses</span>
          </div>

          {loading ? (
            <div className="text-neutral-500 text-center py-20">Loading...</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {courses.map((c, i) => {
                const enrolled = enrolledCourseIds.has(c.id);
                return (
                  <div key={c.id} className="glass glass-hover rounded-2xl overflow-hidden" data-testid={`dashboard-course-${i}`}>
                    <div className="aspect-video bg-neutral-900 overflow-hidden">
                      <img src={c.thumbnail} alt="" className="w-full h-full object-cover hover:scale-105 transition-transform" />
                    </div>
                    <div className="p-5">
                      <h3 className="font-display font-bold text-lg mb-2 line-clamp-1">{c.title}</h3>
                      <p className="text-sm text-neutral-400 line-clamp-2 h-10 mb-4">{c.short_description}</p>
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-xl font-bold text-yellow-400">₹{c.price.toLocaleString()}</span>
                        {c.original_price > 0 && (
                          <span className="text-xs text-neutral-500 line-through">₹{c.original_price.toLocaleString()}</span>
                        )}
                      </div>
                      {enrolled ? (
                        <Link
                          to={`/learn/${c.id}`}
                          data-testid={`dashboard-open-${i}`}
                          className="btn-secondary w-full justify-center py-2.5 text-sm"
                        >
                          <PlayCircle size={14} /> Open
                        </Link>
                      ) : (
                        <Link
                          to={`/course/${c.id}`}
                          data-testid={`dashboard-buy-${i}`}
                          className="btn-primary w-full justify-center py-2.5 text-sm"
                        >
                          <ShoppingBag size={14} /> Buy Now
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
}
