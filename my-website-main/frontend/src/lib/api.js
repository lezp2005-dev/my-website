import axios from "axios";

export const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;
export const WHATSAPP_NUMBER = "60182417357";

export const api = axios.create({
  baseURL: API,
  withCredentials: true,
});

export const CATEGORIES = {
  below_250cc: { label: "Bawah 250cc", slug: "bawah-250cc" },
  above_250cc: { label: "250cc Ke Atas", slug: "250cc-ke-atas" },
  electric: { label: "Motosikal Elektrik", slug: "elektrik" },
};

export const SLUG_TO_CAT = {
  "bawah-250cc": "below_250cc",
  "250cc-ke-atas": "above_250cc",
  "elektrik": "electric",
};

export const TYPES = [
  { value: "sportbike", label: "Sportbike" },
  { value: "naked", label: "Naked Bike" },
  { value: "scooter", label: "Skuter" },
  { value: "touring", label: "Touring" },
  { value: "adventure", label: "Adventure" },
  { value: "superbike", label: "Superbike" },
  { value: "electric", label: "Elektrik" },
];

export const formatRM = (n) =>
  new Intl.NumberFormat("ms-MY", { style: "currency", currency: "MYR", maximumFractionDigits: 0 }).format(n || 0);
