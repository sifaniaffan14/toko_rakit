import { InputHTMLAttributes, useState } from 'react';

export default function PasswordInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const [tampil, setTampil] = useState(false);
  return (
    <div className="password-field">
      <input {...props} type={tampil ? 'text' : 'password'} />
      <button
        type="button"
        className="password-toggle"
        onClick={() => setTampil(!tampil)}
        tabIndex={-1}
        aria-label={tampil ? 'Sembunyikan password' : 'Tampilkan password'}
      >
        {tampil ? '🙈' : '👁️'}
      </button>
    </div>
  );
}
