import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Navigate, NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { sesi } from './api';
import BarangPage from './pages/BarangPage';
import KolomPage from './pages/KolomPage';
import LoginPage from './pages/LoginPage';
import './style.css';

function Layout({ children }: { children: React.ReactNode }) {
  const s = sesi.get()!;
  const nav = useNavigate();
  return (
    <div className="app">
      <aside className="side">
        <div className="logo">
          Toko<span>Rakit</span>
        </div>
        <div className="toko">{s.user.namaToko}</div>
        <NavLink to="/barang">Data Barang</NavLink>
        {s.user.role === 'PEMILIK' && (
          <>
            <div className="grp">PENGATURAN</div>
            <NavLink to="/pengaturan/kolom">Kolom Tambahan</NavLink>
          </>
        )}
        <button
          className="keluar"
          onClick={() => {
            sesi.clear();
            nav('/login');
          }}
        >
          Keluar ({s.user.nama})
        </button>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}

function Wajib({ children, pemilik }: { children: React.ReactNode; pemilik?: boolean }) {
  const s = sesi.get();
  if (!s) return <Navigate to="/login" replace />;
  if (pemilik && s.user.role !== 'PEMILIK') return <Navigate to="/barang" replace />;
  return <Layout>{children}</Layout>;
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/barang" element={<Wajib><BarangPage /></Wajib>} />
        <Route path="/pengaturan/kolom" element={<Wajib pemilik><KolomPage /></Wajib>} />
        <Route path="*" element={<Navigate to="/barang" replace />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
);
