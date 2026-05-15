import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../lib/auth";

const NAV_LINKS = [
  { to: "/", label: "Utama" },
  { to: "/katalog/bawah-250cc", label: "Bawah 250cc" },
  { to: "/katalog/250cc-ke-atas", label: "250cc Ke Atas" },
  { to: "/katalog/elektrik", label: "Elektrik" },
];

export const Navbar = () => {
  const { user } = useAuth();
  const { pathname } = useLocation();

  return (
    <nav
      data-testid="main-navbar"
      className="fixed top-0 left-0 right-0 z-50 bg-[#050505]/70 backdrop-blur-2xl border-b border-white/5"
    >
      <div className="max-w-7xl mx-auto px-6 md:px-12 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2" data-testid="logo-link">
          <span className="font-display font-bold text-xl tracking-tight">MOTO</span>
          <span className="font-display font-light text-xl tracking-[0.3em] text-zinc-400">ELITE</span>
        </Link>

        <div className="hidden md:flex items-center gap-8">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              data-testid={`nav-${l.to.replace(/\//g, "-")}`}
              className={`text-sm tracking-wide transition-colors ${
                pathname === l.to ? "text-white" : "text-zinc-400 hover:text-white"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <Link
              to="/admin"
              data-testid="admin-link"
              className="text-sm bg-white text-black px-4 py-2 rounded-full hover:bg-zinc-200 transition-colors"
            >
              Dashboard
            </Link>
          ) : (
            <Link
              to="/admin/login"
              data-testid="admin-login-link"
              className="text-sm text-zinc-400 hover:text-white transition-colors"
            >
              Admin
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
};

export const Footer = () => (
  <footer className="border-t border-white/5 bg-[#050505] mt-32">
    <div className="max-w-7xl mx-auto px-6 md:px-12 py-16 grid grid-cols-1 md:grid-cols-4 gap-10">
      <div className="md:col-span-2">
        <div className="flex items-center gap-2 mb-4">
          <span className="font-display font-bold text-2xl tracking-tight">MOTO</span>
          <span className="font-display font-light text-2xl tracking-[0.3em] text-zinc-400">ELITE</span>
        </div>
        <p className="text-zinc-500 max-w-md leading-relaxed">
          Showroom premium motosikal Malaysia. Pengalaman membeli motosikal yang elegan,
          mudah dan boleh dipercayai.
        </p>
      </div>
      <div>
        <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500 mb-4">Kategori</h4>
        <ul className="space-y-3 text-zinc-400 text-sm">
          <li><Link to="/katalog/bawah-250cc" className="hover:text-white">Bawah 250cc</Link></li>
          <li><Link to="/katalog/250cc-ke-atas" className="hover:text-white">250cc Ke Atas</Link></li>
          <li><Link to="/katalog/elektrik" className="hover:text-white">Elektrik</Link></li>
        </ul>
      </div>
      <div>
        <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500 mb-4">Hubungi</h4>
        <ul className="space-y-3 text-zinc-400 text-sm">
          <li>WhatsApp: +60 18-241 7357</li>
          <li>Kuala Lumpur, Malaysia</li>
        </ul>
      </div>
    </div>
    <div className="border-t border-white/5">
      <div className="max-w-7xl mx-auto px-6 md:px-12 py-6 text-center text-xs text-zinc-600">
        © {new Date().getFullYear()} MotoElite. Hak Cipta Terpelihara.
      </div>
    </div>
  </footer>
);
