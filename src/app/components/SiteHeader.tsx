'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import Link from './SiteLink'
import { productionServices, type ProductionService } from '../layanan/services'
import { priceCategories, type PriceCategory } from '../harga/packages'
import { workSamples, type WorkSample } from '../contoh-foto-video/samples'
import { whatsappLink } from '../contact'
import { DEFAULT_BRAND_LOGO_URL } from '../../lib/supabase/media'

type SiteHeaderProps = {
  variant?: 'default' | 'editorial' | 'dark-glass'
  services?: ProductionService[]
  categories?: PriceCategory[]
  samples?: WorkSample[]
  whatsappNumber?: string
  logoUrl?: string
}

function ChevronDown() {
  return <svg className="nav-chevron" viewBox="0 0 12 8" fill="none" aria-hidden="true"><path d="m1 1 5 5 5-5" stroke="currentColor" strokeWidth="1.5" /></svg>
}

export default function SiteHeader({
  variant = 'default',
  services = productionServices,
  categories = priceCategories,
  samples = workSamples,
  whatsappNumber,
  logoUrl,
}: SiteHeaderProps) {
  const dropdowns = [
    {
      label: 'Layanan',
      href: '/layanan',
      items: services.map(service => ({ label: service.name, href: `/layanan/${service.slug}` })),
    },
    {
      label: 'Daftar Harga',
      href: '/harga',
      items: categories.map(category => ({ label: category.name, href: `/harga/${category.slug}` })),
    },
    {
      label: 'Contoh foto dan video',
      href: '/contoh-foto-video',
      items: samples.map(sample => ({ label: sample.label, href: `/contoh-foto-video/${sample.slug}` })),
    },
  ]
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [openDropdown, setOpenDropdown] = useState<string | null>(null)
  const pathname = usePathname()
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    let frame = 0
    const updateScrollState = () => {
      if (frame) return
      frame = window.requestAnimationFrame(() => {
        frame = 0
        setScrolled(window.scrollY > 32)

        const nav = document.querySelector<HTMLElement>('.np-nav')
        if (!nav) return
        const sampleY = Math.min(nav.offsetHeight / 2, window.innerHeight - 1)
        const sections = document.querySelectorAll<HTMLElement>('#main section, #main article, #main > div')
        let section: HTMLElement | null = null
        for (const candidate of sections) {
          const bounds = candidate.getBoundingClientRect()
          if (bounds.top <= sampleY && bounds.bottom > sampleY) {
            if (!section || section.contains(candidate)) section = candidate
          }
        }

        let surface: HTMLElement | null = section
        let rgb: number[] | null = null
        while (surface && surface.id !== 'main') {
          const style = window.getComputedStyle(surface)
          if (style.backgroundImage !== 'none') {
            const backgroundChannels = style.backgroundColor.match(/[\d.]+/g)?.map(Number)
            const backgroundRgb = backgroundChannels && backgroundChannels.length >= 3
              && (backgroundChannels.length < 4 || backgroundChannels[3] > 0.05)
              ? backgroundChannels.slice(0, 3).map(Math.round)
              : null
            if (style.backgroundImage.includes('url(')) {
              rgb = backgroundRgb ?? [20, 8, 2]
            } else {
              const gradientColors = Array.from(style.backgroundImage.matchAll(/rgba?\(([^)]+)\)/g))
                .map(match => match[1].match(/[\d.]+/g)?.map(Number) ?? [])
                .filter(channels => channels.length >= 3 && (channels.length < 4 || channels[3] > 0.08))
                .slice(-3)
              rgb = gradientColors.length
                ? [0, 1, 2].map(channel => Math.round(gradientColors.reduce((sum, color) => sum + color[channel], 0) / gradientColors.length))
                : backgroundRgb ?? [20, 8, 2]
            }
            break
          }
          const background = style.backgroundColor
          const channels = background.match(/[\d.]+/g)?.map(Number)
          if (channels && channels.length >= 3 && (channels.length < 4 || channels[3] > 0.05)) {
            rgb = channels.slice(0, 3).map(channel => Math.round(channel))
            break
          }
          surface = surface.parentElement
        }

        if (!rgb) {
          const background = window.getComputedStyle(document.body).backgroundColor
          const channels = background.match(/[\d.]+/g)?.map(Number)
          rgb = channels?.length && channels.length >= 3 ? channels.slice(0, 3).map(Math.round) : [20, 8, 2]
        }

        const luminance = (rgb[0] * 299 + rgb[1] * 587 + rgb[2] * 114) / 1000
        nav.dataset.theme = luminance > 145 ? 'light' : 'dark'
      })
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false)
        setOpenDropdown(null)
      }
    }
    const closeOnOutsideClick = (event: PointerEvent) => {
      const target = event.target
      if (target instanceof Element && !target.closest('.nav-links, .np-navigation-menu')) {
        setOpenDropdown(null)
      }
    }
    updateScrollState()
    window.addEventListener('scroll', updateScrollState, { passive: true })
    window.addEventListener('keydown', closeOnEscape)
    document.addEventListener('pointerdown', closeOnOutsideClick)
    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', updateScrollState)
      window.removeEventListener('keydown', closeOnEscape)
      document.removeEventListener('pointerdown', closeOnOutsideClick)
    }
  }, [variant])

  const closeMobileMenu = () => {
    setMobileOpen(false)
    setOpenDropdown(null)
  }
  const toggleDropdown = (label: string) => {
    setOpenDropdown(current => current === label ? null : label)
  }
  const isActivePath = (href: string) => pathname === href || pathname.startsWith(`${href}/`)

  return <>
    <header className={`np-nav${scrolled ? ' is-scrolled' : ''}${variant === 'editorial' ? ' is-editorial' : ''}${variant === 'dark-glass' ? ' is-dark-glass' : ''}`}>
      <Link href="/" className="nav-brand" aria-label="North Production, ke beranda">
        <img className="nav-brand-logo" src={logoUrl || DEFAULT_BRAND_LOGO_URL} alt="" />
        <span className="nav-brand-title">NORTH PRODUCTION</span>
      </Link>

      <nav className="nav-links" aria-label="Navigasi utama">
        <Link href="/" className={pathname === '/' ? 'is-active' : undefined} aria-current={pathname === '/' ? 'page' : undefined} onClick={() => setOpenDropdown(null)}>Home</Link>
        {dropdowns.map(dropdown => {
          const isActive = isActivePath(dropdown.href)
          return <div
            className={`nav-dropdown-wrap${openDropdown === dropdown.label ? ' is-open' : ''}`}
            key={dropdown.label}
            onMouseEnter={() => setOpenDropdown(dropdown.label)}
            onMouseLeave={() => setOpenDropdown(current => current === dropdown.label ? null : current)}
            onBlur={event => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                setOpenDropdown(current => current === dropdown.label ? null : current)
              }
            }}
          >
            <button
              type="button"
              className={isActive ? 'is-active' : undefined}
              aria-expanded={openDropdown === dropdown.label}
              onClick={event => {
                if (event.detail === 0) toggleDropdown(dropdown.label)
                else setOpenDropdown(dropdown.label)
              }}
            >
              {dropdown.label}<ChevronDown />
            </button>
            <AnimatePresence>
              {openDropdown === dropdown.label && <motion.div
                className="nav-drop-panel"
                initial={reduceMotion ? false : { opacity: 0, y: 7 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 5 }}
                transition={{ duration: reduceMotion ? 0 : 0.16, ease: 'easeOut' }}
              >
                {dropdown.items.map(item => item.href.startsWith('https://wa.me/')
                  ? <a href={item.href} key={item.href} target="_blank" rel="noreferrer" onClick={() => setOpenDropdown(null)}>{item.label}</a>
                  : <Link href={item.href} key={item.href} className={isActivePath(item.href) ? 'is-active' : undefined} aria-current={isActivePath(item.href) ? 'page' : undefined} onClick={() => setOpenDropdown(null)}>{item.label}</Link>)}
              </motion.div>}
            </AnimatePresence>
          </div>
        })}
      </nav>

      <Link href="/#contact" className="nav-contact" onClick={() => setOpenDropdown(null)}>Kontak</Link>

      <button
        className="nav-hamburger"
        aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
        aria-expanded={mobileOpen}
        aria-controls="site-navigation-menu"
        type="button"
        onClick={() => {
          setMobileOpen(open => !open)
          setOpenDropdown(null)
        }}
      >
        <span className={`nav-menu-icon${mobileOpen ? ' is-open' : ''}`} aria-hidden="true"><i /><i /><i /></span>
        <span className="nav-menu-label">Menu</span>
      </button>
    </header>

    <AnimatePresence>
      {mobileOpen && <motion.nav
        id="site-navigation-menu"
        className="np-navigation-menu"
        initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        aria-label="Navigasi utama"
      >
        <span className="menu-kicker">North Production · Navigasi</span>
        <div className="menu-page-links">
          <Link href="/" onClick={closeMobileMenu}><span className="menu-link-number">01</span><span>Home</span></Link>
          {dropdowns.map((dropdown, index) => {
            const isActive = isActivePath(dropdown.href)
            return <div className={`menu-dropdown${openDropdown === dropdown.label ? ' is-open' : ''}`} key={dropdown.label}>
              <button
                type="button"
                className={isActive ? 'is-active' : undefined}
                aria-expanded={openDropdown === dropdown.label}
                onClick={() => toggleDropdown(dropdown.label)}
              >
                <span className="menu-link-number">0{index + 2}</span>
                <span>{dropdown.label}</span>
                <ChevronDown />
              </button>
              {openDropdown === dropdown.label && <div className="menu-sub-links">
                {dropdown.items.map(item => item.href.startsWith('https://wa.me/')
                  ? <a href={item.href} key={item.href} target="_blank" rel="noreferrer" onClick={() => closeMobileMenu()}>{item.label}</a>
                  : <Link href={item.href} key={item.href} className={isActivePath(item.href) ? 'is-active' : undefined} aria-current={isActivePath(item.href) ? 'page' : undefined} onClick={closeMobileMenu}>{item.label}</Link>)}
              </div>}
            </div>
          })}
          <Link href="/#contact" onClick={closeMobileMenu}><span className="menu-link-number">05</span><span>Kontak</span></Link>
        </div>
        <a className="menu-contact-link" href={whatsappLink('Halo, saya ingin memulai proyek bersama North Production.', whatsappNumber)} target="_blank" rel="noreferrer" onClick={() => closeMobileMenu()}>Mulai Proyek</a>
      </motion.nav>}
    </AnimatePresence>
  </>
}
