'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { DEFAULT_BRAND_LOGO_URL } from '../../../lib/supabase/media'
import { AlertIcon, EyeIcon, EyeOffIcon } from './AdminIcons'

type AdminLoginProps = {
  onSuccess: (adminName?: string | null) => void
}

export default function AdminLogin({ onSuccess }: AdminLoginProps) {
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!password.trim()) {
      setError('Masukkan kata sandi studio terlebih dahulu.')
      return
    }

    setSubmitting(true)
    setError(null)

    try {
      const response = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      const payload = (await response.json()) as {
        authenticated?: boolean
        name?: string | null
        error?: string
      }

      if (!response.ok || !payload.authenticated) {
        setError(payload.error || 'Kata sandi tidak sesuai. Periksa kembali lalu coba lagi.')
        setSubmitting(false)
        return
      }

      onSuccess(payload.name ?? null)
    } catch {
      setError('Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.')
      setSubmitting(false)
    }
  }

  return (
    <div className="np-admin-root" data-scroll-reveal="off">
      <main id="main" className="np-admin-login">
        <section className="np-admin-login-brand np-admin-dark-surface" aria-label="Identitas North Production">
          <div className="np-admin-brand-mark">
            <img
              className="np-admin-brand-logo"
              src={DEFAULT_BRAND_LOGO_URL}
              alt="Logo North Production"
              width={52}
              height={38}
            />
            <span>NORTH PRODUCTION · STUDIO CMS</span>
          </div>

          <div className="np-admin-login-copy">
            <h1>Panel pengelola konten North Production.</h1>
            <p>
              Atur beranda studio, layanan produksi, daftar harga, contoh portofolio, galeri Instagram, dan kontak WhatsApp dari satu meja kerja editorial.
            </p>
          </div>

          <ol className="np-admin-login-pillars" aria-label="Prinsip kerja studio">
            <li>
              <span>01</span>
              <strong>RANCANG ARAH VISUAL</strong>
            </li>
            <li>
              <span>02</span>
              <strong>ABADIKAN KARYA TERBAIK</strong>
            </li>
            <li>
              <span>03</span>
              <strong>HIDUPKAN DI SETIAP KANAL</strong>
            </li>
          </ol>
        </section>

        <section className="np-admin-login-panel" aria-labelledby="admin-login-heading">
          <div className="np-admin-login-card">
            <div className="np-admin-login-card-head">
              <p className="np-admin-section-code">AKSES STUDIO</p>
              <h2 id="admin-login-heading">Masuk sebagai Admin</h2>
              <p className="np-admin-login-subtitle">
                Masukkan kata sandi studio untuk mengelola konten website North Production.
              </p>
            </div>

            <form className="np-admin-form" onSubmit={handleSubmit} noValidate>
              <div className="np-admin-field">
                <label htmlFor="np-admin-pw">Kata sandi admin</label>
                <div className="np-admin-password-wrap">
                  <input
                    id="np-admin-pw"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    className="np-admin-input"
                    placeholder="Masukkan kata sandi"
                    value={password}
                    onChange={event => {
                      setPassword(event.target.value)
                      if (error) setError(null)
                    }}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? 'np-admin-login-error' : undefined}
                    disabled={submitting}
                    required
                  />
                  <button
                    type="button"
                    className="np-admin-pw-toggle"
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    title={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    onClick={() => setShowPassword(value => !value)}
                  >
                    {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                  </button>
                </div>
              </div>

              {error && (
                <div id="np-admin-login-error" className="np-admin-alert" role="alert">
                  <AlertIcon />
                  <span>{error}</span>
                </div>
              )}

              <button type="submit" className="np-admin-btn-primary np-admin-login-submit" disabled={submitting}>
                {submitting ? 'Memeriksa kata sandi...' : 'Masuk ke Dashboard'}
              </button>
            </form>

            <Link href="/" className="np-admin-login-back">
              Kembali ke situs publik North Production
            </Link>
          </div>
        </section>
      </main>
    </div>
  )
}
