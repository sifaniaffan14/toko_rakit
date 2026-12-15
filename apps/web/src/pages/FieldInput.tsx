import { CustomField } from '../api';

/**
 * Merender satu input berdasarkan definisi kolom buatan toko.
 * Inilah yang membuat form barang "berubah sendiri" tanpa coding.
 */
export default function FieldInput({
  field,
  value,
  onChange,
}: {
  field: CustomField;
  value: string | number | null | undefined;
  onChange: (v: string | number | null) => void;
}) {
  const v = value ?? '';
  switch (field.tipe) {
    case 'PILIHAN':
      return (
        <select value={v} onChange={(e) => onChange(e.target.value || null)} required={field.wajib}>
          <option value="">— pilih —</option>
          {(field.opsi ?? []).map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      );
    case 'ANGKA':
      return (
        <input
          type="number"
          value={v}
          required={field.wajib}
          onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
        />
      );
    case 'TANGGAL':
      return <input type="date" value={v} required={field.wajib} onChange={(e) => onChange(e.target.value || null)} />;
    default:
      return <input value={v} required={field.wajib} onChange={(e) => onChange(e.target.value || null)} />;
  }
}
