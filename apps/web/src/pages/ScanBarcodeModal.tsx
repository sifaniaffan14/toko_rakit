import { BrowserMultiFormatReader } from '@zxing/browser';
import type { IScannerControls } from '@zxing/browser';
import { useEffect, useRef, useState } from 'react';

/**
 * Scan barcode pakai kamera (browser). Alat scanner fisik (USB/Bluetooth)
 * tidak butuh ini sama sekali -- alat seperti itu meniru keyboard dan
 * langsung "mengetik" ke field Barcode biasa begitu field-nya difokus.
 */
export default function ScanBarcodeModal({ onHasil, onBatal }: { onHasil: (kode: string) => void; onBatal: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const [galat, setGalat] = useState('');

  useEffect(() => {
    let dihentikan = false;
    const reader = new BrowserMultiFormatReader();

    reader
      .decodeFromConstraints({ video: { facingMode: 'environment' } }, videoRef.current!, (result, _err, controls) => {
        controlsRef.current = controls;
        if (result && !dihentikan) {
          dihentikan = true;
          controls.stop();
          onHasil(result.getText());
        }
      })
      .catch((e) => {
        setGalat(e instanceof Error ? e.message : 'Tidak bisa mengakses kamera. Pastikan izin kamera diberikan.');
      });

    return () => {
      dihentikan = true;
      controlsRef.current?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="modal" onClick={onBatal}>
      <div className="panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420 }}>
        <h3>Scan barcode</h3>
        {galat ? (
          <div className="galat">{galat}</div>
        ) : (
          <video ref={videoRef} muted playsInline style={{ width: '100%', borderRadius: 8, background: '#000' }} />
        )}
        <div className="row" style={{ marginTop: 12 }}>
          <button type="button" className="btn alt" onClick={onBatal}>
            Batal
          </button>
        </div>
      </div>
    </div>
  );
}
