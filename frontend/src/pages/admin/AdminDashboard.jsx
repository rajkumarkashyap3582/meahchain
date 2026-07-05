import { useEffect, useState } from "react";
import { Users, BookOpen, IndianRupee, ShoppingBag } from "lucide-react";
import { api } from "@/lib/api";

export default function AdminDashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get("/admin/dashboard").then((r) => setData(r.data)).catch(() => {});
  }, []);

  if (!data) return <div className="text-neutral-500">Loading...</div>;

  const stats = [
    { icon: Users, label: "Total Users", value: data.total_users, color: "text-blue-400" },
    { icon: BookOpen, label: "Total Courses", value: data.total_courses, color: "text-purple-400" },
    { icon: ShoppingBag, label: "Total Sales", value: data.total_sales, color: "text-green-400" },
    { icon: IndianRupee, label: "Revenue", value: `₹${Number(data.total_revenue).toLocaleString()}`, color: "text-yellow-400" },
  ];

  return (
    <div className="space-y-8" data-testid="admin-dashboard">
      <div>
        <h1 className="font-display text-3xl font-bold">Dashboard</h1>
        <p className="text-neutral-400 mt-1">Overview of your platform</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s, i) => (
          <div key={i} className="glass rounded-2xl p-6" data-testid={`admin-stat-${i}`}>
            <div className={`w-11 h-11 rounded-xl bg-white/5 flex items-center justify-center ${s.color} mb-4`}>
              <s.icon size={20} />
            </div>
            <p className="text-3xl font-display font-bold">{s.value}</p>
            <p className="text-sm text-neutral-500 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass rounded-2xl p-6" data-testid="admin-recent-purchases">
          <h3 className="font-display font-bold text-lg mb-4">Recent Purchases</h3>
          {data.recent_purchases.length === 0 ? (
            <p className="text-neutral-500 text-sm">No purchases yet</p>
          ) : (
            <div className="space-y-3">
              {data.recent_purchases.map((p) => (
                <div key={p.id} className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{p.user?.full_name}</p>
                    <p className="text-xs text-neutral-500 truncate">{p.course?.title}</p>
                  </div>
                  <p className="text-yellow-400 font-bold text-sm">₹{Number(p.amount).toLocaleString()}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass rounded-2xl p-6" data-testid="admin-recent-users">
          <h3 className="font-display font-bold text-lg mb-4">Recent Registrations</h3>
          {data.recent_users.length === 0 ? (
            <p className="text-neutral-500 text-sm">No users yet</p>
          ) : (
            <div className="space-y-3">
              {data.recent_users.map((u) => (
                <div key={u.id} className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{u.full_name}</p>
                    <p className="text-xs text-neutral-500 truncate">{u.email}</p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full ${u.email_verified ? "bg-green-400/10 text-green-400" : "bg-neutral-400/10 text-neutral-400"}`}>
                    {u.email_verified ? "Verified" : "Pending"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
