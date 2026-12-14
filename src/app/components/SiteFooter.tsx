import Link from './SiteLink'
import GradientWaves from './GradientWaves'
import { whatsappLink } from '../contact'
import { STUDIO_MAPS_URL } from '../location'
import { productionServices, type ProductionService } from '../layanan/services'
import type { ContactSettings } from '../../lib/cms-types'
import { DEFAULT_BRAND_LOGO_URL } from '../../lib/supabase/media'

type SiteFooterProps = {
  services?: ProductionService[]
  contact?: ContactSettings
}

export default function SiteFooter({ services = productionServices, contact }: SiteFooterProps) {
  const waNumber = contact?.whatsappNumber
  const instagramUrl = contact?.instagramUrl || 'https://www.instagram.com/north.production/'

  return <footer className="np-footer">
    <div className="np-footer-scene">
      <div className="np-footer-waves" aria-hidden="true">
        <GradientWaves
          className="np-footer-waves-canvas"
          horizonColor="#6E3212"
          waveColor="#471E09"
          crestColor="#E89A4E"
          backgroundColor="transparent"
          speed={0.18}
          amplitude={2.2}
          waveScale={0.58}
          turbulence={14}
          sheen={0.14}
          brightness={0.95}
          quality="medium"
          opacity={0.78}
          intro
          mouseInteraction
        />
      </div>
      <div className="np-footer-frame">
        <div className="np-footer-main">
          <div className="np-footer-brand-col">
            <div className="np-footer-topline">
              <Link className="np-footer-logo-link" href="/" aria-label="North Production, beranda">
                <img className="np-footer-logo" src={contact?.logoUrl || DEFAULT_BRAND_LOGO_URL} alt="" />
                <span className="np-footer-brand-copy">
                  <span className="np-footer-brand-name">NORTH PRODUCTION</span>
                  <span className="np-footer-brand-sub">PHOTO &middot; VIDEO PRODUCTION</span>
                </span>
              </Link>
            </div>
            <p className="np-footer-tagline">
              Studio produksi foto dan video untuk brand, perusahaan, hotel, dan event di Yogyakarta dan seluruh Indonesia.
            </p>
          </div>

          <div className="np-footer-grid">
              <div className="np-footer-col">
                <h2 className="np-footer-col-title">Navigasi</h2>
                <Link href="/">Beranda</Link>
                <Link href="/#layanan">Layanan Kami</Link>
                <Link href="/#about">Tentang Kami</Link>
                <Link href="/#ikuti-kami">Galeri Instagram</Link>
                <Link href="/#contact">Kontak &amp; Lokasi</Link>
              </div>
              <div className="np-footer-col">
                <h2 className="np-footer-col-title">Layanan</h2>
                {services.map(service => <Link href={`/layanan/${service.slug}`} key={service.slug}>{service.name}</Link>)}
              </div>
              <div className="np-footer-col np-footer-featured">
                <h2 className="np-footer-col-title">Terhubung</h2>
                <div className="np-footer-social-list" aria-label="Sosial media dan kontak North Production">
                  <a
                    className="np-footer-social-item"
                    href={whatsappLink('Halo, saya ingin menghubungi North Production.', waNumber)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <span className="np-footer-social-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4.85 16A8.6 8.6 0 1 1 8.26 19.29L3.4 20.6Z" />
                        <path d="M9.7 7.8c-.4 0-1 .4-1.2 1-.3.9-.1 2.6 1.2 4.2 1.3 1.6 3 2.6 4.5 2.8.9.1 1.7-.5 2-1.2.2-.4.1-.8-.3-1l-1.6-.7c-.3-.2-.7-.1-.9.2l-.5.5c-.7-.3-1.8-1.4-2.2-2.2l.5-.5c.3-.3.4-.6.2-1l-.7-1.6c-.2-.4-.6-.5-1-.5Z" fill="currentColor" stroke="none" />
                      </svg>
                    </span>
                    <span className="np-footer-social-label">WhatsApp</span>
                  </a>
                  <a
                    className="np-footer-social-item"
                    href={instagramUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <span className="np-footer-social-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
                        <circle cx="12" cy="12" r="4" />
                        <circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none" />
                      </svg>
                    </span>
                    <span className="np-footer-social-label">Instagram</span>
                  </a>
                  <a
                    className="np-footer-social-item"
                    href={STUDIO_MAPS_URL}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <span className="np-footer-social-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 1 1 13 0c0 5.4-6.5 11-6.5 11Z" />
                        <circle cx="12" cy="10" r="2.35" />
                      </svg>
                    </span>
                    <span className="np-footer-social-label">Google Maps</span>
                  </a>
                </div>
              </div>
          </div>
        </div>
      </div>
    </div>
  </footer>
}
