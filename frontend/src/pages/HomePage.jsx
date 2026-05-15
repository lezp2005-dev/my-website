import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, formatRM, CATEGORIES } from "../lib/api";
import { WHATSAPP_URL } from "../constants/whatsapp";
import { BikeCard } from "../components/BikeCard";

const HERO_IMG =
  "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?crop=entropy&cs=srgb&fm=jpg&w=2000&q=85";

const TESTIMONIALS = [
  { name: "Ahmad Faris", role: "Pelanggan, Kuala Lumpur", text: "Proses paling mudah pernah saya alami. Khidmat pelanggan sangat profesional dan motosikal sampai dalam keadaan yang sempurna." },
  { name: "Siti Nurhaliza", role: "Pelanggan, Selangor", text: "Pilihan motosikal yang luas dengan harga yang berbaloi. Saya sangat berpuas hati dengan pembelian saya." },
  { name: "Lim Wei Jie", role: "Pelanggan, Penang", text: "Pasukan MotoElite memberi nasihat yang jujur dan membantu saya memilih motosikal yang sesuai dengan keperluan." },
];

const FEATURES = [
  { title: "Showroom Premium", desc: "Pengalaman membeli motosikal berkualiti tinggi dalam suasana eksklusif." },
  { title: "Pembiayaan Mudah", desc: "Pilihan pembiayaan fleksibel dengan kelulusan pantas dan kadar yang kompetitif." },
  { title: "Khidmat Selepas Jualan", desc: "Sokongan penuh, servis berkala dan jaminan asli daripada pengilang." },
  { title: "Stok Terkini", desc: "Akses kepada motosikal model terbaru dari jenama-jenama terkemuka dunia." },
];

