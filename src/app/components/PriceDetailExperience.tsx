'use client'

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion, useScroll } from 'motion/react'
import Link from './SiteLink'
import ServicePageBackdrop from './ServicePageBackdrop'
import type { PriceCategory } from '../harga/packages'
import { whatsappLink } from '../contact'
import styles from './PriceDetailExperience.module.css'

type PriceDetailExperienceProps = {
  category: PriceCategory
  categoryIndex: number
  whatsappNumber?: string
}

const MOTION_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

const OPTIONS_BY_TAG: Record<string, string[]> = {
  'Waktu produksi': ['Rangkaian ringkas', 'Beberapa sesi', 'Jadwal panjang'],
  Personel: ['Fotografer atau videografer', 'Foto dan video', 'Multi-kamera'],
  Lokasi: ['Satu lokasi', 'Beberapa area', 'Perlu perjalanan'],
  'Hasil akhir': ['Dokumentasi foto', 'Highlight video', 'Foto dan video highlight'],
  'Volume produk': ['Satu lini produk', 'Beberapa SKU', 'Katalog lengkap'],
  'Jumlah subjek': ['Individu', 'Tim kecil (2–10 orang)', 'Perusahaan (10+ orang)'],
  Konsep: ['Satu setup', 'Setup studio bergaya', 'Lifestyle dan kampanye'],
  'Tim & properti': ['Produk saja', 'Styling sederhana', 'Talent dan properti'],
  'Pra-produksi': ['Riset dasar', 'Naskah dan wawancara', 'Konsep visual lengkap'],
  'Skala produksi': ['Tim ringkas digital', 'Kru & lighting lengkap', 'Full cinema production'],
  Produksi: ['Satu lokasi', 'Beberapa lokasi', 'Produksi multi-hari'],
  Deliverables: ['Video utama', 'Video utama dan versi pendek', 'Versi lengkap lintas kanal'],
  Tambahan: ['Foto pendukung', 'Versi bahasa', 'Paket aset lengkap'],
}

const DEFAULT_OPTIONS = ['Cakupan dasar', 'Cakupan lengkap', 'Produksi khusus']
const TIER_SCOPE_LABELS = ['Cakupan inti', 'Cakupan lengkap', 'Produksi khusus']

const SERVICE_PATH_BY_PRICE: Record<string, string> = {
  'foto-produk': '/layanan/foto-produk',
  'dokumentasi-event': '/layanan/foto-video-event',
  'portrait-corporate': '/layanan/portrait-corporate',
  'brand-lifestyle': '/layanan/brand-lifestyle',
  'komersial-iklan': '/layanan/komersial-iklan',
  'company-profile': '/layanan/company-profile-visual-digital',
}

function formatIndex(index: number) {
  return String(index + 1).padStart(2, '0')
}

function splitHeadingAccent(title: string) {
  const trimmed = title.trim()
  const spaceIndex = trimmed.lastIndexOf(' ')
  if (spaceIndex <= 0) {
    return { lead: '', accent: trimmed }
  }
  return {
    lead: trimmed.slice(0, spaceIndex),
    accent: trimmed.slice(spaceIndex + 1),
  }
}

