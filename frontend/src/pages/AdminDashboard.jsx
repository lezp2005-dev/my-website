import React, { useEffect, useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { api, formatRM, CATEGORIES, TYPES, BACKEND_URL } from "../lib/api";
import { useAuth } from "../lib/auth";
import { toast } from "sonner";

const EMPTY_BIKE = {
  name: "", brand: "", category: "below_250cc", type: "naked",
  images: [], primary_image: "",
  engine_cc: 0, horsepower: "", fuel_tank: "", transmission: "",
  seat_height: "", weight: "", abs: "", colors: [],
  cash_price: 0, monthly_installment: 0,
  is_featured: false, is_promotion: false, description: "",
};

export default function AdminDashboard() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [bikes, setBikes] = useState([]);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [sortBy, setSortBy] = useState("created");

  const loadBikes = () => api.get("/motorcycles").then((r) => setBikes(r.data));

  useEffect(() => { if (user) loadBikes(); }, [user]);

  if (loading) return <div className="min-h-screen pt-32 text-center text-zinc-500">Memuatkan...</div>;
  if (!user) return <Navigate to="/admin/login" replace />;

  const startNew = () => { setEditing({ ...EMPTY_BIKE }); setShowForm(true); };
  const startEdit = (b) => { setEditing({ ...b }); setShowForm(true); };
  const cancel = () => { setEditing(null); setShowForm(false); };

  const save = async () => {
    if (!editing.name || !editing.brand) { toast.error("Nama & jenama diperlukan"); return; }
    const payload = { ...editing };
    payload.engine_cc = Number(payload.engine_cc) || 0;
    payload.cash_price = Number(payload.cash_price) || 0;
    payload.monthly_installment = Number(payload.monthly_installment) || 0;
    if (typeof payload.colors === "string") payload.colors = payload.colors.split(",").map(s => s.trim()).filter(Boolean);
    if (typeof payload.images === "string") payload.images = payload.images.split(",").map(s => s.trim()).filter(Boolean);

    try {
      if (editing.id) {
        await api.put(`/motorcycles/${editing.id}`, payload);
        toast.success("Motosikal dikemaskini");
      } else {
        await api.post("/motorcycles", payload);
        toast.success("Motosikal ditambah");
      }
      cancel();
      loadBikes();
    } catch (e) {
      toast.error("Gagal menyimpan: " + (e.response?.data?.detail || e.message));
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Padam motosikal ini?")) return;
    await api.delete(`/motorcycles/${id}`);
    toast.success("Dipadam");
    loadBikes();
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const { data } = await api.post("/upload", form, { headers: { "Content-Type": "multipart/form-data" } });
      const fullUrl = `${BACKEND_URL}${data.url}`;
      setEditing((prev) => ({
        ...prev,
        primary_image: prev.primary_image || fullUrl,
        images: [...(prev.images || []), fullUrl],
      }));
      toast.success("Gambar dimuat naik");
    } catch (e) {
      toast.error("Gagal muat naik gambar");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="min-h-screen pt-20 bg-[#050505]">
      <div className="max-w-7xl mx-auto px-6 md:px-12 py-12">
        <div className="flex items-center justify-between mb-10">
          <div>
            <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight">Dashboard Admin</h1>
            <p className="text-zinc-400 mt-1">Urus motosikal, harga & gambar</p>
          </div>
          <div className="flex gap-3">
            <button onClick={startNew} data-testid="add-bike-btn" className="bg-white text-black font-medium px-5 py-2.5 rounded-full hover:bg-zinc-200 transition-colors">
              + Tambah Motosikal
            </button>
            <button onClick={() => { logout(); navigate("/"); }} data-testid="logout-btn" className="bg-white/5 border border-white/10 text-white px-5 py-2.5 rounded-full hover:bg-white/10 transition-colors">
              Log Keluar
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Jumlah Motosikal", val: bikes.length },
            { label: "Jumlah Tontonan", val: bikes.reduce((s, b) => s + (b.views_count || 0), 0) },
            { label: "Jumlah Klik WA", val: bikes.reduce((s, b) => s + (b.wa_clicks_count || 0), 0) },
            { label: "Promosi Aktif", val: bikes.filter((b) => b.is_promotion).length },
          ].map((s, i) => (
            <div key={i} className="bg-[#0e0e0e] border border-white/5 rounded-2xl p-5" data-testid={`stat-${i}`}>
              <div className="text-xs uppercase tracking-wider text-zinc-500">{s.label}</div>
              <div className="font-display text-3xl font-bold mt-2">{s.val}</div>
            </div>
          ))}
        </div>

        {/* Sort */}
        <div className="flex items-center gap-2 mb-4 text-sm">
          <span className="text-zinc-500">Susun:</span>
          {[
            { v: "created", l: "Terkini" },
            { v: "views", l: "Tontonan ↓" },
            { v: "clicks", l: "Klik WA ↓" },
          ].map((o) => (
            <button
              key={o.v}
              onClick={() => setSortBy(o.v)}
              data-testid={`sort-${o.v}`}
              className={`px-3 py-1.5 rounded-full text-xs transition-colors ${
                sortBy === o.v ? "bg-white text-black" : "bg-white/5 border border-white/10 text-zinc-300 hover:bg-white/10"
              }`}
            >
              {o.l}
            </button>
          ))}
        </div>

        {/* List */}
        <div className="bg-[#0e0e0e] border border-white/5 rounded-2xl overflow-hidden">
          <div className="grid grid-cols-12 px-6 py-3 text-xs uppercase tracking-wider text-zinc-500 border-b border-white/5">
            <div className="col-span-4">Motosikal</div>
            <div className="col-span-2">Kategori</div>
            <div className="col-span-2">Harga</div>
            <div className="col-span-1 text-center">Tontonan</div>
            <div className="col-span-1 text-center">Klik WA</div>
            <div className="col-span-2 text-right">Tindakan</div>
          </div>
          {[...bikes].sort((a, b) => {
            if (sortBy === "views") return (b.views_count || 0) - (a.views_count || 0);
            if (sortBy === "clicks") return (b.wa_clicks_count || 0) - (a.wa_clicks_count || 0);
            return (b.created_at || "").localeCompare(a.created_at || "");
          }).map((b) => (
            <div key={b.id} className="grid grid-cols-12 items-center px-6 py-4 border-b border-white/5 last:border-0 hover:bg-white/[0.02]">
              <div className="col-span-4 flex items-center gap-4">
                <div className="w-16 h-12 rounded bg-[#1a1a1a] overflow-hidden flex-shrink-0">
                  {b.primary_image && <img src={b.primary_image} alt="" className="w-full h-full object-cover" />}
                </div>
                <div>
                  <div className="font-medium">{b.brand} {b.name}</div>
                  <div className="text-xs text-zinc-500">{b.engine_cc > 0 ? `${b.engine_cc} cc` : "Elektrik"}</div>
                </div>
              </div>
              <div className="col-span-2 text-sm text-zinc-400">{CATEGORIES[b.category]?.label || b.category}</div>
              <div className="col-span-2 text-sm">{formatRM(b.cash_price)}</div>
              <div className="col-span-1 text-center text-sm font-medium" data-testid={`views-${b.id}`}>{b.views_count || 0}</div>
              <div className="col-span-1 text-center text-sm font-medium text-[#25D366]" data-testid={`waclicks-${b.id}`}>{b.wa_clicks_count || 0}</div>
              <div className="col-span-2 flex justify-end gap-2">
                <button onClick={() => startEdit(b)} data-testid={`edit-${b.id}`} className="text-xs px-3 py-1.5 bg-white/5 border border-white/10 rounded-full hover:bg-white/10">Edit</button>
                <button onClick={() => remove(b.id)} data-testid={`delete-${b.id}`} className="text-xs px-3 py-1.5 bg-red-500/10 border border-red-500/30 text-red-400 rounded-full hover:bg-red-500/20">Padam</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Form Modal */}
      {showForm && editing && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm grid place-items-center p-4 overflow-y-auto" onClick={cancel}>
          <div className="bg-[#0e0e0e] border border-white/10 rounded-2xl w-full max-w-3xl p-8 my-8" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-display text-2xl font-bold mb-6">{editing.id ? "Edit Motosikal" : "Tambah Motosikal"}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Jenama"><input data-testid="form-brand" value={editing.brand} onChange={(e) => setEditing({ ...editing, brand: e.target.value })} className={inputCls} /></Field>
              <Field label="Nama Model"><input data-testid="form-name" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className={inputCls} /></Field>
              <Field label="Kategori">
                <select value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })} className={inputCls}>
                  {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              </Field>
              <Field label="Jenis">
                <select value={editing.type} onChange={(e) => setEditing({ ...editing, type: e.target.value })} className={inputCls}>
                  {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </Field>
              <Field label="Kapasiti Enjin (cc)"><input type="number" value={editing.engine_cc} onChange={(e) => setEditing({ ...editing, engine_cc: e.target.value })} className={inputCls} /></Field>
              <Field label="Kuasa Kuda"><input value={editing.horsepower} onChange={(e) => setEditing({ ...editing, horsepower: e.target.value })} className={inputCls} /></Field>
              <Field label="Kapasiti Tangki"><input value={editing.fuel_tank} onChange={(e) => setEditing({ ...editing, fuel_tank: e.target.value })} className={inputCls} /></Field>
              <Field label="Transmisi"><input value={editing.transmission} onChange={(e) => setEditing({ ...editing, transmission: e.target.value })} className={inputCls} /></Field>
              <Field label="Ketinggian Seat"><input value={editing.seat_height} onChange={(e) => setEditing({ ...editing, seat_height: e.target.value })} className={inputCls} /></Field>
              <Field label="Berat"><input value={editing.weight} onChange={(e) => setEditing({ ...editing, weight: e.target.value })} className={inputCls} /></Field>
              <Field label="ABS / Brek"><input value={editing.abs} onChange={(e) => setEditing({ ...editing, abs: e.target.value })} className={inputCls} /></Field>
              <Field label="Warna (pisah ,)"><input value={Array.isArray(editing.colors) ? editing.colors.join(", ") : editing.colors} onChange={(e) => setEditing({ ...editing, colors: e.target.value })} className={inputCls} /></Field>
              <Field label="Harga Tunai (RM)"><input data-testid="form-price" type="number" value={editing.cash_price} onChange={(e) => setEditing({ ...editing, cash_price: e.target.value })} className={inputCls} /></Field>
              <Field label="Ansuran Bulanan (RM)"><input data-testid="form-installment" type="number" value={editing.monthly_installment} onChange={(e) => setEditing({ ...editing, monthly_installment: e.target.value })} className={inputCls} /></Field>
              <Field label="Gambar Utama (URL)" full><input value={editing.primary_image} onChange={(e) => setEditing({ ...editing, primary_image: e.target.value })} className={inputCls} /></Field>
              <Field label="Gambar Lain (pisah ,)" full><textarea rows={2} value={Array.isArray(editing.images) ? editing.images.join(", ") : editing.images} onChange={(e) => setEditing({ ...editing, images: e.target.value })} className={inputCls} /></Field>
              <Field label="Muat Naik Gambar" full>
                <input type="file" accept="image/*" onChange={handleUpload} disabled={uploading} data-testid="form-upload" className="text-sm text-zinc-400" />
                {uploading && <span className="text-xs text-zinc-500 ml-2">Memuat naik...</span>}
              </Field>
              <Field label="Deskripsi" full><textarea rows={3} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className={inputCls} /></Field>
              <div className="md:col-span-2 flex gap-6">
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={editing.is_featured} onChange={(e) => setEditing({ ...editing, is_featured: e.target.checked })} /> Featured</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={editing.is_promotion} onChange={(e) => setEditing({ ...editing, is_promotion: e.target.checked })} /> Promosi</label>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-8">
              <button onClick={cancel} className="px-5 py-2.5 rounded-full bg-white/5 border border-white/10 hover:bg-white/10">Batal</button>
              <button onClick={save} data-testid="form-save" className="px-6 py-2.5 rounded-full bg-white text-black font-medium hover:bg-zinc-200">Simpan</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const inputCls = "w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm outline-none focus:border-white/40";
const Field = ({ label, children, full }) => (
  <div className={full ? "md:col-span-2" : ""}>
    <label className="text-xs text-zinc-500 uppercase tracking-wider">{label}</label>
    <div className="mt-1.5">{children}</div>
  </div>
);
