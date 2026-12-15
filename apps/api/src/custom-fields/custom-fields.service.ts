import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, eq } from 'drizzle-orm';
import { Db, InjectDb, isUniqueViolation } from '../db/db.module';
import { CustomField, customFields } from '../db/schema';
import { BuatFieldDto, UbahFieldDto } from './custom-fields.dto';

export type Atribut = Record<string, string | number | null>;

@Injectable()
export class CustomFieldsService {
  constructor(@InjectDb() private db: Db) {}

  daftar(tokoId: string, entitas = 'barang') {
    return this.db
      .select()
      .from(customFields)
      .where(and(eq(customFields.tokoId, tokoId), eq(customFields.entitas, entitas)))
      .orderBy(asc(customFields.urutan), asc(customFields.label));
  }

  async buat(tokoId: string, dto: BuatFieldDto) {
    const kode = dto.kode ?? slug(dto.label);
    if (!kode) throw new BadRequestException('Label tidak bisa dijadikan kode');
    try {
      const [f] = await this.db
        .insert(customFields)
        .values({
          tokoId,
          kode,
          label: dto.label,
          tipe: dto.tipe,
          opsi: dto.tipe === 'PILIHAN' ? dto.opsi : null,
          wajib: dto.wajib ?? false,
          urutan: dto.urutan ?? 0,
        })
        .returning();
      return f;
    } catch (e) {
      if (isUniqueViolation(e)) throw new ConflictException(`Kolom dengan kode "${kode}" sudah ada`);
      throw e;
    }
  }

  async ubah(tokoId: string, id: string, dto: UbahFieldDto) {
    const [f] = await this.db
      .update(customFields)
      .set(dto)
      .where(and(eq(customFields.id, id), eq(customFields.tokoId, tokoId)))
      .returning();
    if (!f) throw new NotFoundException('Kolom tidak ditemukan');
    return f;
  }

  async hapus(tokoId: string, id: string) {
    // Nilai lama di barang.atribut dibiarkan; kolom hanya tidak ditampilkan lagi.
    const res = await this.db
      .delete(customFields)
      .where(and(eq(customFields.id, id), eq(customFields.tokoId, tokoId)))
      .returning({ id: customFields.id });
    if (res.length === 0) throw new NotFoundException('Kolom tidak ditemukan');
    return { ok: true };
  }

  /**
   * Inti konsep "tanpa coding": nilai atribut barang divalidasi
   * berdasarkan definisi kolom yang dibuat pemilik toko sendiri.
   * Kunci yang tidak dikenal dibuang, tipe dicek, kolom wajib harus terisi.
   */
  async validasiAtribut(tokoId: string, input: Record<string, unknown> = {}): Promise<Atribut> {
    const fields = await this.daftar(tokoId);
    const hasil: Atribut = {};
    const galat: string[] = [];

    for (const f of fields) {
      const nilai = input[f.kode];
      if (nilai === undefined || nilai === null || nilai === '') {
        if (f.wajib) galat.push(`${f.label} wajib diisi`);
        continue;
      }
      const cek = cekTipe(f, nilai);
      if ('galat' in cek) galat.push(cek.galat);
      else hasil[f.kode] = cek.nilai;
    }
    if (galat.length) throw new BadRequestException(galat);
    return hasil;
  }
}

function cekTipe(f: CustomField, nilai: unknown): { nilai: string | number } | { galat: string } {
  switch (f.tipe) {
    case 'ANGKA': {
      const n = typeof nilai === 'number' ? nilai : Number(nilai);
      return Number.isFinite(n) ? { nilai: n } : { galat: `${f.label} harus berupa angka` };
    }
    case 'TANGGAL': {
      const s = String(nilai);
      return /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s))
        ? { nilai: s }
        : { galat: `${f.label} harus tanggal dengan format YYYY-MM-DD` };
    }
    case 'PILIHAN': {
      const opsi = f.opsi ?? [];
      const s = String(nilai);
      return opsi.includes(s) ? { nilai: s } : { galat: `${f.label} harus salah satu dari: ${opsi.join(', ')}` };
    }
    default:
      return { nilai: String(nilai).slice(0, 500) };
  }
}

function slug(s: string) {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/^(\d)/, 'f_$1')
    .slice(0, 40);
}
