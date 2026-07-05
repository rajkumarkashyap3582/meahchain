import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { api } from "@/lib/api";

export default function AdminSettings() {
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get("/admin/settings").then((r) => setSettings(r.data || {}));
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.put("/admin/settings", settings);
      toast.success("Settings saved");
    } catch (err) {
      toast.error("Failed to save");
    } finally {
      setLoading(false);
    }
  };

  const set = (k, v) => setSettings({ ...settings, [k]: v });

  const groups = [
    {
      title: "General",
      fields: [
        { key: "site_name", label: "Website Name" },
        { key: "site_logo", label: "Logo URL" },
        { key: "site_favicon", label: "Favicon URL" },
      ],
    },
    {
      title: "Contact",
      fields: [
        { key: "contact_email", label: "Contact Email" },
        { key: "contact_phone", label: "Contact Phone" },
        { key: "contact_address", label: "Address" },
      ],
    },
    {
      title: "SEO",
      fields: [
        { key: "seo_title", label: "SEO Title" },
        { key: "seo_description", label: "SEO Description" },
      ],
    },
    {
      title: "SMTP (Email)",
      fields: [
        { key: "smtp_host", label: "SMTP Host" },
        { key: "smtp_port", label: "SMTP Port" },
        { key: "smtp_user", label: "SMTP Username" },
        { key: "smtp_password", label: "SMTP Password", type: "password" },
      ],
    },
    {
      title: "Razorpay",
      fields: [
        { key: "razorpay_key_id", label: "Razorpay Key ID" },
        { key: "razorpay_key_secret", label: "Razorpay Key Secret", type: "password" },
      ],
    },
    {
      title: "Theme",
      fields: [
        { key: "theme_accent", label: "Accent Color (hex)" },
      ],
    },
  ];

  return (
    <div className="space-y-6" data-testid="admin-settings-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Settings</h1>
          <p className="text-neutral-400 mt-1">Configure your platform</p>
        </div>
      </div>

      <form onSubmit={save} className="space-y-6">
        {groups.map((g) => (
          <div key={g.title} className="glass rounded-2xl p-6">
            <h3 className="font-display font-bold text-lg mb-4">{g.title}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {g.fields.map((f) => (
                <div key={f.key} className={f.key.includes("description") || f.key.includes("address") ? "sm:col-span-2" : ""}>
                  <label className="text-xs uppercase tracking-widest text-neutral-500 font-semibold">{f.label}</label>
                  <input
                    data-testid={`admin-settings-${f.key}`}
                    type={f.type || "text"}
                    className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-2.5 mt-1 focus:border-yellow-400 outline-none"
                    value={settings[f.key] || ""}
                    onChange={(e) => set(f.key, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
        <button data-testid="admin-settings-save" disabled={loading} className="btn-primary">
          <Save size={16} /> {loading ? "Saving..." : "Save Settings"}
        </button>
      </form>
    </div>
  );
}