export default function PriceDetailExperience({
  category,
  categoryIndex,
  whatsappNumber,
}: PriceDetailExperienceProps) {
  const packagesCount = category.packages.length
  const defaultPackageIndex = packagesCount > 1 ? 1 : 0

  const [activePackage, setActivePackage] = useState<number>(defaultPackageIndex)
  const [projectNote, setProjectNote] = useState('')
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle')
  const [heroSpot, setHeroSpot] = useState<{ x: number; y: number }>({ x: 80, y: 20 })
  const [briefSpot, setBriefSpot] = useState<{ x: number; y: number }>({ x: 82, y: 18 })

  const reduceMotion = useReducedMotion()
  const factorsTimelineRef = useRef<HTMLDivElement>(null)
  const copyTimerRef = useRef<number | null>(null)

  const { scrollYProgress: factorsScrollProgress } = useScroll({
    target: factorsTimelineRef,
    offset: ['start 78%', 'end 62%'],
  })

  useEffect(() => {
    setActivePackage(category.packages.length > 1 ? 1 : 0)
    setProjectNote('')
    setCopyStatus('idle')
  }, [category.slug, category.packages.length])

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  const factorsCount = category.factors.length
  const activePackageIndex = packagesCount > 0 ? Math.min(activePackage, packagesCount - 1) : 0
  const activePackageItem = packagesCount > 0 ? category.packages[activePackageIndex] : null
  const relatedServicePath = SERVICE_PATH_BY_PRICE[category.slug]

  const cleanNote = projectNote.trim().replace(/\.+$/, '')
  const messageLines = [`Halo North Production, saya ingin meminta penawaran untuk ${category.name}.`]
  if (activePackageItem) {
    const priceLabel = activePackageItem.price?.trim() ? ` (${activePackageItem.price.trim()})` : ''
    messageLines.push(`Paket acuan: ${activePackageItem.name} — ${activePackageItem.tier}${priceLabel}`)
  }
  if (cleanNote) {
    messageLines.push(`Catatan: ${cleanNote}`)
  }

  const quoteMessage = messageLines.join('\n')
  const quoteUrl = new URL(whatsappLink(undefined, whatsappNumber))
  quoteUrl.searchParams.set('text', quoteMessage)

  const { lead: titleLead, accent: titleAccent } = splitHeadingAccent(category.name)

  const handleSpotMove =
    (setter: (spot: { x: number; y: number }) => void) => (event: PointerEvent<HTMLDivElement>) => {
      if (event.pointerType !== 'mouse' || reduceMotion) return
      const bounds = event.currentTarget.getBoundingClientRect()
      if (!bounds.width || !bounds.height) return
      const x = Math.min(96, Math.max(4, Math.round(((event.clientX - bounds.left) / bounds.width) * 100)))
      const y = Math.min(96, Math.max(4, Math.round(((event.clientY - bounds.top) / bounds.height) * 100)))
      setter({ x, y })
    }

  const handleCopyQuote = async () => {
    const scheduleReset = () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
      copyTimerRef.current = window.setTimeout(() => setCopyStatus('idle'), 2400)
    }

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(quoteMessage)
        setCopyStatus('copied')
        scheduleReset()
        return
      }
    } catch {
      // Fallback below if Clipboard API is blocked.
    }

    try {
      const textarea = document.createElement('textarea')
      textarea.value = quoteMessage
      textarea.setAttribute('readonly', '')
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      const copied = document.execCommand('copy')
      document.body.removeChild(textarea)
      setCopyStatus(copied ? 'copied' : 'error')
      scheduleReset()
    } catch {
      setCopyStatus('error')
      scheduleReset()
    }
  }

  const heroPanelStyle = {
    '--spot-x': `${heroSpot.x}%`,
    '--spot-y': `${heroSpot.y}%`,
  } as CSSProperties

  const briefPanelStyle = {
    '--spot-x': `${briefSpot.x}%`,
    '--spot-y': `${briefSpot.y}%`,
  } as CSSProperties

  return (
    <>
      <section className={styles.heroSection} id="hero-harga" aria-labelledby="price-hero-title">
        <div className={styles.backdropLayer} aria-hidden="true">
          <ServicePageBackdrop className={styles.backdropCanvas} />
          <div className={styles.backdropScrim} />
        </div>

        <div className={styles.heroContainer} data-scroll-reveal="off">
          <div className={styles.heroTopBar}>
            <nav className={styles.breadcrumb} aria-label="Breadcrumb">
              <Link href="/">Home</Link>
              <span aria-hidden="true">/</span>
              <span>Daftar Harga</span>
              <span aria-hidden="true">/</span>
              <span className={styles.breadcrumbCurrent} aria-current="page">
                {category.name}
              </span>
            </nav>
          </div>

          <div className={styles.heroGrid}>
            <motion.div
              className={styles.heroEditorial}
              initial={reduceMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.55, ease: MOTION_EASE }}
            >
              <p className={styles.eyebrow}>
                Daftar Harga · {formatIndex(categoryIndex)} · {category.eyebrow}
              </p>

              <h1 id="price-hero-title" className={styles.heroTitle}>
                {titleLead ? (
                  <>
                    {titleLead} <span className={styles.heroTitleAccent}>{titleAccent}</span>
                  </>
                ) : (
                  category.name
                )}
              </h1>

              <p className={styles.heroSummary}>{category.summary}</p>

              <div className={styles.heroActions}>
                <a href="#paket-estimasi" className={styles.btnPrimary}>
                  Lihat daftar harga
                </a>
                <a href="#faktor-estimasi" className={styles.btnSecondary}>
                  Penjelasan struktur biaya
                </a>
              </div>

              <p className={styles.heroAvailability}>Tersedia untuk di seluruh wilayah Indonesia</p>
            </motion.div>

            <motion.div
              className={styles.heroRatePanel}
              style={heroPanelStyle}
              onPointerMove={handleSpotMove(setHeroSpot)}
              initial={reduceMotion ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.6, delay: reduceMotion ? 0 : 0.08, ease: MOTION_EASE }}
            >
              <div className={styles.panelSpotlight} aria-hidden="true" />
              <div className={styles.heroRateContent}>
                <div className={styles.heroRateHeader}>
                  <div>
                    <span className={styles.panelKicker}>Tarif Acuan Tersedia</span>
                    <h2>Ringkasan harga paket</h2>
                  </div>
                  <span className={styles.tierCountBadge}>{packagesCount} Tier</span>
                </div>

                {packagesCount > 0 ? (
                  <div className={styles.heroTierList} role="group" aria-label={`Pilih paket acuan ${category.name}`}>
                    {category.packages.map((pkg, idx) => {
                      const isActive = idx === activePackageIndex
                      return (
                        <button
                          key={`${pkg.tier}-${idx}`}
                          type="button"
                          aria-pressed={isActive}
                          className={`${styles.heroTierBtn}${isActive ? ` ${styles.heroTierBtnActive}` : ''}`}
                          onClick={() => setActivePackage(idx)}
                        >
                          <div className={styles.heroTierTop}>
                            <span className={styles.heroTierCode}>{pkg.tier}</span>
                            {pkg.badge && <span className={styles.heroTierBadge}>{pkg.badge}</span>}
                          </div>
                          <div className={styles.heroTierMainRow}>
                            <strong>{pkg.name}</strong>
                            <span className={styles.heroTierPrice}>{pkg.price || 'Sesuai brief'}</span>
                          </div>
                          <p>{pkg.description}</p>
                        </button>
                      )
                    })}
                  </div>
                ) : (
                  <p className={styles.emptyDarkBox}>
                    Daftar paket untuk kategori ini belum ditambahkan di CMS.
                  </p>
                )}

                <div className={styles.heroRateFooter}>
                  <span>Penawaran mengikuti {factorsCount} faktor kebutuhan</span>
                  <a href="#diskusi">Konsultasi penawaran</a>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <section className={styles.packagesSection} id="paket-estimasi" aria-labelledby="price-packages-title">
        <div className={styles.packagesContainer} data-scroll-reveal="off">
          <motion.div
            className={styles.packagesHeader}
            initial={reduceMotion ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: reduceMotion ? 0 : 0.5, ease: MOTION_EASE }}
          >
            <div>
              <p className={styles.lightEyebrow}>Daftar paket &amp; harga</p>
              <h2 className={styles.packagesTitle} id="price-packages-title">
                Pilihan harga untuk {category.name.replace(/^Harga\s+/i, '')}.
              </h2>
            </div>

            <div className={styles.packagesHeaderSide}>
              <p className={styles.packagesDesc}>{category.description}</p>
              {activePackageItem && (
                <div className={styles.activePackagePill} aria-live="polite">
                  <span>Paket acuan dipilih:</span>
                  <strong>
                    {activePackageItem.name} ({activePackageItem.tier})
                  </strong>
                  {activePackageItem.price && (
                    <span className={styles.activePackagePillPrice}>{activePackageItem.price}</span>
                  )}
                </div>
              )}
            </div>
          </motion.div>

          {packagesCount === 0 ? (
            <div className={styles.emptyLightBox}>
              <h3>Belum ada paket harga yang ditambahkan</h3>
              <p>Silakan lanjutkan ke bagian diskusi untuk membahas kebutuhan produksi secara langsung.</p>
            </div>
          ) : (
            <div className={styles.packageGrid}>
              {category.packages.map((item, index) => {
                const isSelected = index === activePackageIndex
                const tierScope = TIER_SCOPE_LABELS[index] ?? 'Cakupan fleksibel'
                const titleId = `price-pkg-title-${category.slug}-${index}`

                return (
                  <motion.div
                    key={`${item.tier}-${index}`}
                    className={styles.packageCardSlot}
                    initial={reduceMotion ? false : { opacity: 0, y: 22 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.12 }}
                    transition={{
                      duration: reduceMotion ? 0 : 0.45,
                      delay: reduceMotion ? 0 : index * 0.06,
                      ease: MOTION_EASE,
                    }}
                  >
                    <article
                      aria-labelledby={titleId}
                      className={`${styles.packageCard}${isSelected ? ` ${styles.packageCardSelected}` : ''}`}
                    >
                      <div className={styles.packageCardTop}>
                        <span className={styles.packageTierLabel}>{item.tier}</span>
                        <span className={styles.packageScopeLabel}>{tierScope}</span>
                      </div>

                      {item.badge && <span className={styles.packageBadge}>{item.badge}</span>}

                      <h3 id={titleId}>{item.name}</h3>

                      <div className={styles.packagePriceBlock}>
                        <p className={styles.packagePriceValue}>{item.price || 'Estimasi sesuai brief'}</p>
                        {item.priceNote && <p className={styles.packagePriceNote}>{item.priceNote}</p>}
                      </div>

                      <p className={styles.packageDesc}>{item.description}</p>

                      <ul className={styles.packageFeatureList}>
                        {item.features.map(feature => (
                          <li key={feature}>
                            <span className={styles.packageCheck} aria-hidden="true">
                              ✓
                            </span>
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>

                      <button
                        type="button"
                        aria-pressed={isSelected}
                        aria-describedby={titleId}
                        className={`${styles.packageActionBtn}${isSelected ? ` ${styles.packageActionBtnSelected}` : ''}`}
                        onClick={() => setActivePackage(index)}
                      >
                        <span>{isSelected ? '✓ Dipilih sebagai acuan' : item.action}</span>
                      </button>
                    </article>
                  </motion.div>
                )
              })}
            </div>
          )}
        </div>
      </section>

      <section className={styles.factorsSection} id="faktor-estimasi" aria-labelledby="price-factors-title">
        <div className={styles.factorsContainer} data-scroll-reveal="off">
          <div className={styles.factorsLayout}>
            <motion.div
              className={styles.factorsIntro}
              initial={reduceMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.16 }}
              transition={{ duration: reduceMotion ? 0 : 0.55, ease: MOTION_EASE }}
            >
              <p className={styles.eyebrow}>Penjelasan struktur biaya</p>
              <h2 className={styles.factorsTitle} id="price-factors-title">
                Apa yang memengaruhi total biaya produksi.
              </h2>
              <p className={styles.factorsDesc}>
                Harga acuan di atas menjadi titik awal perencanaan. Penawaran akhir disesuaikan secara transparan
                mengikuti kebutuhan teknis dan cakupan proyek pada aspek berikut.
              </p>

              <div className={styles.factorsMetaBar}>
                <span className={styles.factorsCountPill}>{factorsCount} Faktor Penentu</span>
                {relatedServicePath && (
                  <Link href={relatedServicePath} className={styles.factorsServiceLink}>
                    Pelajari detail layanan
                  </Link>
                )}
              </div>
            </motion.div>

            {factorsCount === 0 ? (
              <div className={styles.emptyDarkBox}>
                Faktor penentu biaya untuk kategori ini belum ditambahkan di CMS.
              </div>
            ) : (
              <div className={styles.factorsTimeline} ref={factorsTimelineRef}>
                <div className={styles.factorsSpineTrack} aria-hidden="true">
                  <motion.span
                    className={styles.factorsSpineProgress}
                    style={reduceMotion ? undefined : { scaleY: factorsScrollProgress }}
                  />
                </div>

                <ol className={styles.factorCardList} aria-label="Faktor penentu biaya produksi">
                  {category.factors.map((factor, index) => {
                    const scaleOptions = OPTIONS_BY_TAG[factor.tag] ?? DEFAULT_OPTIONS
                    return (
                      <motion.li
                        key={`${factor.title}-${index}`}
                        className={styles.factorRow}
                        initial={reduceMotion ? false : { opacity: 0, x: 18 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true, amount: 0.15 }}
                        transition={{
                          duration: reduceMotion ? 0 : 0.45,
                          delay: reduceMotion ? 0 : index * 0.06,
                          ease: MOTION_EASE,
                        }}
                      >
                        <span className={styles.factorRowDot} aria-hidden="true">
                          {formatIndex(index)}
                        </span>
                        <article className={styles.factorCard}>
                          <div className={styles.factorCardHead}>
                            <span className={styles.factorCardKicker}>{factor.tag}</span>
                          </div>
                          <h3>{factor.title}</h3>
                          <p>{factor.description}</p>
                          <ul className={styles.factorScaleList} aria-label={`Variasi skala ${factor.title}`}>
                            {scaleOptions.map(option => (
                              <li key={option}>{option}</li>
                            ))}
                          </ul>
                        </article>
                      </motion.li>
                    )
                  })}
                </ol>
              </div>
            )}
          </div>
        </div>
      </section>

      <section
        className={styles.discussionSection}
        id="diskusi"
        aria-labelledby="price-discussion-title"
      >
        <div className={styles.discussionContainer} data-scroll-reveal="off">
          <motion.div
            className={styles.discussionIntro}
            initial={reduceMotion ? false : { opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.16 }}
            transition={{ duration: reduceMotion ? 0 : 0.55, ease: MOTION_EASE }}
          >
            <p className={styles.lightEyebrow}>North Production · Yogyakarta</p>
            <h2 className={styles.discussionTitle} id="price-discussion-title">
              Diskusikan estimasi kebutuhan Anda.
            </h2>
            <p className={styles.discussionDesc}>
              Pilih paket acuan yang paling mendekati kebutuhan Anda, lalu sampaikan rencana tanggal dan lokasi agar tim
              kami dapat menyiapkan rincian penawarannya.
            </p>

            {relatedServicePath && (
              <Link href={relatedServicePath} className={styles.summaryServiceLink}>
                Lihat penjelasan layanan
              </Link>
            )}
          </motion.div>

          <motion.div
            className={styles.discussionPanel}
            style={briefPanelStyle}
            onPointerMove={handleSpotMove(setBriefSpot)}
            initial={reduceMotion ? false : { opacity: 0, y: 26, scale: 0.985 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.14 }}
            transition={{ duration: reduceMotion ? 0 : 0.6, delay: reduceMotion ? 0 : 0.08, ease: MOTION_EASE }}
          >
            <div className={styles.panelSpotlight} aria-hidden="true" />
            <div className={styles.discussionPanelContent}>
              <div className={styles.discussionPanelHeader}>
                <div>
                  <span className={styles.panelKicker}>Ringkasan Penawaran</span>
                  <h3>Siap dikirim ke tim kami</h3>
                </div>
                {activePackageItem && (
                  <span className={styles.tierCountBadge}>{activePackageItem.tier}</span>
                )}
              </div>

              <div className={styles.briefNoteGroup}>
                <label className={styles.briefNoteLabel} htmlFor={`price-note-${category.slug}`}>
                  Catatan tanggal, lokasi, atau target hasil (opsional)
                </label>
                <input
                  id={`price-note-${category.slug}`}
                  type="text"
                  maxLength={140}
                  value={projectNote}
                  onChange={event => setProjectNote(event.target.value)}
                  placeholder="Contoh: acara tanggal 20 Mei di Yogyakarta"
                  className={styles.briefNoteInput}
                />
              </div>

              <div className={styles.dispatchBox}>
                <div className={styles.dispatchBar}>
                  <span className={styles.panelKicker}>Draf pesan WhatsApp</span>
                  <button type="button" className={styles.copyBtn} onClick={handleCopyQuote}>
                    {copyStatus === 'copied'
                      ? '✓ Tersalin'
                      : copyStatus === 'error'
                        ? 'Salin manual'
                        : 'Salin draf'}
                  </button>
                </div>

                <div className={styles.previewViewport} aria-live="polite">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.p
                      key={quoteMessage}
                      className={styles.previewMessage}
                      initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
                      transition={{ duration: reduceMotion ? 0 : 0.18 }}
                    >
                      {quoteMessage}
                    </motion.p>
                  </AnimatePresence>
                </div>
              </div>

              <a className={styles.submitBtn} href={quoteUrl.toString()} target="_blank" rel="noreferrer">
                Minta penawaran via WhatsApp
              </a>
            </div>
          </motion.div>
        </div>
      </section>
    </>
  )
}
