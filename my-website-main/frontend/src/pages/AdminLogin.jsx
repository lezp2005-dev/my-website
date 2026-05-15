import React, { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "../lib/auth";

export default function AdminLogin() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/admin" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      await login(email, password);
      navigate("/admin");
    } catch (e) {
      const d = e.response?.data?.detail;
      setErr(typeof d === "string" ? d : "Log masuk gagal");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen pt-20 bg-[#050505] grid place-items-center px-6">
      <div className="w-full max-w-md bg-[#0e0e0e] border border-white/10 rounded-2xl p-10">
        <h1 className="font-display text-3xl font-bold tracking-tight mb-2">Admin Log Masuk</h1>
        <p className="text-zinc-400 text-sm mb-8">Akses dashboard pengurusan motosikal.</p>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="text-xs text-zinc-500 uppercase tracking-wider">Email</label>
            <input
              type="email"
              required
              data-testid="login-email-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full mt-2 bg-white/5 border border-white/10 rounded-lg px-4 py-3 outline-none focus:border-white/40"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-500 uppercase tracking-wider">Kata Laluan</label>
            <input
              type="password"
              required
              data-testid="login-password-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full mt-2 bg-white/5 border border-white/10 rounded-lg px-4 py-3 outline-none focus:border-white/40"
            />
          </div>
          {err && <div className="text-sm text-red-400" data-testid="login-error">{err}</div>}
          <button
            type="submit"
            disabled={loading}
            data-testid="login-submit-btn"
            className="w-full bg-white text-black font-medium py-3.5 rounded-full hover:bg-zinc-200 transition-colors disabled:opacity-50"
          >
            {loading ? "Memuatkan..." : "Log Masuk"}
          </button>
        </form>
      </div>
    </div>
  );
}
