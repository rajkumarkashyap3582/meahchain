import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { api } from "@/lib/api";

export default function AdminPayments() {
  const [txns, setTxns] = useState([]);

  useEffect(() => {
    api.get("/admin/payments").then((r) => setTxns(r.data));
  }, []);

  const total = txns.filter((t) => t.status === "success").reduce((s, t) => s + Number(t.amount || 0), 0);

  const exportCsv = () => {
    const rows = [
      ["Order ID", "Payment ID", "User", "Email", "Course", "Amount", "Status", "Date"],
      ...txns.map((t) => [
        t.order_id,
        t.payment_id,
        t.user?.full_name || "",
        t.user?.email || "",
        t.course?.title || "",
        t.amount,
        t.status,
        t.created_at,
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `payments-${Date.now()}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6" data-testid="admin-payments-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Payments</h1>
          <p className="text-neutral-400 mt-1">Total collected: <span className="text-yellow-400 font-bold">₹{total.toLocaleString()}</span></p>
        </div>
        <button onClick={exportCsv} data-testid="admin-payments-export" className="btn-secondary py-2.5 px-5 text-sm">
          <Download size={16} /> Export CSV
        </button>
      </div>

      <div className="glass rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-neutral-400 border-b border-white/10">
              <tr>
                <th className="p-4">Order ID</th>
                <th className="p-4">User</th>
                <th className="p-4">Course</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Status</th>
                <th className="p-4">Date</th>
              </tr>
            </thead>
            <tbody>
              {txns.map((t) => (
                <tr key={t.id} className="border-b border-white/5 last:border-b-0">
                  <td className="p-4 font-mono text-xs text-neutral-400">{t.order_id?.slice(0, 20)}…</td>
                  <td className="p-4">
                    <p className="font-semibold">{t.user?.full_name}</p>
                    <p className="text-xs text-neutral-500">{t.user?.email}</p>
                  </td>
                  <td className="p-4 text-neutral-300">{t.course?.title}</td>
                  <td className="p-4 text-yellow-400 font-bold">₹{Number(t.amount).toLocaleString()}</td>
                  <td className="p-4">
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      t.status === "success" ? "bg-green-400/10 text-green-400" : "bg-red-400/10 text-red-400"
                    }`}>
                      {t.status}{t.mock && " (test)"}
                    </span>
                  </td>
                  <td className="p-4 text-xs text-neutral-500">{new Date(t.created_at).toLocaleString()}</td>
                </tr>
              ))}
              {txns.length === 0 && (
                <tr><td colSpan={6} className="p-8 text-center text-neutral-500">No transactions yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
