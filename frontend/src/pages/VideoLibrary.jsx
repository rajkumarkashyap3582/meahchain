import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { toast } from "sonner";
import {
  Search,
  Check,
  Download,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  PlayCircle,
  CircleCheck,
} from "lucide-react";
import { api } from "@/lib/api";
import { getToken } from "@/lib/auth";

export default function VideoLibrary() {
  const { courseId } = useParams();
  const nav = useNavigate();
  const [library, setLibrary] = useState(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const iframeRef = useRef(null);

  const load = () => {
    api.get(`/my/course/${courseId}/library`)
      .then((r) => setLibrary(r.data))
      .catch((err) => {
        toast.error(err.response?.data?.detail || "Access denied");
        nav("/dashboard");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!getToken()) {
      nav("/login");
      return;
    }
    load();
    // eslint-disable-next-line
  }, [courseId]);

  if (loading) return <div className="min-h-screen bg-black text-neutral-500 flex items-center justify-center">Loading library...</div>;
  if (!library) return null;

  const filtered = library.videos.filter((v) => v.title.toLowerCase().includes(query.toLowerCase()));
  const current = library.videos[currentIdx];

  const markComplete = async () => {
    try {
      await api.post("/my/progress", {
        video_id: current.id,
        watched_seconds: 0,
        completed: true,
      });
      toast.success("Marked as complete");
      load();
    } catch (err) {
      toast.error("Failed");
    }
  };

  const goPrev = () => setCurrentIdx(Math.max(0, currentIdx - 1));
  const goNext = () => setCurrentIdx(Math.min(library.videos.length - 1, currentIdx + 1));

  return (
    <div className="min-h-screen bg-black text-white" data-testid="video-library-page">
      {/* Top bar */}
      <div className="border-b border-white/10 bg-black/70 backdrop-blur-xl sticky top-0 z-40">
        <div className="container-x flex items-center justify-between h-16">
          <Link to="/dashboard" className="flex items-center gap-2 text-neutral-400 hover:text-yellow-400" data-testid="library-back">
            <ArrowLeft size={16} /> <span className="hidden sm:inline">Back to Dashboard</span>
          </Link>
          <div className="text-sm text-neutral-400">
            <span className="text-yellow-400 font-bold">{library.completed}</span> / {library.total} lessons ·{" "}
            <span className="text-yellow-400 font-bold">{library.percent}%</span>
          </div>
        </div>
      </div>

      <div className="container-x py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Player */}
          <div className="lg:col-span-3">
            <div className="glass rounded-2xl overflow-hidden">
              <div className="aspect-video bg-black">
                <iframe
                  ref={iframeRef}
                  key={current.id}
                  src={current.video_url}
                  title={current.title}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
              <div className="p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-yellow-400 text-xs font-semibold uppercase tracking-widest">
                      Lesson {currentIdx + 1} of {library.total}
                    </p>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">{current.title}</h1>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={goPrev}
                      disabled={currentIdx === 0}
                      data-testid="library-prev-btn"
                      className="btn-secondary py-2 px-4 text-sm disabled:opacity-30"
                    >
                      <ChevronLeft size={16} /> Prev
                    </button>
                    <button
                      onClick={goNext}
                      disabled={currentIdx === library.videos.length - 1}
                      data-testid="library-next-btn"
                      className="btn-primary py-2 px-4 text-sm"
                    >
                      Next <ChevronRight size={16} />
                    </button>
                  </div>
                </div>

                <p className="text-neutral-400 mt-4 leading-relaxed">{current.description}</p>

                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    onClick={markComplete}
                    data-testid="library-mark-complete-btn"
                    className="btn-secondary py-2 px-4 text-sm"
                    disabled={current.progress?.completed}
                  >
                    <CircleCheck size={16} />{" "}
                    {current.progress?.completed ? "Completed" : "Mark as Complete"}
                  </button>
                  {current.download_enabled && (
                    <a
                      href={current.video_url}
                      target="_blank"
                      rel="noreferrer"
                      data-testid="library-download-btn"
                      className="btn-secondary py-2 px-4 text-sm"
                    >
                      <Download size={16} /> Download
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Playlist */}
          <div className="lg:col-span-1">
            <div className="glass rounded-2xl p-4 sticky top-24" data-testid="library-playlist">
              <h3 className="font-display font-bold text-lg mb-3">{library.course.title}</h3>
              <div className="relative mb-3">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" size={14} />
                <input
                  data-testid="library-search-input"
                  className="w-full bg-black/50 border border-white/10 rounded-lg pl-9 pr-3 py-2 text-sm focus:border-yellow-400 outline-none"
                  placeholder="Search lessons..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>

              <div className="space-y-1 max-h-[60vh] overflow-y-auto">
                {filtered.map((v) => {
                  const idx = library.videos.findIndex((x) => x.id === v.id);
                  const active = idx === currentIdx;
                  return (
                    <button
                      key={v.id}
                      onClick={() => setCurrentIdx(idx)}
                      data-testid={`library-lesson-${idx}`}
                      className={`w-full text-left flex items-start gap-3 p-3 rounded-lg transition-colors ${
                        active
                          ? "bg-yellow-400/10 border border-yellow-400/30"
                          : "hover:bg-white/5 border border-transparent"
                      }`}
                    >
                      {v.progress?.completed ? (
                        <Check size={16} className="text-yellow-400 flex-shrink-0 mt-0.5" />
                      ) : (
                        <PlayCircle size={16} className={`flex-shrink-0 mt-0.5 ${active ? "text-yellow-400" : "text-neutral-500"}`} />
                      )}
                      <div className="min-w-0">
                        <p className={`text-sm font-medium truncate ${active ? "text-yellow-400" : "text-white"}`}>
                          {v.title}
                        </p>
                        <p className="text-xs text-neutral-500">{v.duration}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
