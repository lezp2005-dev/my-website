import React, { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api, formatRM } from "../lib/api";
import { WHATSAPP_URL } from "../constants/whatsapp";

const SPEC_FIELDS = [
  { key: "engine_cc", label: "Kapasiti Enjin", suffix: " cc" },
  { key: "horsepower", label: "Kuasa Kuda" },
  { key: "fuel_tank", label: "Kapasiti Tangki" },
  { key: "transmission", label: "Transmisi" },
  { key: "seat_height", label: "Ketinggian Tempat Duduk" },
  { key: "weight", label: "Berat" },
  { key: "abs", label: "Sistem Brek / ABS" },
];

export default function MotorcycleDetailPage() {
  const { id } = useParams();
  const [bike, setBike] = useState(null);
  const [activeImg, setActiveImg] = useState(0);

  const [dp, setDp] = useState(1000);
  const [years, setYears] = useState(5);

  useEffect(() => {
    api.get(`/motorcycles/${id}`).then((r) => {
      setBike(r.data);
      setDp(Math.round((r.data.cash_price || 0) * 0.1));
    });
    api.post(`/motorcycles/${id}/track-view`).catch(() => {});
  }, [id]);

  const trackWaClick = () => {
    api.post(`/motorcycles/${id}/track-wa-click`).catch(() => {});
  };

  // Financing calculation: simple flat-rate interest 3.5% per annum
  const monthly = useMemo(() => {
    if (!bike) return 0;
    const principal = Math.max(bike.cash_price - dp, 0);
    const rate = 0.035; // annual flat
    const total = principal + principal * rate * years;
    const months = years * 12;
    return months > 0 ? total / months : 0;
  }, [bike, dp, years]);

  if (!bike) {
    return <div className="min-h-screen bg-[#050505] pt-32 text-center text-zinc-500">Memuatkan...</div>;
  }

  const images = bike.images?.length ? bike.images : (bike.primary_image ? [bike.primary_image] : []);

  return (
    <div className="bg-[#050505] min-h-screen pt-20">
      <div className="max-w-7xl mx-auto px-6 md:px-12 py-10 md:py-16">
        {/* Breadcrumb */}
        <Link to="/" className="text-xs text-zinc-500 hover:text-white">← Kembali</Link>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mt-8">
          {/* Gallery */}
          <div>
            <div className="aspect-[4/3] bg-[#0e0e0e] rounded-2xl overflow-hidden border border-white/5">
              {images[activeImg] && (
                <img
                  src={images[activeImg]}
                  alt={bike.name}
                  className="w-full h-full object-cover"
                  data-testid="bike-main-image"
                />
              )}
            </div>
            {images.length > 1 && (
              <div className="grid grid-cols-4 gap-3 mt-4">
                {images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImg(i)}
                    data-testid={`bike-thumb-${i}`}
                    className={`aspect-square rounded-lg overflow-hidden border ${
                      activeImg === i ? "border-white" : "border-white/10 opacity-60 hover:opacity-100"
                    } transition-all`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-500 mb-3">{bike.brand}</p>
            <h1 className="font-display text-4xl md:text-5xl font-bold tracking-tighter mb-4">{bike.name}</h1>
            {bike.description && (
              <p className="text-zinc-400 leading-relaxed mb-8">{bike.description}</p>
            )}

            <div className="border-t border-white/10 pt-6 mb-8">
              <div className="flex items-baseline justify-between">
                <span className="text-xs uppercase tracking-[0.2em] text-zinc-500">Harga Tunai</span>
                <span className="font-display text-3xl md:text-4xl font-bold">{formatRM(bike.cash_price)}</span>
              </div>
              <div className="flex items-baseline justify-between mt-3">
                <span className="text-xs uppercase tracking-[0.2em] text-zinc-500">Ansuran Bulanan (Anggaran)</span>
                <span className="text-lg font-medium text-zinc-300">{formatRM(bike.monthly_installment)}/bln</span>
              </div>
            </div>

            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={trackWaClick}
              data-testid="detail-whatsapp-btn"
              className="w-full flex items-center justify-center gap-3 bg-[#25D366] text-white font-medium px-6 py-4 rounded-full hover:bg-[#1ebe5b] transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347"/></svg>
              Hubungi via WhatsApp
            </a>

            {bike.colors?.length > 0 && (
              <div className="mt-8">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500 mb-3">Warna Tersedia</p>
                <div className="flex flex-wrap gap-2">
                  {bike.colors.map((c) => (
                    <span key={c} className="text-sm px-3 py-1.5 bg-white/5 border border-white/10 rounded-full">
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Specifications */}
        <section className="mt-20">
          <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight mb-8">Spesifikasi Penuh</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 bg-[#0e0e0e] border border-white/5 rounded-2xl p-8 md:p-10">
            {SPEC_FIELDS.map((f) => {
              const v = bike[f.key];
              if (!v && v !== 0) return null;
              return (
                <div key={f.key} className="flex items-center justify-between py-4 border-b border-white/5 last:border-0">
                  <span className="text-sm text-zinc-500">{f.label}</span>
                  <span className="text-sm md:text-base font-medium text-white text-right">
                    {v}{f.suffix || ""}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Financing Calculator */}
        <section className="mt-16">
          <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight mb-8">Kalkulator Pembiayaan</h2>
          <div className="bg-gradient-to-br from-[#111] to-[#0a0a0a] border border-white/10 rounded-2xl p-8 md:p-10 grid md:grid-cols-2 gap-10">
            <div className="space-y-6">
              <div>
                <label className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">Bayaran Pendahuluan (RM)</label>
                <input
                  data-testid="calc-downpayment"
                  type="number"
                  value={dp}
                  min={0}
                  max={bike.cash_price}
                  onChange={(e) => setDp(Number(e.target.value))}
                  className="mt-2 w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-lg font-medium outline-none focus:border-white/40"
                />
                <input
                  type="range"
                  min={0}
                  max={bike.cash_price}
                  step={100}
                  value={dp}
                  onChange={(e) => setDp(Number(e.target.value))}
                  className="w-full mt-3 accent-white"
                />
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">Tempoh Pinjaman (Tahun)</label>
                <div className="mt-2 flex gap-2 flex-wrap">
                  {[3, 5, 7, 9].map((y) => (
                    <button
                      key={y}
                      onClick={() => setYears(y)}
                      data-testid={`calc-years-${y}`}
                      className={`px-5 py-2.5 rounded-full text-sm transition-colors ${
                        years === y ? "bg-white text-black" : "bg-white/5 text-white border border-white/10 hover:bg-white/10"
                      }`}
                    >
                      {y} Tahun
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex flex-col justify-center bg-white/[0.03] border border-white/5 rounded-2xl p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">Anggaran Ansuran Bulanan</p>
              <div data-testid="calc-monthly-result" className="font-display text-4xl md:text-5xl font-bold mt-3">
                {formatRM(monthly)}
              </div>
              <div className="text-sm text-zinc-500 mt-2">selama {years * 12} bulan</div>
              <div className="border-t border-white/10 mt-6 pt-6 space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-zinc-500">Harga Tunai</span><span>{formatRM(bike.cash_price)}</span></div>
                <div className="flex justify-between"><span className="text-zinc-500">Bayaran Pendahuluan</span><span>{formatRM(dp)}</span></div>
                <div className="flex justify-between"><span className="text-zinc-500">Jumlah Pembiayaan</span><span>{formatRM(bike.cash_price - dp)}</span></div>
              </div>
              <p className="text-[11px] text-zinc-600 mt-4">*Anggaran sahaja. Kadar sebenar tertakluk kepada kelulusan bank.</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
