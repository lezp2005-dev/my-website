import React from "react";
import "./App.css";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider } from "./lib/auth";
import { Navbar, Footer } from "./components/Layout";
import { FloatingWhatsApp } from "./components/FloatingWhatsApp";
import HomePage from "./pages/HomePage";
import CatalogPage from "./pages/CatalogPage";
import MotorcycleDetailPage from "./pages/MotorcycleDetailPage";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";

function Shell() {
  const { pathname } = useLocation();
  const hideChrome = pathname.startsWith("/admin");

  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/katalog/:slug" element={<CatalogPage />} />
        <Route path="/motosikal/:id" element={<MotorcycleDetailPage />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminDashboard />} />
      </Routes>
      {!hideChrome && <Footer />}
      <FloatingWhatsApp />
    </>
  );
}

function App() {
  return (
    <div className="App">
      <AuthProvider>
        <BrowserRouter>
          <Shell />
          <Toaster position="top-right" theme="dark" />
        </BrowserRouter>
      </AuthProvider>
    </div>
  );
}

export default App;
