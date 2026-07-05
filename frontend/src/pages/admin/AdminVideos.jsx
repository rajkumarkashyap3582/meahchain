import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Edit, Trash2, X } from "lucide-react";
import { api } from "@/lib/api";

const EMPTY = {
  course_id: "",
  title: "",
  description: "",
  video_url: "",
  duration: "10:00",
  order: 0,
  download_enabled: false,
  is_free_preview: false,
};

export default function AdminVideos() {
  const [courses, setCourses] = useState([]);
  const [videos, setVideos] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const loadCourses = () => api.get("/admin/courses").then((r) => {
    setCourses(r.data);
    if (r.data.length && !selectedCourse) setSelectedCourse(r.data[0].id);
  });
  const loadVideos = (cid) => {
    if (!cid) return;
    api.get(`/admin/videos?course_id=${cid}`).then((r) => setVideos(r.data));
  };

  useEffect(() => { loadCourses(); }, []);
  useEffect(() => { loadVideos(selectedCourse); }, [selectedCourse]);

  const open = (v = null) => {
    if (v) {
      setEditing(v.id);
      setForm({ ...v });
    } else {
      setEditing(null);
      setForm({ ...EMPTY, course_id: selectedCourse, order: videos.length });
    }
    setShowForm(true);
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, order: parseInt(form.order) || 0 };
      if (editing) await api.put(`/admin/videos/${editing}`, payload);
      else await api.post("/admin/videos", payload);
      toast.success("Saved");
      setShowForm(false);
      loadVideos(selectedCourse);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed");
    }
  };

  const remove = async (id) => {
    if (!confirm("Delete this video?")) return;
    await api.delete(`/admin/videos/${id}`);
    toast.success("Deleted");
    loadVideos(selectedCourse);
  };

  return (
    <div className="space-y-6" data-testid="admin-videos-page">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Videos</h1>
          <p className="text-neutral-400 mt-1">Manage lessons per course</p>
        </div>
        <div className="flex gap-3">
          <select
            data-testid="admin-video-course-select"
            value={selectedCourse}
            onChange={(e) => setSelectedCourse(e.target.value)}
            className="bg-black/50 border border-white/10 rounded-lg px-4 py-2.5 focus:border-yellow-400 outline-none"
          >
            {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
          <button onClick={() => open()} data-testid="admin-add-video-btn" className="btn-primary py-2.5 px-5 text-sm">
            <Plus size={16} /> Add Video
          </button>
        </div>
      </div>

      <div className="glass rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-neutral-400 border-b border-white/10">
              <tr>
                <th className="p-4">#</th>
                <th className="p-4">Title</th>
                <th className="p-4">Duration</th>
                <th className="p-4">Download</th>
                <th className="p-4">Preview</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {videos.map((v) => (
                <tr key={v.id} className="border-b border-white/5 last:border-b-0">
                  <td className="p-4 text-neutral-500">{v.order + 1}</td>
                  <td className="p-4 font-semibold">{v.title}</td>
                  <td className="p-4 text-neutral-400">{v.duration}</td>
                  <td className="p-4">{v.download_enabled ? "Yes" : "No"}</td>
                  <td className="p-4">{v.is_free_preview ? "Yes" : "No"}</td>
                  <td className="p-4">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => open(v)} className="p-2 rounded-lg hover:bg-white/5"><Edit size={14} /></button>
                      <button onClick={() => remove(v.id)} className="p-2 rounded-lg hover:bg-white/5 text-red-400"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {videos.length === 0 && (
                <tr><td colSpan={6} className="p-8 text-center text-neutral-500">No videos yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-start justify-center p-4 overflow-y-auto">
          <div className="glass rounded-2xl p-6 w-full max-w-lg my-8" data-testid="admin-video-form">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display text-2xl font-bold">{editing ? "Edit" : "Add"} Video</h2>
              <button onClick={() => setShowForm(false)} className="p-2 rounded-lg hover:bg-white/5"><X size={18} /></button>
            </div>
            <form onSubmit={save} className="space-y-4">
              <div>
                <label className="text-xs uppercase tracking-widest text-neutral-500 font-semibold">Course</label>
                <select
                  className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-2.5 mt-1 focus:border-yellow-400 outline-none"
                  value={form.course_id}
                  onChange={(e) => setForm({ ...form, course_id: e.target.value })}
                >
                  {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                </select>
              </div>
              {[
                { key: "title", label: "Title" },
                { key: "video_url", label: "Video URL (embed)" },
                { key: "duration", label: "Duration (e.g. 12:34)" },
                { key: "order", label: "Order", type: "number" },
              ].map((f) => (
                <div key={f.key}>
                  <label className="text-xs uppercase tracking-widest text-neutral-500 font-semibold">{f.label}</label>
                  <input
                    data-testid={`admin-video-${f.key}`}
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
                  rows={3}
                  className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-2.5 mt-1 focus:border-yellow-400 outline-none"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div className="flex gap-6">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.download_enabled} onChange={(e) => setForm({ ...form, download_enabled: e.target.checked })} className="accent-yellow-400" />
                  Downloadable
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.is_free_preview} onChange={(e) => setForm({ ...form, is_free_preview: e.target.checked })} className="accent-yellow-400" />
                  Free preview
                </label>
              </div>
              <div className="flex gap-3 pt-4">
                <button className="btn-primary flex-1 justify-center" data-testid="admin-video-save">Save</button>
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
