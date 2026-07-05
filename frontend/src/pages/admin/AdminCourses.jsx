import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Edit, Trash2, X } from "lucide-react";
import { api } from "@/lib/api";

const EMPTY = {
  title: "",
  short_description: "",
  description: "",
  price: 0,
  original_price: 0,
  thumbnail: "",
  banner: "",
  demo_video: "",
  instructor_name: "",
  instructor_bio: "",
  instructor_avatar: "",
  benefits: [],
  curriculum_summary: "",
  published: true,
};

export default function AdminCourses() {
  const [courses, setCourses] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const load = () => api.get("/admin/courses").then((r) => setCourses(r.data));

  useEffect(() => { load(); }, []);

  const open = (c = null) => {
    if (c) {
      setEditing(c.id);
      setForm({ ...EMPTY, ...c, benefits: c.benefits || [] });
    } else {
      setEditing(null);
      setForm(EMPTY);
    }
    setShowForm(true);
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, price: parseFloat(form.price) || 0, original_price: parseFloat(form.original_price) || 0 };
      if (editing) {
        await api.put(`/admin/courses/${editing}`, payload);
      } else {
        await api.post("/admin/courses", payload);
      }
      toast.success("Saved");
      setShowForm(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed");
    }
  };

  const remove = async (id) => {
    if (!confirm("Delete this course and all its videos?")) return;
    await api.delete(`/admin/courses/${id}`);
    toast.success("Deleted");
    load();
  };

  return (
    <div className="space-y-6" data-testid="admin-courses-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Courses</h1>
          <p className="text-neutral-400 mt-1">{courses.length} total</p>
        </div>
        <button onClick={() => open()} data-testid="admin-add-course-btn" className="btn-primary py-2.5 px-5 text-sm">
          <Plus size={16} /> Add Course
        </button>
      </div>

      <div className="glass rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-neutral-400 border-b border-white/10">
              <tr>
                <th className="p-4">Course</th>
                <th className="p-4">Price</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {courses.map((c) => (
                <tr key={c.id} className="border-b border-white/5 last:border-b-0" data-testid={`admin-course-row-${c.id}`}>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <img src={c.thumbnail} alt="" className="w-14 h-10 rounded object-cover" />
                      <div>
                        <p className="font-semibold">{c.title}</p>
                        <p className="text-xs text-neutral-500 line-clamp-1">{c.short_description}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-yellow-400 font-bold">₹{Number(c.price).toLocaleString()}</td>
                  <td className="p-4">
                    <span className={`text-xs px-2 py-1 rounded-full ${c.published ? "bg-green-400/10 text-green-400" : "bg-neutral-400/10 text-neutral-400"}`}>
                      {c.published ? "Published" : "Draft"}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => open(c)} data-testid={`admin-course-edit-${c.id}`} className="p-2 rounded-lg hover:bg-white/5">
                        <Edit size={14} />
                      </button>
                      <button onClick={() => remove(c.id)} data-testid={`admin-course-delete-${c.id}`} className="p-2 rounded-lg hover:bg-white/5 text-red-400">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-start justify-center p-4 overflow-y-auto">
          <div className="glass rounded-2xl p-6 w-full max-w-2xl my-8" data-testid="admin-course-form">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display text-2xl font-bold">{editing ? "Edit" : "Add"} Course</h2>
              <button onClick={() => setShowForm(false)} className="p-2 rounded-lg hover:bg-white/5">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={save} className="space-y-4">
              {[
                { key: "title", label: "Title" },
                { key: "short_description", label: "Short Description" },
                { key: "curriculum_summary", label: "Curriculum Summary" },
                { key: "price", label: "Price (₹)", type: "number" },
                { key: "original_price", label: "Original Price (₹)", type: "number" },
                { key: "thumbnail", label: "Thumbnail URL" },
                { key: "banner", label: "Banner URL" },
                { key: "demo_video", label: "Demo Video URL (embed)" },
                { key: "instructor_name", label: "Instructor Name" },
                { key: "instructor_avatar", label: "Instructor Avatar URL" },
              ].map((f) => (
                <div key={f.key}>
                  <label className="text-xs uppercase tracking-widest text-neutral-500 font-semibold">{f.label}</label>
                  <input
                    data-testid={`admin-course-${f.key}`}
                    type={f.type || "text"}
                    className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-2.5 mt-1 focus:border-yellow-400 outline-none"
                    value={form[f.key]}
                    onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                  />
                </div>
              ))}
              <div>
                <label className="text-xs uppercase tracking-widest text-neutral-500 font-semibold">Description</label>
                <textarea
                  data-testid="admin-course-description"
                  rows={4}
                  className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-2.5 mt-1 focus:border-yellow-400 outline-none"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest text-neutral-500 font-semibold">Instructor Bio</label>
                <textarea
                  rows={2}
                  className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-2.5 mt-1 focus:border-yellow-400 outline-none"
                  value={form.instructor_bio}
                  onChange={(e) => setForm({ ...form, instructor_bio: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest text-neutral-500 font-semibold">Benefits (comma separated)</label>
                <input
                  className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-2.5 mt-1 focus:border-yellow-400 outline-none"
                  value={form.benefits.join(", ")}
                  onChange={(e) => setForm({ ...form, benefits: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })}
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-neutral-300">
                <input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} className="accent-yellow-400" />
                Published
              </label>
              <div className="flex gap-3 pt-4">
                <button type="submit" data-testid="admin-course-save" className="btn-primary flex-1 justify-center">Save</button>
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
