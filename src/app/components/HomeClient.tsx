'use client'

import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import SiteHeader from './SiteHeader'
import SiteFooter from './SiteFooter'
import { whatsappLink } from '../contact'
import { STUDIO_ADDRESS, STUDIO_MAPS_EMBED_URL, STUDIO_MAPS_URL } from '../location'
import type { CmsContent } from '../../lib/cms-types'
import { DEFAULT_CTA_BG_URL, DEFAULT_HERO_BG_URL } from '../../lib/supabase/media'

type HomeClientProps = {
  content: CmsContent
}

function ServiceIcon({ slug, className }: { slug: string; className: string }) {
  let shape = <></>

  switch (slug) {
    case 'foto-video-event':
      shape = <><rect x="10" y="14" width="44" height="40" rx="5" /><path d="M20 9v10m24-10v10M10 25h44m-31 12 7 7 14-14" /></>
      break
    case 'portrait-corporate':
      shape = <><circle cx="32" cy="21" r="10" /><path d="M12 55c0-11 9-20 20-20s20 9 20 20" /></>
      break
    case 'brand-lifestyle':
      shape = <><circle cx="46" cy="18" r="8" /><path d="m7 51 14-18 9 11 8-9 19 16H7Zm12-17c0-6 4-10 9-11m-9 11c-6 0-10-4-11-9" /></>
      break
    case 'komersial-iklan':
      shape = <><path d="M9 24h46v30H9zM9 24l6-14h46l-6 14" /><path d="m21 10 8 14m7-14 8 14m7-14 8 14" /><path d="m27 33 12 7-12 7z" fill="currentColor" stroke="none" /></>
      break
    case 'company-profile-visual-digital':
      shape = <><path d="M12 55V14h40v41M7 55h50" /><path d="M21 23h7v7h-7zm15 0h7v7h-7zm-15 14h7v7h-7zm15 14V37h7v14" /></>
      break
    case 'foto-produk':
    default:
      shape = <><rect x="8" y="17" width="48" height="36" rx="5" /><path d="m19 17 4-8h18l4 8" /><circle cx="32" cy="35" r="10" /><circle cx="48" cy="25" r="2" /></>
      break
  }

  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {shape}
    </svg>
  )
}

