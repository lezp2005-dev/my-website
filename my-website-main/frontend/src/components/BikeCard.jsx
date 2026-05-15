import React from "react";
import { Link } from "react-router-dom";

export const BikeCard = ({ bike }) => {
  const img = bike.primary_image || (bike.images && bike.images[0]) || "";
  return (
    <Link
      to={`/motosikal/${bike.id}`}
      data-testid={`bike-card-${bike.id}`}
      className="bike-card group block bg-[#0e0e0e] border border-white/5 rounded-2xl overflow-hidden"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-[#0a0a0a]">
        {img ? (
          <img
            src={img}
            alt={`${bike.brand} ${bike.name}`}
            className="bike-img absolute inset-0 w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center text-zinc-700 text-sm">No Image</div>
        )}
        {bike.is_promotion && (
          <span className="absolute top-3 left-3 bg-white text-black text-[10px] font-semibold uppercase tracking-[0.15em] px-2.5 py-1 rounded-full">
            Promosi
          </span>
        )}
      </div>
      <div className="p-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-500 mb-1.5">
          {bike.brand}
        </p>
        <h3 className="font-display text-lg font-medium text-white tracking-tight">
          {bike.name}
        </h3>
      </div>
    </Link>
  );
};