export default function HomePage() {
  const [featured, setFeatured] = useState([]);
  const [promos, setPromos] = useState([]);

  useEffect(() => {
    api.get("/motorcycles", { params: { featured: true } }).then((r) => setFeatured(r.data.slice(0, 6)));
    api.get("/motorcycles", { params: { promotion: true } }).then((r) => setPromos(r.data.slice(0, 3)));
  }, []);

  return (
    <div className="bg-[#050505]">
      {/* HERO */}
      <section className="relative min-h-[92vh] flex items-end overflow-hidden">
        <div className="absolute inset-0">
          <img src={HERO_IMG} alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 hero-gradient" />
        </div>
        <div className="relative max-w-7xl mx-auto px-6 md:px-12 pb-20 md:pb-32 w-full">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-400 mb-6 fade-up">
            Showroom Motosikal Premium Malaysia
          </p>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-7xl font-bold tracking-tighter leading-[0.95] text-white max-w-3xl fade-up-delay-1">
            Setiap perjalanan,<br />
            <span className="text-zinc-400">satu kemewahan.</span>
          </h1>
          <p className="mt-6 text-base md:text-lg text-zinc-400 max-w-xl leading-relaxed fade-up-delay-2">
            Terokai koleksi motosikal pilihan dari jenama dunia — dari kapcai berprestasi tinggi
            hingga superbike, di satu showroom premium.
          </p>
          <div className="mt-10 flex flex-wrap gap-4 fade-up-delay-3">
            <Link
              to="/katalog/250cc-ke-atas"
              data-testid="hero-cta-browse"
              className="bg-white text-black font-medium px-7 py-3.5 rounded-full hover:bg-zinc-200 transition-colors"
            >
              Layari Katalog
            </Link>
            <a
              href={WHATSAPP_URL}
              target="_blank" rel="noopener noreferrer"
              data-testid="hero-cta-whatsapp"
              className="bg-white/5 backdrop-blur-sm text-white border border-white/15 font-medium px-7 py-3.5 rounded-full hover:bg-white/10 transition-colors"
            >
              Hubungi Kami
            </a>
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="max-w-7xl mx-auto px-6 md:px-12 py-24 md:py-32">
        <div className="flex items-end justify-between mb-12">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500 mb-3">Kategori</p>
            <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight">Layari mengikut kategori</h2>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {Object.entries(CATEGORIES).map(([key, c]) => (
            <Link
              key={key}
              to={`/katalog/${c.slug}`}
              data-testid={`category-card-${key}`}
              className="group relative aspect-[4/5] rounded-2xl overflow-hidden bg-[#0e0e0e] border border-white/5 hover:border-white/20 transition-colors"
            >
              <img
                src={
                  key === "below_250cc"
                    ? "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85"
                    : key === "above_250cc"
                    ? "https://images.unsplash.com/photo-1558981852-426c6c22a060?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85"
                    : "https://images.unsplash.com/photo-1599179110897-2e0afe4a8b35?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85"
                }
                alt={c.label}
                className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:opacity-80 group-hover:scale-105 transition-all duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
              <div className="relative h-full flex flex-col justify-end p-8">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400 mb-2">Motosikal</p>
                <h3 className="font-display text-2xl md:text-3xl font-semibold tracking-tight">{c.label}</h3>
                <span className="mt-4 inline-flex items-center text-sm text-white">
                  Layari <span className="ml-2 transition-transform group-hover:translate-x-1">→</span>
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* FEATURED */}
      {featured.length > 0 && (
        <section className="max-w-7xl mx-auto px-6 md:px-12 py-12">
          <div className="flex items-end justify-between mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500 mb-3">Pilihan</p>
              <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight">Motosikal Pilihan</h2>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featured.map((b) => <BikeCard key={b.id} bike={b} />)}
          </div>
        </section>
      )}

      {/* PROMOTIONS */}
      {promos.length > 0 && (
        <section className="max-w-7xl mx-auto px-6 md:px-12 py-24 md:py-32">
          <div className="flex items-end justify-between mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500 mb-3">Tawaran</p>
              <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight">Promosi Terkini</h2>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {promos.map((b) => <BikeCard key={b.id} bike={b} />)}
          </div>
        </section>
      )}

      {/* FINANCING */}
      <section className="max-w-7xl mx-auto px-6 md:px-12 py-24">
        <div className="bg-gradient-to-br from-[#111] to-[#0a0a0a] border border-white/10 rounded-3xl p-10 md:p-16 grid md:grid-cols-2 gap-12 items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500 mb-3">Pembiayaan</p>
            <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight mb-5">
              Miliki impian anda<br />dengan ansuran fleksibel.
            </h2>
            <p className="text-zinc-400 leading-relaxed mb-8">
              Kalkulator pembiayaan kami membantu anda merancang dengan pintar. Pilih bayaran
              pendahuluan dan tempoh pinjaman — kami papar anggaran ansuran bulanan secara langsung.
            </p>
            <a
              href={WHATSAPP_URL}
              target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-white text-black px-6 py-3 rounded-full hover:bg-zinc-200 transition-colors"
            >
              Dapatkan Konsultasi
            </a>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              { v: "3.5%", l: "Kadar Permulaan" },
              { v: "9 Tahun", l: "Tempoh Maks" },
              { v: "RM150", l: "Mulai Sebulan" },
              { v: "24 Jam", l: "Kelulusan" },
            ].map((s, i) => (
              <div key={i} className="bg-white/[0.03] border border-white/5 rounded-2xl p-6">
                <div className="font-display text-2xl md:text-3xl font-bold">{s.v}</div>
                <div className="text-xs text-zinc-500 mt-1.5 uppercase tracking-wider">{s.l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WHY US */}
      <section className="max-w-7xl mx-auto px-6 md:px-12 py-24 md:py-32">
        <div className="mb-12">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500 mb-3">Mengapa Kami</p>
          <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight">Pilihan utama peminat motosikal.</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {FEATURES.map((f, i) => (
            <div key={i} className="p-8 bg-[#0e0e0e] border border-white/5 rounded-2xl">
              <div className="text-3xl font-display font-light text-zinc-700 mb-6">0{i + 1}</div>
              <h3 className="font-display text-xl font-semibold mb-3">{f.title}</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="max-w-7xl mx-auto px-6 md:px-12 py-24">
        <div className="mb-12">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500 mb-3">Testimoni</p>
          <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight">Suara pelanggan kami.</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t, i) => (
            <div key={i} className="p-8 bg-[#0e0e0e] border border-white/5 rounded-2xl">
              <p className="text-zinc-300 leading-relaxed mb-6">"{t.text}"</p>
              <div className="text-sm font-medium text-white">{t.name}</div>
              <div className="text-xs text-zinc-500 mt-1">{t.role}</div>
            </div>
          ))}
        </div>
      </section>

      {/* CONTACT */}
      <section className="max-w-7xl mx-auto px-6 md:px-12 py-24 md:py-32 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500 mb-4">Hubungi</p>
        <h2 className="font-display text-4xl md:text-6xl font-bold tracking-tighter mb-6">
          Bersedia untuk memandu?
        </h2>
        <p className="text-zinc-400 max-w-xl mx-auto mb-10 leading-relaxed">
          Pasukan kami sedia membantu anda menemui motosikal yang sempurna. Hubungi kami melalui WhatsApp untuk respons pantas.
        </p>
        <a
          href={WHATSAPP_URL}
          target="_blank" rel="noopener noreferrer"
          data-testid="contact-whatsapp-btn"
          className="inline-flex items-center gap-3 bg-[#25D366] text-white px-7 py-3.5 rounded-full hover:bg-[#1ebe5b] transition-colors"
        >
          Mula Sembang di WhatsApp
        </a>
      </section>
    </div>
  );
}
