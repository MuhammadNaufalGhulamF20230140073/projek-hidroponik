'use client';

import React, { useState } from 'react';
import { Lock, X, Loader2, Eye, EyeOff } from 'lucide-react';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function AdminLoginModal({ isOpen, ...props }: AdminLoginModalProps) {
  // Dirender ulang dari nol setiap dibuka, sehingga input & pesan error selalu bersih
  if (!isOpen) return null;
  return <LoginForm {...props} />;
}

function LoginForm({ onClose, onSuccess }: Omit<AdminLoginModalProps, 'isOpen'>) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        onSuccess();
      } else {
        setError(data.error || 'Gagal masuk.');
      }
    } catch {
      setError('Tidak dapat menghubungi server.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="fixed inset-0 bg-zinc-950/70 backdrop-blur-xs" onClick={onClose} aria-hidden="true" />

      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-login-title"
        className="relative z-10 w-full max-w-sm rounded-2xl border border-zinc-300 bg-white p-5 sm:p-6 shadow-2xl space-y-4"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          aria-label="Tutup"
          className="absolute top-4 right-4 p-1.5 rounded-xl text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800 shrink-0">
            <Lock className="h-5 w-5" />
          </div>
          <div className="pr-6">
            <h2 id="admin-login-title" className="text-sm sm:text-base font-black text-zinc-950">
              Masuk sebagai Admin
            </h2>
            <p className="text-xs text-zinc-600 mt-0.5">
              Mengubah pompa dan pengaturan nutrisi butuh password admin.
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="admin-password" className="text-xs font-bold text-zinc-800">
            Password
          </label>
          <div className="relative">
            <input
              autoFocus
              id="admin-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isSubmitting}
              className="w-full rounded-xl border border-zinc-300 pl-3 pr-10 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            {/* Tombol lihat / sembunyikan password saat mengetik */}
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
              aria-pressed={showPassword}
              title={showPassword ? 'Sembunyikan password' : 'Lihat password'}
              className="absolute inset-y-0 right-0 flex items-center px-3 text-zinc-500 hover:text-zinc-800 cursor-pointer"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {error && (
            <p role="alert" className="text-xs font-semibold text-red-700">
              {error}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting || !password}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
        >
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Masuk
        </button>
      </form>
    </div>
  );
}
