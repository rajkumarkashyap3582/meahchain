import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Search, UserX, UserCheck, Trash2 } from "lucide-react";
import { api } from "@/lib/api";

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [q, setQ] = useState("");

  const load = (search = "") => {
    const url = search ? `/admin/users?q=${encodeURIComponent(search)}` : "/admin/users";
    api.get(url).then((r) => setUsers(r.data));
  };

  useEffect(() => { load(); }, []);

  const toggleBlock = async (u) => {
    const url = u.blocked ? `/admin/users/${u.id}/unblock` : `/admin/users/${u.id}/block`;
    await api.post(url);
    toast.success(u.blocked ? "Unblocked" : "Blocked");
    load(q);
  };

  const remove = async (u) => {
    if (!confirm(`Delete ${u.full_name}? This cannot be undone.`)) return;
    await api.delete(`/admin/users/${u.id}`);
    toast.success("Deleted");
    load(q);
  };

  return (
    <div className="space-y-6" data-testid="admin-users-page">
      <div>
        <h1 className="font-display text-3xl font-bold">Users</h1>
        <p className="text-neutral-400 mt-1">{users.length} total</p>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" size={16} />
        <input
          data-testid="admin-users-search"
          className="w-full bg-black/50 border border-white/10 rounded-lg pl-10 pr-4 py-2.5 focus:border-yellow-400 outline-none"
          placeholder="Search by name, email or mobile"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && load(q)}
        />
      </div>

      <div className="glass rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-neutral-400 border-b border-white/10">
              <tr>
                <th className="p-4">Name</th>
                <th className="p-4">Email</th>
                <th className="p-4">Mobile</th>
                <th className="p-4">Enrolled</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-white/5 last:border-b-0">
                  <td className="p-4 font-semibold">{u.full_name}</td>
                  <td className="p-4 text-neutral-400">{u.email}</td>
                  <td className="p-4 text-neutral-400">{u.mobile}</td>
                  <td className="p-4">{u.enrollments_count}</td>
                  <td className="p-4">
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      u.blocked ? "bg-red-400/10 text-red-400" : "bg-green-400/10 text-green-400"
                    }`}>
                      {u.blocked ? "Blocked" : "Active"}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => toggleBlock(u)} data-testid={`admin-user-block-${u.id}`} className="p-2 rounded-lg hover:bg-white/5">
                        {u.blocked ? <UserCheck size={14} /> : <UserX size={14} />}
                      </button>
                      <button onClick={() => remove(u)} data-testid={`admin-user-delete-${u.id}`} className="p-2 rounded-lg hover:bg-white/5 text-red-400">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr><td colSpan={6} className="p-8 text-center text-neutral-500">No users.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
