import { createContext, ReactNode, useCallback, useContext, useState } from 'react';
import { api, Modul } from './api';

interface ModulCtx {
  modul: Modul[] | null;
  muat: () => Promise<void>;
  aktif: (kode: string) => boolean;
  reset: () => void;
}

const Ctx = createContext<ModulCtx>(null!);

/** Menyimpan daftar modul toko supaya sidebar dan halaman tahu modul mana yang aktif. */
export function ModulProvider({ children }: { children: ReactNode }) {
  const [modul, setModul] = useState<Modul[] | null>(null);
  const muat = useCallback(async () => setModul(await api<Modul[]>('/modul')), []);
  const aktif = useCallback((kode: string) => !!modul?.find((m) => m.kode === kode && m.aktif), [modul]);
  return <Ctx.Provider value={{ modul, muat, aktif, reset: () => setModul(null) }}>{children}</Ctx.Provider>;
}

export const useModul = () => useContext(Ctx);
