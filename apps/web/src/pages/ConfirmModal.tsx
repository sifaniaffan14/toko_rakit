/** Modal konfirmasi pengganti window.confirm(), dengan slot error inline. */
export default function ConfirmModal({
  pesan,
  galat,
  labelYa = 'Hapus',
  onYa,
  onBatal,
}: {
  pesan: string;
  galat?: string;
  labelYa?: string;
  onYa: () => void;
  onBatal: () => void;
}) {
  return (
    <div className="modal" onClick={onBatal}>
      <div className="panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 360 }}>
        <p>{pesan}</p>
        {galat && <div className="galat" style={{ marginTop: 12 }}>{galat}</div>}
        <div className="row" style={{ marginTop: 16, justifyContent: 'flex-end' }}>
          <button type="button" className="btn alt" onClick={onBatal}>
            Batal
          </button>
          <button type="button" className="btn" style={{ background: '#dc2626' }} onClick={onYa}>
            {labelYa}
          </button>
        </div>
      </div>
    </div>
  );
}
