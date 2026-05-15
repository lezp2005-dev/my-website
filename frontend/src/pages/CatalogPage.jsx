import React, { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { api, CATEGORIES, SLUG_TO_CAT, TYPES } from "../lib/api";
import { BikeCard } from "../components/BikeCard";

export default function CatalogPage() {
  const { slug } = useParams();
  const category = SLUG_TO_CAT[slug];
  const catLabel = Object.values(CATEGORIES).find((c) => c.slug === slug)?.label || "Katalog";

  const [bikes, setBikes] = useState([]);
  const [brands, setBrands] = useState([]);
  const [filters, setFilters] = useState({ brand: "", type: "", search: "", min_price: "", max_price: "" });

  useEffect(() => {
    if (!category) return;
    api.get("/motorcycles/brands", { params: { category } }).then((r) => setBrands(r.data));
  }, [category]);

  useEffect(() => {
    if (!category) return;
    const params = { category };
    if (filters.brand) params.brand = filters.brand;
    if (filters.type) params.type = filters.type;
    if (filters.search) params.search = filters.search;
    if (filters.min_price) params.min_price = Number(filters.min_price);
    if (filters.max_price) params.max_price = Number(filters.max_price);
    api.get("/motorcycles", { params }).then((r) => setBikes(r.data));
  }, [category, filters]);

  const resetFilters = () => setFilters({ brand: "", type: "", search: "", min_price: "", max_price: "" });

  const hasFilters = useMemo(() => Object.values(filters).some((v) => v !== ""), [filters]);

  return (
    <div className="bg-[#050505] min-h-screen pt-20">
      <div className="max-w-7xl mx-auto px-6 md:px-12 py-12 md:py-20">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-500 mb-4">Katalog</p>
        <h1 className="font-display text-4xl md:text-6xl font-bold tracking-tighter mb-3">{catLabel}</h1>
        <p className="text-zinc-400">Layari motosikal mengikut jenama, jenis dan harga.</p>

        {/* Filters */}
        <div className="mt-10 p-5 bg-[#0e0e0e] border border-white/5 rounded-2xl grid grid-cols-1 md:grid-cols-5 gap-3">
          <input
            data-testid="filter-search"
            placeholder="Cari model atau jenama..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            className="bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-sm focus:border-white/40 outline-none"
          />
          <select
            data-testid="filter-brand"
            value={filters.brand}
            onChange={(e) => setFilters({ ...filters, brand: e.target.value })}
            className="bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-sm focus:border-white/40 outline-none"
          >
            <option value="">Semua Jenama</option>
            {brands.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
          <select
            data-testid="filter-type"
            value={filters.type}
            onChange={(e) => setFilters({ ...filters, type: e.target.value })}
            className="bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-sm focus:border-white/40 outline-none"
          >
            <option value="">Semua Jenis</option>
            {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
          <input
            data-testid="filter-min-price"
            placeholder="Harga Min (RM)"
            type="number"
            value={filters.min_price}
            onChange={(e) => setFilters({ ...filters, min_price: e.target.value })}
            className="bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-sm focus:border-white/40 outline-none"
          />
          <input
            data-testid="filter-max-price"
            placeholder="Harga Maks (RM)"
            type="number"
            value={filters.max_price}
            onChange={(e) => setFilters({ ...filters, max_price: e.target.value })}
            className="bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-sm focus:border-white/40 outline-none"
          />
        </div>
        {hasFilters && (
          <div className="mt-3 flex justify-end">
            <button
              onClick={resetFilters}
              data-testid="filter-reset"
              className="text-xs text-zinc-400 hover:text-white underline"
            >
              Reset Tapisan
            </button>
          </div>
        )}

        {/* Results */}
        <div className="mt-12">
          <p className="text-sm text-zinc-500 mb-6">{bikes.length} motosikal dijumpai</p>
          {bikes.length === 0 ? (
            <div className="py-32 text-center text-zinc-500">Tiada motosikal dijumpai.</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {bikes.map((b) => <BikeCard key={b.id} bike={b} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
