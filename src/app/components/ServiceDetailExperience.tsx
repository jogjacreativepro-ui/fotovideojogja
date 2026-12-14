'use client'

import { useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import Link from './SiteLink'
import ServicePageBackdrop from './ServicePageBackdrop'
import type { ProductionService } from '../layanan/services'
import { workSamples as defaultWorkSamples, type WorkSample } from '../contoh-foto-video/samples'
import type { SocialPostItem } from '../../lib/cms-types'
import { whatsappLink } from '../contact'
import { DEFAULT_HERO_BG_URL } from '../../lib/supabase/media'
import styles from './ServiceDetailExperience.module.css'

type ServiceDetailExperienceProps = {
  service: ProductionService
  serviceIndex: number
  workSamples?: WorkSample[]
  socialGallery?: SocialPostItem[]
  whatsappNumber?: string
}

type ServiceDetailBlock = {
  title: string
  description: string
  tags: string[]
}

type ServiceFrame = {
  src: string
  alt: string
  caption: string
}

const FALLBACK_STAGE_IMAGE = DEFAULT_HERO_BG_URL
const MOTION_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

const SAMPLE_SLUG_BY_SERVICE: Record<string, string> = {
  'foto-produk': 'visual-produk',
  'foto-video-event': 'dokumentasi-event',
  'portrait-corporate': 'portrait-editorial',
  'brand-lifestyle': 'brand-lifestyle',
  'komersial-iklan': 'produksi-komersial',
  'company-profile-visual-digital': 'produksi-video',
}

const PRICE_PATHS_BY_SERVICE: Record<string, string> = {
  'foto-produk': '/harga/foto-produk',
  'foto-video-event': '/harga/dokumentasi-event',
  'portrait-corporate': '/harga/portrait-corporate',
  'brand-lifestyle': '/harga/brand-lifestyle',
  'komersial-iklan': '/harga/komersial-iklan',
  'company-profile-visual-digital': '/harga/company-profile',
}

const BRAND_LIFESTYLE_EXPLANATION: { context: string; details: ServiceDetailBlock[] } = {
  context:
    'Konten brand dan lifestyle menghadirkan produk di tengah aktivitas serta suasana nyata agar terasa dekat dengan keseharian audiens. Gaya visual, pemilihan talent, dan format materi disesuaikan dengan karakter brand serta kanal digital Anda.',
  details: [
    {
      title: 'Cerita visual dan suasana lifestyle',
      description:
        'Moodboard, lokasi, dan arahan interaksi talent disusun agar produk terlihat alami sekaligus memperkuat citra brand.',
      tags: ['Moodboard & tone', 'Lifestyle storytelling', 'Talent direction'],
    },
    {
      title: 'Format konten lintas kanal digital',
      description:
        'Materi foto dan video pendek diadaptasi agar siap tayang untuk media sosial, halaman campaign, dan kebutuhan iklan digital.',
      tags: ['Campaign stills', 'Short-form video', 'Multi-ratio format'],
    },
    {
      title: 'Set, properti, dan koordinasi produksi',
      description:
        'Pemilihan lokasi, wardrobe, dan properti pendukung disiapkan sejak pra-produksi agar hasil di tiap sesi konsisten.',
      tags: ['Location & set', 'Wardrobe styling', 'Props curation'],
    },
  ],
}

function formatIndex(index: number) {
  return String(index + 1).padStart(2, '0')
}

function splitTitleAccent(title: string) {
  const breakIndex = title.lastIndexOf(' ')
  if (breakIndex < 0) return { lead: '', accent: title }
  return {
    lead: title.slice(0, breakIndex),
    accent: title.slice(breakIndex + 1),
  }
}

function resolveServiceFrames(
  service: ProductionService,
  workSamples: WorkSample[],
  socialGallery: SocialPostItem[],
): ServiceFrame[] {
  const frames: ServiceFrame[] = []
  const seenSrc = new Set<string>()

  const pushFrame = (frame: ServiceFrame) => {
    if (!frame.src || seenSrc.has(frame.src)) return
    seenSrc.add(frame.src)
    frames.push(frame)
  }

  pushFrame({
    src: service.image || FALLBACK_STAGE_IMAGE,
    alt: service.imageAlt || service.name,
    caption: service.name,
  })

  if (service.slug === 'brand-lifestyle') {
    socialGallery.slice(0, 3).forEach(post => {
      pushFrame({
        src: post.image,
        alt: post.alt,
        caption: post.caption,
      })
    })
  }

  const matchedSlug = SAMPLE_SLUG_BY_SERVICE[service.slug]
  const matchedSample = workSamples.find(sample => sample.slug === matchedSlug)
  if (matchedSample) {
    matchedSample.gallery.forEach(item => {
      pushFrame({
        src: item.src,
        alt: item.alt,
        caption: item.caption,
      })
    })
  }

  return frames.slice(0, 4)
}

function resolveExplanationContent(
  service: ProductionService,
  matchedSample: WorkSample | undefined,
): { context: string | null; details: ServiceDetailBlock[] } {
  if (matchedSample && matchedSample.details.length > 0) {
    const context =
      matchedSample.context && matchedSample.context.trim() !== service.description.trim()
        ? matchedSample.context
        : null
    return {
      context,
      details: matchedSample.details,
    }
  }

  if (service.slug === 'brand-lifestyle') {
    return {
      context: BRAND_LIFESTYLE_EXPLANATION.context,
      details: BRAND_LIFESTYLE_EXPLANATION.details,
    }
  }

  return {
    context: null,
    details: service.scope.map(item => ({
      title: item,
      description: `Cakupan ${item.toLowerCase()} dirancang bersama tim produksi agar selaras dengan tujuan visual dan kanal publikasi ${service.name.toLowerCase()}.`,
      tags: [service.eyebrow, 'Brief & perencanaan', 'Siap publikasi'],
    })),
  }
}

export default function ServiceDetailExperience({
  service,
  serviceIndex,
  workSamples = defaultWorkSamples,
  socialGallery = [],
  whatsappNumber,
}: ServiceDetailExperienceProps) {
  const [heroSrc, setHeroSrc] = useState(service.image || FALLBACK_STAGE_IMAGE)
  const [heroFailed, setHeroFailed] = useState(false)
  const [failedFrameUrls, setFailedFrameUrls] = useState<string[]>([])
  const [briefSpot, setBriefSpot] = useState<{ x: number; y: number }>({ x: 82, y: 18 })

  const reduceMotion = useReducedMotion()
  const heroSectionRef = useRef<HTMLElement>(null)

  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroSectionRef,
    offset: ['start start', 'end start'],
  })
  const heroImageY = useTransform(heroScrollProgress, [0, 1], [0, 28])

  const matchedSampleSlug = SAMPLE_SLUG_BY_SERVICE[service.slug]
  const matchedSample = workSamples.find(sample => sample.slug === matchedSampleSlug)
  const serviceFrames = resolveServiceFrames(service, workSamples, socialGallery)
  const { context: explanationContext, details: explanationDetails } = resolveExplanationContent(
    service,
    matchedSample,
  )
  const pricePath = PRICE_PATHS_BY_SERVICE[service.slug]
  const { lead: titleLead, accent: titleAccent } = splitTitleAccent(service.name)

  const consultationMessage = `Halo North Production, saya ingin berdiskusi dan menanyakan detail layanan ${service.name.toLowerCase()}.`
  const consultationUrl = new URL(whatsappLink(undefined, whatsappNumber))
  consultationUrl.searchParams.set('text', consultationMessage)

  const briefPanelStyle = {
    '--brief-spot-x': `${briefSpot.x}%`,
    '--brief-spot-y': `${briefSpot.y}%`,
  } as CSSProperties

  const markFrameFailed = (url: string) => {
    if (url === FALLBACK_STAGE_IMAGE) return
    setFailedFrameUrls(current => (current.includes(url) ? current : [...current, url]))
  }

  const handleBriefPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || reduceMotion) return
    const bounds = event.currentTarget.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return
    const x = Math.min(100, Math.max(0, Number((((event.clientX - bounds.left) / bounds.width) * 100).toFixed(1))))
    const y = Math.min(100, Math.max(0, Number((((event.clientY - bounds.top) / bounds.height) * 100).toFixed(1))))
    setBriefSpot({ x, y })
  }

  return (
    <>
      <section
        ref={heroSectionRef}
        className={styles.heroSection}
        id="hero-layanan"
        aria-labelledby="service-hero-title"
      >
        <div className={styles.backdropLayer} aria-hidden="true">
          <ServicePageBackdrop className={styles.backdropCanvas} />
          <div className={styles.backdropScrim} />
        </div>

        <div className={styles.heroContainer} data-scroll-reveal="off">
          <div className={styles.heroTopUtility}>
            <nav className={styles.breadcrumb} aria-label="Breadcrumb">
              <Link href="/">Home</Link>
              <span aria-hidden="true">/</span>
              <Link href="/#layanan">Layanan</Link>
              <span aria-hidden="true">/</span>
              <span className={styles.breadcrumbCurrent} aria-current="page">
                {service.name}
              </span>
            </nav>
          </div>

          <div className={styles.heroGrid}>
            <motion.div
              className={styles.heroEditorial}
              initial={reduceMotion ? false : { opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.6, ease: MOTION_EASE }}
            >
              <p className={styles.eyebrow}>
                Layanan {formatIndex(serviceIndex)} · {service.eyebrow}
              </p>

              <h1
                id="service-hero-title"
                className={`${styles.heroTitle}${service.name.length > 18 ? ` ${styles.heroTitleLong}` : ''}`}
              >
                {titleLead ? (
                  <>
                    {titleLead} <span className={styles.heroTitleAccent}>{titleAccent}</span>
                  </>
                ) : (
                  service.name
                )}
              </h1>

              <p className={styles.heroSummary}>{service.summary}</p>

              <div className={styles.heroActions}>
                <a href={`#tentang-${service.slug}`} className={styles.btnPrimary}>
                  Pelajari detail layanan
                </a>
                <a href={`#brief-${service.slug}`} className={styles.btnSecondary}>
                  Konsultasi layanan
                </a>
              </div>

              <p className={styles.heroAvailability}>Tersedia untuk di seluruh wilayah Indonesia</p>
            </motion.div>

            <motion.figure
              className={styles.heroShowcase}
              initial={reduceMotion ? false : { opacity: 0, y: 26, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: reduceMotion ? 0 : 0.68, delay: reduceMotion ? 0 : 0.08, ease: MOTION_EASE }}
            >
              <div className={styles.heroShowcaseFrame}>
                {!heroFailed ? (
                  <motion.div
                    className={styles.heroShowcaseMediaWrap}
                    style={reduceMotion ? undefined : { y: heroImageY }}
                  >
                    <img
                      className={styles.heroShowcaseImage}
                      src={heroSrc}
                      alt={service.imageAlt || service.name}
                      width={1400}
                      height={1050}
                      fetchPriority="high"
                      onError={() => {
                        if (heroSrc !== FALLBACK_STAGE_IMAGE) {
                          setHeroSrc(FALLBACK_STAGE_IMAGE)
                        } else {
                          setHeroFailed(true)
                        }
                      }}
                    />
                  </motion.div>
                ) : (
                  <div className={styles.mediaFallbackBox} role="status">
                    <span>{service.name}</span>
                  </div>
                )}
                <div className={styles.heroShowcaseScrim} aria-hidden="true" />
                <figcaption className={styles.heroShowcaseCaption}>
                  <span className={styles.heroShowcaseKicker}>{service.eyebrow}</span>
                  <strong>{service.detailTitle}</strong>
                </figcaption>
              </div>
            </motion.figure>
          </div>
        </div>
      </section>

      <section
        className={styles.approachSection}
        id={`tentang-${service.slug}`}
        aria-labelledby="about-service-title"
      >
        <div className={styles.approachContainer} id="pendekatan-visual" data-scroll-reveal="off">
          <div className={styles.approachGrid}>
            <motion.div
              className={styles.approachIntro}
              initial={reduceMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: reduceMotion ? 0 : 0.55, ease: MOTION_EASE }}
            >
              <p className={styles.lightEyebrow}>Pendekatan visual</p>
              <h2 className={styles.approachTitle} id="about-service-title">
                {service.detailTitle}
              </h2>

              <p className={styles.approachDesc}>{service.description}</p>
              {explanationContext && <p className={styles.approachContext}>{explanationContext}</p>}

              {service.scope.length > 0 && (
                <div className={styles.scopeSummaryBlock}>
                  <span className={styles.scopeSummaryTag}>Ruang lingkup utama</span>
                  <ul className={styles.scopeSummaryList} aria-label={`Ruang lingkup ${service.name}`}>
                    {service.scope.map((item, idx) => (
                      <li key={`${item}-${idx}`} className={styles.scopeSummaryItem}>
                        <span className={styles.scopeSummaryNum}>{formatIndex(idx)}</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </motion.div>

            <div className={styles.approachDetails}>
              <p className={styles.lightEyebrow}>Elemen yang dapat disesuaikan</p>

              {explanationDetails.length === 0 ? (
                <div className={styles.emptyLightBox}>
                  <h3>Penjelasan detail layanan belum ditambahkan</h3>
                  <p>
                    Anda dapat mendiskusikan kebutuhan produksi {service.name.toLowerCase()} secara langsung bersama
                    tim North Production.
                  </p>
                </div>
              ) : (
                <div className={styles.detailTimelineList}>
                  {explanationDetails.map((detail, index) => (
                    <motion.article
                      key={`${detail.title}-${index}`}
                      className={styles.detailCard}
                      initial={reduceMotion ? false : { opacity: 0, y: 22 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.14 }}
                      transition={{
                        duration: reduceMotion ? 0 : 0.48,
                        delay: reduceMotion ? 0 : index * 0.08,
                        ease: MOTION_EASE,
                      }}
                    >
                      <span className={styles.detailIndex}>{formatIndex(index)}</span>
                      <div className={styles.detailBody}>
                        <h3>{detail.title}</h3>
                        <p>{detail.description}</p>
                        {detail.tags.length > 0 && (
                          <ul className={styles.detailTagList}>
                            {detail.tags.map(tag => (
                              <li key={tag}>{tag}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </motion.article>
                  ))}
                </div>
              )}
            </div>
          </div>

          {serviceFrames.length > 0 && (
            <div className={styles.visualShowcase}>
              <div className={styles.visualShowcaseHeader}>
                <div>
                  <p className={styles.lightEyebrow}>Referensi visual · {service.name}</p>
                  <h3 className={styles.visualShowcaseTitle}>Gambaran pendekatan dan hasil produksi.</h3>
                </div>
                {matchedSample && (
                  <Link href={`/contoh-foto-video/${matchedSample.slug}`} className={styles.editorialLink}>
                    Lihat galeri {matchedSample.label.toLowerCase()}
                  </Link>
                )}
              </div>

              <div className={styles.visualGrid}>
                {serviceFrames.map((frame, idx) => {
                  const frameSrc = failedFrameUrls.includes(frame.src) ? FALLBACK_STAGE_IMAGE : frame.src
                  return (
                    <motion.figure
                      key={`${frame.src}-${idx}`}
                      className={styles.visualCard}
                      initial={reduceMotion ? false : { opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.14 }}
                      transition={{
                        duration: reduceMotion ? 0 : 0.48,
                        delay: reduceMotion ? 0 : idx * 0.07,
                        ease: MOTION_EASE,
                      }}
                    >
                      <div className={styles.visualCardFrame}>
                        <img
                          src={frameSrc}
                          alt={frame.alt}
                          width={800}
                          height={600}
                          loading="lazy"
                          onError={() => markFrameFailed(frame.src)}
                        />
                        <div className={styles.visualCardScrim} aria-hidden="true" />
                        <figcaption className={styles.visualCardCaption}>
                          <span>{formatIndex(idx)}</span>
                          <strong>{frame.caption}</strong>
                        </figcaption>
                      </div>
                    </motion.figure>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      <section
        className={styles.briefSection}
        id={`brief-${service.slug}`}
        aria-labelledby="service-brief-title"
      >
        <div className={styles.briefContainer} data-scroll-reveal="off">
          <motion.div
            className={styles.briefIntro}
            initial={reduceMotion ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.18 }}
            transition={{ duration: reduceMotion ? 0 : 0.55, ease: MOTION_EASE }}
          >
            <p className={styles.briefEyebrow}>North Production · Yogyakarta</p>
            <h2 className={styles.briefTitle} id="service-brief-title">
              {service.ctaTitle}
            </h2>
            <p className={styles.briefDesc}>
              Bagikan kebutuhan, rencana jadwal, dan tujuan publikasi Anda kepada tim kami. Kami akan membantu
              menjelaskan opsi pengerjaan yang paling sesuai.
            </p>
          </motion.div>

          <motion.div
            className={styles.briefPanel}
            style={briefPanelStyle}
            onPointerMove={handleBriefPointerMove}
            initial={reduceMotion ? false : { opacity: 0, y: 28, scale: 0.985 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: reduceMotion ? 0 : 0.6, delay: reduceMotion ? 0 : 0.08, ease: MOTION_EASE }}
          >
            <div className={styles.briefPanelSpotlight} aria-hidden="true" />

            <div className={styles.briefPanelContent}>
              <div className={styles.briefPanelHeader}>
                <div>
                  <span className={styles.briefPanelKicker}>Konsultasi Layanan</span>
                  <h3>Siap mendiskusikan kebutuhan Anda</h3>
                </div>
                <span className={styles.briefBadge}>{service.eyebrow}</span>
              </div>

              {service.scope.length > 0 && (
                <ul className={styles.briefScopeSummary} aria-label={`Fokus ${service.name}`}>
                  {service.scope.map(item => (
                    <li key={item}>
                      <span aria-hidden="true">✓</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}

              <a
                className={styles.briefSubmitBtn}
                href={consultationUrl.toString()}
                target="_blank"
                rel="noreferrer"
              >
                Konsultasi via WhatsApp
              </a>

              {(pricePath || matchedSample) && (
                <div className={styles.briefSecondaryLinks}>
                  {pricePath && (
                    <Link href={pricePath} className={styles.briefSecondaryLink}>
                      Lihat estimasi biaya &amp; paket
                    </Link>
                  )}
                  {matchedSample && (
                    <Link href={`/contoh-foto-video/${matchedSample.slug}`} className={styles.briefSecondaryLink}>
                      Lihat contoh foto &amp; video
                    </Link>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </section>
    </>
  )
}