export default function HomeClient({ content }: HomeClientProps) {
  const rm = useReducedMotion()
  const socialTrackRef = useRef<HTMLDivElement>(null)
  const ctaSectionRef = useRef<HTMLElement>(null)
  const { scrollXProgress: socialScrollProgress } = useScroll({ container: socialTrackRef })
  const { scrollYProgress: ctaScrollProgress } = useScroll({
    target: ctaSectionRef,
    offset: ['start end', 'end start'],
  })
  const ctaCardScale = useTransform(ctaScrollProgress, [0, 0.34, 0.72, 1], [0.94, 1, 1, 0.96])
  const ctaCardY = useTransform(ctaScrollProgress, [0, 0.34, 0.78, 1], [44, 0, 0, -18])
  const ctaPhotoY = useTransform(ctaScrollProgress, [0, 1], [-22, 22])
  const ctaPhotoScale = useTransform(ctaScrollProgress, [0, 0.5, 1], [1.07, 1.03, 1])
  const footerRevealY = useTransform(ctaScrollProgress, [0.45, 0.9], [-28, 0])
  const footerRevealOpacity = useTransform(ctaScrollProgress, [0.42, 0.82], [0.55, 1])
  const [isSocialPaused, setIsSocialPaused] = useState(false)
  const [activeAboutPrinciple, setActiveAboutPrinciple] = useState<number | null>(null)
  const [activeServiceSlug, setActiveServiceSlug] = useState<string | null>(null)
  const lastServicePointerTypeRef = useRef<string>('')

  const services = content.services.map((service, index) => ({
    num: String(index + 1).padStart(2, '0'),
    name: service.name,
    detail: service.summary,
    slug: service.slug,
    image: service.image || DEFAULT_HERO_BG_URL,
    imageAlt: service.imageAlt || service.name,
  }))
  const socialGallery = content.socialGallery
  const aboutPrinciples = content.about.principles
  const marqueeItems = content.hero.marqueeItems
  const waNumber = content.contact.whatsappNumber
  const instagramHandle = content.contact.instagramHandle
  const productionIndex = instagramHandle.toUpperCase().lastIndexOf('PRODUCTION')

  const scrollSocial = useCallback((direction: -1 | 1) => {
    const track = socialTrackRef.current
    if (!track) return
    const isAtEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2
    const card = track.firstElementChild
    const cardWidth = card instanceof HTMLElement ? card.getBoundingClientRect().width : track.clientWidth * 0.8
    const gap = Number.parseFloat(window.getComputedStyle(track).columnGap) || 0
    const target = direction > 0 && isAtEnd ? 0 : track.scrollLeft + direction * (cardWidth + gap)
    track.scrollTo({ left: Math.max(0, target), behavior: rm ? 'auto' : 'smooth' })
  }, [rm])

  useEffect(() => {
    if (rm || isSocialPaused) return
    const timer = window.setInterval(() => scrollSocial(1), 3000)
    return () => window.clearInterval(timer)
  }, [isSocialPaused, rm, scrollSocial])

  useEffect(() => {
    const track = socialTrackRef.current
    if (!track || rm) return

    const videos = Array.from(track.querySelectorAll<HTMLVideoElement>('.np-social-post-image video'))
    if (!videos.length) return

    const playVisibleVideo = (video: HTMLVideoElement) => {
      if (document.hidden) return
      void video.play().catch(() => {})
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const video = entry.target.querySelector<HTMLVideoElement>('video')
        if (!video) return
        const card = entry.target as HTMLElement

        if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
          card.dataset.visible = 'true'
          playVisibleVideo(video)
        } else {
          card.dataset.visible = 'false'
          video.pause()
        }
      })
    }, {
      root: track,
      threshold: [0, 0.6, 1],
    })

    track.querySelectorAll<HTMLElement>('.np-social-post').forEach((card) => observer.observe(card))

    const handleVisibilityChange = () => {
      if (document.hidden) {
        videos.forEach((video) => video.pause())
      } else {
        videos.forEach((video) => {
          const card = video.closest<HTMLElement>('.np-social-post')
          if (card && card.dataset.visible === 'true') playVisibleVideo(video)
        })
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      observer.disconnect()
      videos.forEach((video) => video.pause())
    }
  }, [rm])

  useEffect(() => {
    if (!activeServiceSlug) return
    const handlePointerDownOutside = (event: PointerEvent) => {
      if (event.target instanceof Element && event.target.closest('#layanan .np-svc-card')) return
      setActiveServiceSlug(null)
    }
    document.addEventListener('pointerdown', handlePointerDownOutside)
    return () => document.removeEventListener('pointerdown', handlePointerDownOutside)
  }, [activeServiceSlug])

  const heroFade = {
    initial: { opacity: 0, y: 32 },
    animate: { opacity: 1, y: 0 },
  }

  return (
    <>
      <a className="skip-link" href="#main">Lewati ke konten utama</a>

      <SiteHeader
        services={content.services}
        categories={content.priceCategories}
        samples={content.workSamples}
        whatsappNumber={waNumber}
        logoUrl={content.contact.logoUrl}
      />

      <div className="np-curtain-shell">
        <main id="main" className="np-curtain-main">
        <div className="np-hero-services-flow">
          <div className="np-hero-overlay" aria-hidden="true" />

          <section className="np-hero" id="top" aria-label="North Production hero">
            <img
              className="np-hero-background"
              src={content.hero.backgroundImage || DEFAULT_HERO_BG_URL}
              alt="Kru North Production sedang melakukan pengambilan gambar dengan kamera sinema di studio berdinding kayu cokelat"
              width={1376}
              height={768}
              fetchPriority="high"
            />
            <div className="np-hero-body">
              <motion.p className="np-hero-label" {...heroFade} transition={{ duration: rm ? 0 : 0.5 }}>
                {content.hero.eyebrow}
              </motion.p>

              <motion.h1
                className="np-hero-title"
                initial={{ opacity: 0, y: 48 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: rm ? 0 : 1, delay: rm ? 0 : 0.08, ease: [0.22, 1, 0.36, 1] }}
              >
                <span className="np-hero-title-line">
                  {content.hero.titleLead.trimEnd()}
                  {content.hero.titleLead.trim() && (content.hero.titleAccent.trim() || content.hero.titleTail.trim()) ? ' ' : ''}
                  <em><span className="np-hero-title-accent">{content.hero.titleAccent}</span>{content.hero.titleTail}</em>
                </span>
              </motion.h1>

              <motion.div
                className="np-hero-bottom"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: rm ? 0 : 0.65, delay: rm ? 0 : 0.55 }}
              >
                <p className="np-hero-desc">{content.hero.description}</p>
                <div className="np-hero-actions">
                  <a href="#layanan" className="np-btn-primary">
                    {content.hero.primaryCtaLabel}
                  </a>
                </div>
              </motion.div>
            </div>
          </section>
        </div>

        <div className="np-marquee-band" aria-hidden="true">
          <div className="np-marquee-track">
            {[0, 1].map(copy => (
              <div className="np-marquee-group" key={copy}>
                {marqueeItems.map((item, index) => (
                  <span className={item.length < 3 ? 'sep' : 'copy'} key={`${copy}-${index}`}>{item}</span>
                ))}
              </div>
            ))}
          </div>
        </div>

        <section className="np-services" id="layanan" aria-labelledby="np-services-title">
          <div className="np-services-header">
            <div>
              <p className="np-section-tag">Layanan Kami</p>
              <h2 className="np-section-title" id="np-services-title">
                Kami <em>Kerjakan</em>
              </h2>
            </div>
            <p className="np-services-desc">
              Setiap proyek kami rancang dengan pendekatan kreatif berbasis tujuan komunikasi,
              kebutuhan visual, dan platform publikasi brand Anda.
            </p>
          </div>

          <div className="np-services-grid">
            {services.map(svc => (
              <Link
                className={`np-svc-card${activeServiceSlug === svc.slug ? ' is-active' : ''}`}
                href={`/layanan/${svc.slug}`}
                key={svc.slug}
                onPointerDown={(event) => {
                  lastServicePointerTypeRef.current = event.pointerType
                }}
                onClick={(event) => {
                  const pointerType = lastServicePointerTypeRef.current
                  lastServicePointerTypeRef.current = ''
                  const isTouchTap =
                    pointerType === 'touch' ||
                    (pointerType === '' && window.matchMedia('(hover: none), (pointer: coarse)').matches)
                  if (isTouchTap && activeServiceSlug !== svc.slug) {
                    event.preventDefault()
                    setActiveServiceSlug(svc.slug)
                  }
                }}
              >
                <div className="np-svc-visual">
                  <img
                    className="np-svc-photo"
                    src={svc.image}
                    alt={svc.imageAlt}
                    width={1400}
                    height={900}
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="np-svc-num">{svc.num}</span>
                  <h3 className="np-svc-name">{svc.name}</h3>
                </div>
                <div className="np-svc-meta">
                  <div className="np-svc-detail">
                    <ServiceIcon slug={svc.slug} className="np-svc-detail-icon" />
                    <p>{svc.detail}</p>
                  </div>
                  <span className="np-svc-action">Lihat detail layanan</span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="np-identity" id="about" aria-labelledby="np-identity-title">
          <div className="np-identity-heading">
            <div className="np-identity-heading-copy">
              <p className="np-identity-eyebrow">{content.about.eyebrow}</p>
              <h2 className="np-identity-title" id="np-identity-title">
                {content.about.titleLineOne}<br />{content.about.titleLineTwo}
              </h2>
            </div>
            <div className="np-identity-intro-group">
              <p className="np-identity-showcase-intro">{content.about.intro}</p>
            </div>
          </div>

          <ol className="np-identity-principles" aria-label="Pendekatan North Production">
            {aboutPrinciples.map((principle, index) => (
              <li
                className={`np-identity-principle-row${activeAboutPrinciple === index ? ' is-active' : ''}`}
                key={`${principle.title}-${index}`}
              >
                <span className="np-identity-item-number" aria-hidden="true">0{index + 1}</span>
                <h3 className="np-identity-item-label">
                  <button
                    type="button"
                    aria-pressed={activeAboutPrinciple === index}
                    onClick={() => setActiveAboutPrinciple(index)}
                  >
                    {principle.title}
                  </button>
                </h3>
                <p className="np-identity-item-text">{principle.description}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="np-social" id="ikuti-kami" aria-label="Instagram North Production">
          <div className="np-social-gallery-heading">
            <div>
              <p className="np-social-label">Follow Us</p>
              <a href={content.contact.instagramUrl} target="_blank" rel="noreferrer" className="np-social-handle">
                {productionIndex >= 0 ? <>{instagramHandle.slice(0, productionIndex)}<em>{instagramHandle.slice(productionIndex)}</em></> : instagramHandle}
              </a>
            </div>
            <div className="np-social-actions">
              <div className="np-social-controls" aria-label="Navigasi foto Instagram">
                <button type="button" onClick={() => scrollSocial(-1)} aria-label="Foto sebelumnya">
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M19 12H5m0 0 7-7m-7 7 7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>
                <button type="button" onClick={() => scrollSocial(1)} aria-label="Foto berikutnya">
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h14m0 0-7-7m7 7-7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>
              </div>
            </div>
          </div>
          <div
            className="np-social-grid"
            ref={socialTrackRef}
            onPointerEnter={() => setIsSocialPaused(true)}
            onPointerLeave={() => setIsSocialPaused(false)}
            onFocusCapture={() => setIsSocialPaused(true)}
            onBlurCapture={() => setIsSocialPaused(false)}
          >
            {socialGallery.map((post, index) => (
              <motion.article
                className="np-social-photo np-social-post"
                key={`${post.shortcode}-${index}`}
                initial={{ opacity: 0, scale: 1.035 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ root: socialTrackRef, once: true, amount: 0.25 }}
                transition={{ duration: rm ? 0 : 0.45, delay: rm ? 0 : index * 0.035, ease: 'easeOut' }}
              >
                <div className="np-social-post-image">
                  {post.video ? (
                    <video
                      src={post.video}
                      poster={post.image}
                      autoPlay
                      loop
                      muted
                      playsInline
                      preload="metadata"
                      aria-label={`Putar video: ${post.caption}`}
                    />
                  ) : (
                    <a href={`https://www.instagram.com/p/${post.shortcode}/`} target="_blank" rel="noreferrer" aria-label={`Buka postingan Instagram: ${post.caption}`}>
                      <img src={post.image} alt={post.alt} width={920} height={520} loading="lazy" />
                    </a>
                  )}
                </div>
                <div className="np-social-post-details">
                  <div className="np-social-post-actions" aria-hidden="true">
                    <span>
                      <svg className="is-liked" viewBox="0 0 24 24" fill="none"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21l7.78-7.55 1.06-1.06a5.5 5.5 0 0 0 0-7.78Z" /></svg>
                      <svg viewBox="0 0 24 24" fill="none"><path d="M21 11.5a8.5 8.5 0 0 1-12.24 7.6L3 21l1.9-5.76A8.5 8.5 0 1 1 21 11.5Z" /></svg>
                      <svg viewBox="0 0 24 24" fill="none"><path d="M22 2 11 13" /><path d="m22 2-7 20-4-9-9-4 20-7Z" /></svg>
                    </span>
                    <svg className="np-social-post-save" viewBox="0 0 24 24" fill="none"><path d="M7.75 3h8.5A1.75 1.75 0 0 1 18 4.75V21l-6-4-6 4V4.75A1.75 1.75 0 0 1 7.75 3Z" /></svg>
                  </div>
                  <p className="np-social-post-caption"><strong>north_production</strong> {post.caption}</p>
                  <a className="np-social-post-comments" href={`https://www.instagram.com/p/${post.shortcode}/`} target="_blank" rel="noreferrer">Lihat postingan di Instagram</a>
                </div>
              </motion.article>
            ))}
          </div>
          <div className="np-social-progress" aria-hidden="true">
            <motion.div className="np-social-progress-fill" style={{ scaleX: socialScrollProgress }} />
          </div>
          <div className="np-social-rule" aria-hidden="true" />
        </section>

        <section className="np-cta-band" id="contact" ref={ctaSectionRef}>
          <motion.div
            className="np-cta-card"
            style={rm ? undefined : { scale: ctaCardScale, y: ctaCardY }}
          >
            <motion.div
              className="np-cta-media"
              style={rm ? undefined : { y: ctaPhotoY, scale: ctaPhotoScale }}
              aria-hidden="true"
            >
              <img
                className="np-cta-bg-photo"
                src={content.ctaBand.backgroundImage || DEFAULT_CTA_BG_URL}
                alt=""
                width={1400}
                height={788}
                loading="lazy"
              />
            </motion.div>
            <div className="np-cta-scrim" aria-hidden="true" />

            <div className="np-cta-topbar">
              <p className="np-cta-eyebrow">{content.ctaBand.eyebrow}</p>
              <span className="np-cta-brand-mark" aria-hidden="true">NORTH PRODUCTION</span>
              <span className="np-cta-region">{content.contact.locationLabel || 'Sleman · Yogyakarta'}</span>
            </div>

            <div className="np-cta-middle">
              <div className="np-cta-content">
                <h2 className="np-cta-band-text">
                  {content.ctaBand.headingPrefix.trimEnd()}
                  {content.ctaBand.headingPrefix.trim() && content.ctaBand.headingEmphasis.trim() ? ' ' : ''}
                  <em>{content.ctaBand.headingEmphasis}</em>
                </h2>
                <p className="np-cta-description">{content.ctaBand.description}</p>
              </div>

              <div className="np-cta-map-col">
                <div className="np-cta-map-card">
                  <iframe
                    className="np-cta-map-iframe"
                    src={STUDIO_MAPS_EMBED_URL}
                    title="Peta lokasi studio North Production di Sleman, Yogyakarta"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              </div>
            </div>

            <div className="np-cta-dock" role="region" aria-label="Informasi studio dan ajakan kolaborasi">
              <a
                className="np-cta-dock-cell is-link"
                href={STUDIO_MAPS_URL}
                target="_blank"
                rel="noreferrer"
              >
                <span className="np-cta-dock-kicker">Lokasi Studio</span>
                <span className="np-cta-dock-value">{STUDIO_ADDRESS}</span>
              </a>
              <div className="np-cta-dock-cell">
                <span className="np-cta-dock-kicker">Layanan Utama</span>
                <span className="np-cta-dock-value">Foto, Video &amp; Komersial</span>
              </div>
              <div className="np-cta-dock-cell">
                <span className="np-cta-dock-kicker">Cakupan Kerja</span>
                <span className="np-cta-dock-value">Yogyakarta &amp; Indonesia</span>
              </div>
              <a
                href={whatsappLink('Halo, saya ingin berdiskusi tentang proyek bersama North Production.', waNumber)}
                className="np-cta-button"
                target="_blank"
                rel="noreferrer"
              >
                <span className="np-cta-button-label">{content.ctaBand.buttonLabel}</span>
              </a>
            </div>
          </motion.div>
        </section>
        </main>

        <div className="np-footer-curtain">
          <motion.div
            className="np-footer-reveal"
            style={rm ? undefined : { y: footerRevealY, opacity: footerRevealOpacity }}
          >
            <SiteFooter services={content.services} contact={content.contact} />
          </motion.div>
        </div>
      </div>
    </>
  )
}
