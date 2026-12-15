import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Navigate, NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { sesi } from './api';
import { ModulProvider, useModul } from './modul';
import BarangPage from './pages/BarangPage';
import DashboardPage from './pages/DashboardPage';
import KolomPage from './pages/KolomPage';
import LaporanPage from './pages/LaporanPage';
import LoginPage from './pages/LoginPage';
import ModulPage from './pages/ModulPage';
import OpnamePage from './pages/OpnamePage';
import SegeraHadirPage from './pages/SegeraHadirPage';
import StokPage from './pages/StokPage';
import StrukPage from './pages/StrukPage';
import UsersPage from './pages/UsersPage';
import './style.css';

function Layout({ children }: { children: React.ReactNode }) {
  const s = sesi.get()!;
  const nav = useNavigate();
  const { modul, muat, reset } = useModul();
  const [sheet, setSheet] = useState(false);
  useEffect(() => {
    if (!modul) muat().catch(() => {});
  }, [modul, muat]);

  // Menu milik modul hanya muncul bila modulnya aktif
  const menuModul = (modul ?? []).filter((m) => m.aktif && m.menu);
  const pemilik = s.user.role === 'PEMILIK';

  function keluar() {
    sesi.clear();
    reset();
    nav('/login');
  }

  const menuLainnya = (
    <>
      {menuModul.length > 0 && <div className="grp">MODUL</div>}
      {menuModul.map((m) => (
        <NavLink key={m.kode} to={m.menu!.path} onClick={() => setSheet(false)}>
          {m.menu!.label}
        </NavLink>
      ))}
      {pemilik && (
        <>
          <div className="grp">PENGATURAN</div>
          <NavLink to="/pengaturan/kolom" onClick={() => setSheet(false)}>
            Kolom Tambahan
          </NavLink>
          <NavLink to="/pengaturan/modul" onClick={() => setSheet(false)}>
            Modul
          </NavLink>
          <NavLink to="/pengaturan/struk" onClick={() => setSheet(false)}>
            Template Struk
          </NavLink>
          <NavLink to="/pengaturan/user" onClick={() => setSheet(false)}>
            User & Akses
          </NavLink>
        </>
      )}
    </>
  );

  return (
    <div className="app">
      <aside className="side">
        <div className="logo">
          Toko<span>Rakit</span>
        </div>
        <div className="toko">{s.user.namaToko}</div>
        <NavLink to="/dashboard">Dashboard</NavLink>
        <NavLink to="/barang">Data Barang</NavLink>
        <NavLink to="/stok">Stok Masuk/Keluar</NavLink>
        <NavLink to="/laporan">Laporan</NavLink>

        {menuLainnya}

        <button className="keluar" onClick={keluar}>
          Keluar ({s.user.nama})
        </button>
      </aside>
      <main className="main">{children}</main>

      <nav className="bottombar">
        <NavLink to="/dashboard" className="bb-item">
          <span>🏠</span>Dashboard
        </NavLink>
        <NavLink to="/barang" className="bb-item">
          <span>📦</span>Barang
        </NavLink>
        <NavLink to="/stok" className="bb-item">
          <span>🔄</span>Stok
        </NavLink>
        <NavLink to="/laporan" className="bb-item">
          <span>📊</span>Laporan
        </NavLink>
        <button type="button" className="bb-item" onClick={() => setSheet(true)}>
          <span>☰</span>Lainnya
        </button>
      </nav>

      {sheet && (
        <div className="sheet-overlay" onClick={() => setSheet(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="toko">{s.user.namaToko}</div>
            {menuLainnya}
            <button
              className="keluar"
              onClick={() => {
                setSheet(false);
                keluar();
              }}
            >
              Keluar ({s.user.nama})
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Wajib({ children, pemilik }: { children: React.ReactNode; pemilik?: boolean }) {
  const s = sesi.get();
  if (!s) return <Navigate to="/login" replace />;
  if (pemilik && s.user.role !== 'PEMILIK') return <Navigate to="/dashboard" replace />;
  return <Layout>{children}</Layout>;
}

/** Halaman milik modul: kalau modulnya belum aktif, arahkan ke halaman Modul. */
function HalamanModul({ kode, children }: { kode: string; children: React.ReactNode }) {
  const { modul, aktif } = useModul();
  if (!modul) return <div className="muted">Memuat…</div>;
  if (!aktif(kode))
    return (
      <div className="kosong">
        <h2>Modul belum aktif</h2>
        <p>Aktifkan dulu modul ini di menu Pengaturan → Modul.</p>
      </div>
    );
  return <>{children}</>;
}

const segera = (kode: string, judul: string) => (
  <Wajib>
    <HalamanModul kode={kode}>
      <SegeraHadirPage judul={judul} />
    </HalamanModul>
  </Wajib>
);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <ModulProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/dashboard" element={<Wajib><DashboardPage /></Wajib>} />
          <Route path="/barang" element={<Wajib><BarangPage /></Wajib>} />
          <Route path="/stok" element={<Wajib><StokPage /></Wajib>} />
          <Route path="/laporan" element={<Wajib><LaporanPage /></Wajib>} />

          <Route path="/pengaturan/kolom" element={<Wajib pemilik><KolomPage /></Wajib>} />
          <Route path="/pengaturan/modul" element={<Wajib pemilik><ModulPage /></Wajib>} />
          <Route path="/pengaturan/struk" element={<Wajib pemilik><StrukPage /></Wajib>} />
          <Route path="/pengaturan/user" element={<Wajib pemilik><UsersPage /></Wajib>} />

          {/* Halaman modul */}
          <Route
            path="/modul/stok-opname"
            element={<Wajib><HalamanModul kode="stok_opname"><OpnamePage /></HalamanModul></Wajib>}
          />
          <Route path="/modul/barcode" element={segera('barcode_label', 'Barcode & Label')} />
          <Route path="/modul/kasir" element={segera('kasir_pos', 'Kasir (POS)')} />
          <Route path="/modul/supplier" element={segera('supplier', 'Supplier & Pembelian')} />
          <Route path="/modul/gudang" element={segera('multi_gudang', 'Multi-gudang')} />

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </ModulProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
