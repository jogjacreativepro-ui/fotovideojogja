'use client'

import { useEffect, useState } from 'react'
import type { CmsContent } from '../../../../lib/cms-types'
import {
  focusValidationField,
  isBlank,
  isValidHttpUrl,
  type ValidationFocusRequest,
} from '../../../../lib/cms-validation'
import { DEFAULT_BRAND_LOGO_URL, DEFAULT_CTA_BG_URL, DEFAULT_HERO_BG_URL } from '../../../../lib/supabase/media'
import AdminTabs, { type AdminTabOption } from '../AdminTabs'
import { ArrowDownIcon, ArrowUpIcon, ExternalLinkIcon, ImageIcon, PlusIcon, TrashIcon } from '../AdminIcons'

type MediaRequest = {
  acceptVideo?: boolean
  currentUrl?: string
  onSelect: (url: string) => void
}

type HomeEditorProps = {
  content: CmsContent
  onChange: (next: CmsContent) => void
  onPickMedia: (req: MediaRequest) => void
  onRequestDelete: (label: string, onConfirm: () => void, confirmLabel?: string) => void
  showValidation?: boolean
  validationFocus?: ValidationFocusRequest | null
}

type ContactEditorProps = {
  content: CmsContent
  onChange: (next: CmsContent) => void
  onPickMedia: (req: MediaRequest) => void
  showValidation?: boolean
  validationFocus?: ValidationFocusRequest | null
}

type HomeTab = 'hero' | 'about' | 'cta'

const HOME_TABS: AdminTabOption<HomeTab>[] = [
  { id: 'hero', label: 'Hero & Marquee' },
  { id: 'about', label: 'Tentang Kami' },
  { id: 'cta', label: 'Ajakan Kolaborasi' },
]

export function HomeEditor({
  content,
  onChange,
  onPickMedia,
  onRequestDelete,
  showValidation = false,
  validationFocus = null,
}: HomeEditorProps) {
  const [activeTab, setActiveTab] = useState<HomeTab>('hero')
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const { hero, about, ctaBand } = content

  useEffect(() => {
    if (!validationFocus || validationFocus.issue.section !== 'home') return
    const { tab, fieldId } = validationFocus.issue
    if (tab === 'hero' || tab === 'about' || tab === 'cta') {
      setActiveTab(tab)
    }
    return focusValidationField(fieldId)
  }, [validationFocus])

  function markTouched(field: string) {
    setTouched(prev => (prev[field] ? prev : { ...prev, [field]: true }))
  }

  function showErr(field: string, invalid: boolean): boolean {
    return invalid && (showValidation || Boolean(touched[field]))
  }

  function updateHero(patch: Partial<CmsContent['hero']>) {
    onChange({ ...content, hero: { ...hero, ...patch } })
  }

  function updateAbout(patch: Partial<CmsContent['about']>) {
    onChange({ ...content, about: { ...about, ...patch } })
  }

  function updateCta(patch: Partial<CmsContent['ctaBand']>) {
    onChange({ ...content, ctaBand: { ...ctaBand, ...patch } })
  }

  function moveMarqueeItem(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= hero.marqueeItems.length) return
    const next = [...hero.marqueeItems]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    updateHero({ marqueeItems: next })
  }

  function movePrinciple(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= about.principles.length) return
    const next = [...about.principles]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    updateAbout({ principles: next })
  }

  const heroTitleEmpty = isBlank(hero.titleLead) && isBlank(hero.titleAccent) && isBlank(hero.titleTail)
  const ctaHeadingEmpty = isBlank(ctaBand.headingPrefix) && isBlank(ctaBand.headingEmphasis)

  return (
    <section className="np-admin-panel" aria-labelledby="home-editor-heading">
      <div className="np-admin-panel-header">
        <div>
          <h2 id="home-editor-heading">Beranda &amp; Identitas Studio</h2>
          <p>Kelola bagian pembuka, pita teks berjalan, prinsip studio, dan ajakan kolaborasi di halaman depan.</p>
        </div>
        <AdminTabs
          idPrefix="home"
          ariaLabel="Subbagian beranda"
          tabs={HOME_TABS}
          activeTab={activeTab}
          onChange={setActiveTab}
        />
      </div>

      {activeTab === 'hero' && (
        <div
          id="home-panel-hero"
          role="tabpanel"
          aria-labelledby="home-tab-hero"
          className="np-adm-tab-panel"
        >
          <div className="np-admin-studio-preview" aria-label="Pratinjau headline hero">
            <span className="np-admin-studio-preview-tag">{hero.eyebrow || 'EYEBROW HERO'}</span>
            <p className="np-admin-studio-preview-title">
              {hero.titleLead.trimEnd()}
              {hero.titleLead.trim() && (hero.titleAccent.trim() || hero.titleTail.trim()) ? ' ' : ''}
              <em>{hero.titleAccent}</em>
              {hero.titleTail}
            </p>
            {hero.description && (
              <p className="np-admin-studio-preview-desc">{hero.description}</p>
            )}
            <div className="np-admin-studio-preview-actions" aria-hidden="true">
              <span className="np-admin-preview-pill">{hero.primaryCtaLabel || 'Tombol utama'}</span>
            </div>
          </div>

          <div className="np-admin-media-box">
            <div className="np-admin-thumb">
              <img
                src={hero.backgroundImage || DEFAULT_HERO_BG_URL}
                alt="Foto latar hero halaman utama"
                width={296}
                height={222}
              />
            </div>
            <div className="np-admin-field">
              <label htmlFor="hero-bg-image">Foto latar hero beranda *</label>
              <input
                id="hero-bg-image"
                className="np-admin-input"
                value={hero.backgroundImage ?? DEFAULT_HERO_BG_URL}
                aria-invalid={showErr('hero-bg', isBlank(hero.backgroundImage ?? ''))}
                onChange={event => updateHero({ backgroundImage: event.target.value })}
                onBlur={() => markTouched('hero-bg')}
              />
              {showErr('hero-bg', isBlank(hero.backgroundImage ?? '')) && (
                <p className="np-admin-field-error">Foto latar utama hero wajib diisi.</p>
              )}
              <div className="np-admin-media-actions">
                <button
                  type="button"
                  className="np-admin-btn-secondary"
                  onClick={() =>
                    onPickMedia({
                      acceptVideo: false,
                      currentUrl: hero.backgroundImage || DEFAULT_HERO_BG_URL,
                      onSelect: url => updateHero({ backgroundImage: url }),
                    })
                  }
                >
                  <ImageIcon />
                  <span>Pilih / Unggah Foto</span>
                </button>
              </div>
            </div>
          </div>

          <div className="np-admin-field">
            <label htmlFor="hero-eyebrow">Label atas hero (eyebrow) *</label>
            <input
              id="hero-eyebrow"
              className="np-admin-input"
              value={hero.eyebrow}
              aria-invalid={showErr('hero-eyebrow', isBlank(hero.eyebrow))}
              onChange={event => updateHero({ eyebrow: event.target.value })}
              onBlur={() => markTouched('hero-eyebrow')}
            />
            {showErr('hero-eyebrow', isBlank(hero.eyebrow)) && (
              <p className="np-admin-field-error">Label atas hero (eyebrow) wajib diisi.</p>
            )}
          </div>

          <div className="np-admin-grid-3">
            <div className="np-admin-field">
              <label htmlFor="hero-title-lead">Judul awal</label>
              <input
                id="hero-title-lead"
                className="np-admin-input"
                value={hero.titleLead}
                aria-invalid={showErr('hero-title', heroTitleEmpty)}
                onChange={event => updateHero({ titleLead: event.target.value })}
                onBlur={() => markTouched('hero-title')}
              />
            </div>
            <div className="np-admin-field">
              <label htmlFor="hero-title-accent">Sorotan aksen</label>
              <input
                id="hero-title-accent"
                className="np-admin-input"
                value={hero.titleAccent}
                aria-invalid={showErr('hero-title', heroTitleEmpty)}
                onChange={event => updateHero({ titleAccent: event.target.value })}
                onBlur={() => markTouched('hero-title')}
              />
            </div>
            <div className="np-admin-field">
              <label htmlFor="hero-title-tail">Judul akhir</label>
              <input
                id="hero-title-tail"
                className="np-admin-input"
                value={hero.titleTail}
                aria-invalid={showErr('hero-title', heroTitleEmpty)}
                onChange={event => updateHero({ titleTail: event.target.value })}
                onBlur={() => markTouched('hero-title')}
              />
            </div>
          </div>
          {showErr('hero-title', heroTitleEmpty) && (
            <p className="np-admin-field-error">Minimal salah satu bagian judul utama hero wajib diisi.</p>
          )}

          <div className="np-admin-field">
            <label htmlFor="hero-desc">Deskripsi utama hero *</label>
            <textarea
              id="hero-desc"
              className="np-admin-textarea"
              value={hero.description}
              aria-invalid={showErr('hero-desc', isBlank(hero.description))}
              onChange={event => updateHero({ description: event.target.value })}
              onBlur={() => markTouched('hero-desc')}
            />
            {showErr('hero-desc', isBlank(hero.description)) && (
              <p className="np-admin-field-error">Deskripsi utama hero wajib diisi.</p>
            )}
          </div>

          <div className="np-admin-field">
            <label htmlFor="hero-cta-1">Tombol utama *</label>
            <input
              id="hero-cta-1"
              className="np-admin-input"
              value={hero.primaryCtaLabel}
              aria-invalid={showErr('hero-cta-1', isBlank(hero.primaryCtaLabel))}
              onChange={event => updateHero({ primaryCtaLabel: event.target.value })}
              onBlur={() => markTouched('hero-cta-1')}
            />
            {showErr('hero-cta-1', isBlank(hero.primaryCtaLabel)) && (
              <p className="np-admin-field-error">Label tombol utama wajib diisi.</p>
            )}
          </div>

          <div className="np-adm-divider-block">
            <div className="np-adm-block-head">
              <div>
                <h3>Pita Teks Berjalan (Marquee)</h3>
                <p className="np-admin-field-hint">
                  Item 1 hingga 2 karakter (seperti titik atau garis miring) otomatis tampil sebagai pemisah.
                </p>
              </div>
              <button
                type="button"
                className="np-admin-btn-secondary"
                onClick={() => updateHero({ marqueeItems: [...hero.marqueeItems, 'TEKS BARU'] })}
              >
                <PlusIcon />
                <span>Tambah Item Pita</span>
              </button>
            </div>

            {hero.marqueeItems.length === 0 ? (
              <div className="np-admin-state-box">
                <h3>Belum ada teks marquee</h3>
                <p>Tambahkan item teks atau pemisah agar pita berjalan di bawah hero tampil.</p>
                <button
                  type="button"
                  className="np-admin-btn-secondary"
                  onClick={() => updateHero({ marqueeItems: ['NORTH PRODUCTION'] })}
                >
                  Tambah Item Pertama
                </button>
              </div>
            ) : (
              <ol className="np-adm-inline-list" aria-label="Daftar item pita teks berjalan">
                {hero.marqueeItems.map((item, index) => {
                  const itemInvalid = showErr(`marquee-${index}`, isBlank(item))
                  return (
                    <li key={`marquee-${index}`} className="np-adm-inline-row">
                      <span className="np-adm-row-num" aria-hidden="true">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <div className="np-adm-inline-input">
                        <label htmlFor={`marquee-item-${index}`} className="sr-only">
                          Item marquee {index + 1}
                        </label>
                        <input
                          id={`marquee-item-${index}`}
                          className="np-admin-input"
                          value={item}
                          aria-invalid={itemInvalid}
                          onChange={event => {
                            const next = [...hero.marqueeItems]
                            next[index] = event.target.value
                            updateHero({ marqueeItems: next })
                          }}
                          onBlur={() => markTouched(`marquee-${index}`)}
                        />
                        {itemInvalid && (
                          <p className="np-admin-field-error">Item pita marquee #{index + 1} wajib diisi.</p>
                        )}
                      </div>
                      <div className="np-adm-action-group">
                        <button
                          type="button"
                          className="np-adm-table-btn"
                          disabled={index === 0}
                          aria-label={`Naikkan item pita ${index + 1}`}
                          onClick={() => moveMarqueeItem(index, -1)}
                        >
                          <ArrowUpIcon />
                        </button>
                        <button
                          type="button"
                          className="np-adm-table-btn"
                          disabled={index === hero.marqueeItems.length - 1}
                          aria-label={`Turunkan item pita ${index + 1}`}
                          onClick={() => moveMarqueeItem(index, 1)}
                        >
                          <ArrowDownIcon />
                        </button>
                        <button
                          type="button"
                          className="np-adm-table-btn is-danger"
                          aria-label={`Hapus item marquee ${index + 1}`}
                          onClick={() =>
                            onRequestDelete(
                              `Hapus item pita "${item.trim() || `#${index + 1}`}"?`,
                              () =>
                                updateHero({
                                  marqueeItems: hero.marqueeItems.filter((_, idx) => idx !== index),
                                }),
                              'Hapus Item',
                            )
                          }
                        >
                          <TrashIcon />
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ol>
            )}
          </div>
        </div>
      )}

      {activeTab === 'about' && (
        <div
          id="home-panel-about"
          role="tabpanel"
          aria-labelledby="home-tab-about"
          className="np-adm-tab-panel"
        >
          <div className="np-admin-field">
            <label htmlFor="about-eyebrow">Label bagian *</label>
            <input
              id="about-eyebrow"
              className="np-admin-input"
              value={about.eyebrow}
              aria-invalid={showErr('about-eyebrow', isBlank(about.eyebrow))}
              onChange={event => updateAbout({ eyebrow: event.target.value })}
              onBlur={() => markTouched('about-eyebrow')}
            />
            {showErr('about-eyebrow', isBlank(about.eyebrow)) && (
              <p className="np-admin-field-error">Label bagian Tentang Kami wajib diisi.</p>
            )}
          </div>

          <div className="np-admin-grid-2">
            <div className="np-admin-field">
              <label htmlFor="about-line-1">Judul baris pertama *</label>
              <input
                id="about-line-1"
                className="np-admin-input"
                value={about.titleLineOne}
                aria-invalid={showErr('about-line-1', isBlank(about.titleLineOne))}
                onChange={event => updateAbout({ titleLineOne: event.target.value })}
                onBlur={() => markTouched('about-line-1')}
              />
              {showErr('about-line-1', isBlank(about.titleLineOne)) && (
                <p className="np-admin-field-error">Judul baris pertama wajib diisi.</p>
              )}
            </div>
            <div className="np-admin-field">
              <label htmlFor="about-line-2">Judul baris kedua *</label>
              <input
                id="about-line-2"
                className="np-admin-input"
                value={about.titleLineTwo}
                aria-invalid={showErr('about-line-2', isBlank(about.titleLineTwo))}
                onChange={event => updateAbout({ titleLineTwo: event.target.value })}
                onBlur={() => markTouched('about-line-2')}
              />
              {showErr('about-line-2', isBlank(about.titleLineTwo)) && (
                <p className="np-admin-field-error">Judul baris kedua wajib diisi.</p>
              )}
            </div>
          </div>

          <div className="np-admin-field">
            <label htmlFor="about-intro">Paragraf pengantar *</label>
            <textarea
              id="about-intro"
              className="np-admin-textarea"
              value={about.intro}
              aria-invalid={showErr('about-intro', isBlank(about.intro))}
              onChange={event => updateAbout({ intro: event.target.value })}
              onBlur={() => markTouched('about-intro')}
            />
            {showErr('about-intro', isBlank(about.intro)) && (
              <p className="np-admin-field-error">Paragraf pengantar wajib diisi.</p>
            )}
          </div>

          <div className="np-adm-divider-block">
            <div className="np-adm-block-head">
              <div>
                <h3>Prinsip Studio ({about.principles.length})</h3>
                <p className="np-admin-field-hint">
                  Tiga hingga beberapa prinsip kerja yang tampil pada bagian Tentang Kami di beranda.
                </p>
              </div>
              <button
                type="button"
                className="np-admin-btn-secondary"
                onClick={() =>
                  updateAbout({
                    principles: [
                      ...about.principles,
                      { title: 'Prinsip Baru', description: 'Penjelasan singkat pendekatan kerja studio.' },
                    ],
                  })
                }
              >
                <PlusIcon />
                <span>Tambah Prinsip</span>
              </button>
            </div>

            <div className="np-adm-stack-cards">
              {about.principles.map((principle, index) => {
                const titleErr = showErr(`principle-title-${index}`, isBlank(principle.title))
                const descErr = showErr(`principle-desc-${index}`, isBlank(principle.description))
                return (
                  <div key={`principle-${index}`} className="np-admin-subcard">
                    <div className="np-admin-subcard-head">
                      <span className="np-adm-chip">Prinsip {String(index + 1).padStart(2, '0')}</span>
                      <div className="np-adm-action-group">
                        <button
                          type="button"
                          className="np-adm-table-btn"
                          disabled={index === 0}
                          aria-label={`Naikkan prinsip ${index + 1}`}
                          onClick={() => movePrinciple(index, -1)}
                        >
                          <ArrowUpIcon />
                        </button>
                        <button
                          type="button"
                          className="np-adm-table-btn"
                          disabled={index === about.principles.length - 1}
                          aria-label={`Turunkan prinsip ${index + 1}`}
                          onClick={() => movePrinciple(index, 1)}
                        >
                          <ArrowDownIcon />
                        </button>
                        <button
                          type="button"
                          className="np-adm-table-btn is-danger"
                          disabled={about.principles.length <= 1}
                          aria-label={`Hapus prinsip ${index + 1}`}
                          onClick={() =>
                            onRequestDelete(
                              `Hapus prinsip "${principle.title.trim() || String(index + 1).padStart(2, '0')}"?`,
                              () =>
                                updateAbout({
                                  principles: about.principles.filter((_, idx) => idx !== index),
                                }),
                              'Hapus Prinsip',
                            )
                          }
                        >
                          <TrashIcon />
                        </button>
                      </div>
                    </div>
                    <div className="np-admin-field">
                      <label htmlFor={`principle-title-${index}`}>Judul prinsip *</label>
                      <input
                        id={`principle-title-${index}`}
                        className="np-admin-input"
                        value={principle.title}
                        aria-invalid={titleErr}
                        onChange={event => {
                          const next = [...about.principles]
                          next[index] = { ...principle, title: event.target.value }
                          updateAbout({ principles: next })
                        }}
                        onBlur={() => markTouched(`principle-title-${index}`)}
                      />
                      {titleErr && (
                        <p className="np-admin-field-error">
                          Judul prinsip {String(index + 1).padStart(2, '0')} wajib diisi.
                        </p>
                      )}
                    </div>
                    <div className="np-admin-field">
                      <label htmlFor={`principle-desc-${index}`}>Penjelasan prinsip *</label>
                      <textarea
                        id={`principle-desc-${index}`}
                        className="np-admin-textarea is-compact"
                        value={principle.description}
                        aria-invalid={descErr}
                        onChange={event => {
                          const next = [...about.principles]
                          next[index] = { ...principle, description: event.target.value }
                          updateAbout({ principles: next })
                        }}
                        onBlur={() => markTouched(`principle-desc-${index}`)}
                      />
                      {descErr && (
                        <p className="np-admin-field-error">
                          Penjelasan prinsip {String(index + 1).padStart(2, '0')} wajib diisi.
                        </p>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'cta' && (
        <div
          id="home-panel-cta"
          role="tabpanel"
          aria-labelledby="home-tab-cta"
          className="np-adm-tab-panel"
        >
          <div className="np-admin-studio-preview is-walnut" aria-label="Pratinjau pita ajakan kolaborasi">
            <span className="np-admin-studio-preview-tag">{ctaBand.eyebrow || 'AJAKAN KOLABORASI'}</span>
            <p className="np-admin-studio-preview-title">
              {ctaBand.headingPrefix.trimEnd()}
              {ctaBand.headingPrefix.trim() && ctaBand.headingEmphasis.trim() ? ' ' : ''}
              <em>{ctaBand.headingEmphasis}</em>
            </p>
            {ctaBand.description && (
              <p className="np-admin-studio-preview-desc">{ctaBand.description}</p>
            )}
            <div className="np-admin-studio-preview-actions" aria-hidden="true">
              <span className="np-admin-preview-pill is-light">{ctaBand.buttonLabel || 'Label tombol CTA'}</span>
            </div>
          </div>

          <div className="np-admin-media-box">
            <div className="np-admin-thumb">
              <img
                src={ctaBand.backgroundImage || DEFAULT_CTA_BG_URL}
                alt="Foto latar pita kolaborasi"
                width={296}
                height={222}
              />
            </div>
            <div className="np-admin-field">
              <label htmlFor="cta-bg-image">Foto latar pita kolaborasi *</label>
              <input
                id="cta-bg-image"
                className="np-admin-input"
                value={ctaBand.backgroundImage ?? DEFAULT_CTA_BG_URL}
                aria-invalid={showErr('cta-bg', isBlank(ctaBand.backgroundImage ?? ''))}
                onChange={event => updateCta({ backgroundImage: event.target.value })}
                onBlur={() => markTouched('cta-bg')}
              />
              {showErr('cta-bg', isBlank(ctaBand.backgroundImage ?? '')) && (
                <p className="np-admin-field-error">Foto latar pita kolaborasi wajib diisi.</p>
              )}
              <div className="np-admin-media-actions">
                <button
                  type="button"
                  className="np-admin-btn-secondary"
                  onClick={() =>
                    onPickMedia({
                      acceptVideo: false,
                      currentUrl: ctaBand.backgroundImage || DEFAULT_CTA_BG_URL,
                      onSelect: url => updateCta({ backgroundImage: url }),
                    })
                  }
                >
                  <ImageIcon />
                  <span>Pilih / Unggah Foto</span>
                </button>
              </div>
            </div>
          </div>

          <div className="np-admin-grid-2">
            <div className="np-admin-field">
              <label htmlFor="cta-eyebrow">Label atas CTA *</label>
              <input
                id="cta-eyebrow"
                className="np-admin-input"
                value={ctaBand.eyebrow}
                aria-invalid={showErr('cta-eyebrow', isBlank(ctaBand.eyebrow))}
                onChange={event => updateCta({ eyebrow: event.target.value })}
                onBlur={() => markTouched('cta-eyebrow')}
              />
              {showErr('cta-eyebrow', isBlank(ctaBand.eyebrow)) && (
                <p className="np-admin-field-error">Label atas CTA wajib diisi.</p>
              )}
            </div>
            <div className="np-admin-field">
              <label htmlFor="cta-btn">Label tombol CTA *</label>
              <input
                id="cta-btn"
                className="np-admin-input"
                value={ctaBand.buttonLabel}
                aria-invalid={showErr('cta-btn', isBlank(ctaBand.buttonLabel))}
                onChange={event => updateCta({ buttonLabel: event.target.value })}
                onBlur={() => markTouched('cta-btn')}
              />
              {showErr('cta-btn', isBlank(ctaBand.buttonLabel)) && (
                <p className="np-admin-field-error">Label tombol CTA wajib diisi.</p>
              )}
            </div>
          </div>

          <div className="np-admin-grid-2">
            <div className="np-admin-field">
              <label htmlFor="cta-prefix">Judul awal</label>
              <input
                id="cta-prefix"
                className="np-admin-input"
                value={ctaBand.headingPrefix}
                aria-invalid={showErr('cta-heading', ctaHeadingEmpty)}
                onChange={event => updateCta({ headingPrefix: event.target.value })}
                onBlur={() => markTouched('cta-heading')}
              />
            </div>
            <div className="np-admin-field">
              <label htmlFor="cta-emphasis">Kata penekanan</label>
              <input
                id="cta-emphasis"
                className="np-admin-input"
                value={ctaBand.headingEmphasis}
                aria-invalid={showErr('cta-heading', ctaHeadingEmpty)}
                onChange={event => updateCta({ headingEmphasis: event.target.value })}
                onBlur={() => markTouched('cta-heading')}
              />
            </div>
          </div>
          {showErr('cta-heading', ctaHeadingEmpty) && (
            <p className="np-admin-field-error">Judul awal atau kata penekanan CTA wajib diisi.</p>
          )}

          <div className="np-admin-field">
            <label htmlFor="cta-desc">Deskripsi CTA *</label>
            <textarea
              id="cta-desc"
              className="np-admin-textarea"
              value={ctaBand.description}
              aria-invalid={showErr('cta-desc', isBlank(ctaBand.description))}
              onChange={event => updateCta({ description: event.target.value })}
              onBlur={() => markTouched('cta-desc')}
            />
            {showErr('cta-desc', isBlank(ctaBand.description)) && (
              <p className="np-admin-field-error">Deskripsi CTA wajib diisi.</p>
            )}
          </div>
        </div>
      )}
    </section>
  )
}

export function ContactEditor({
  content,
  onChange,
  onPickMedia,
  showValidation = false,
  validationFocus = null,
}: ContactEditorProps) {
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const { contact } = content

  useEffect(() => {
    if (!validationFocus || validationFocus.issue.section !== 'contact') return
    return focusValidationField(validationFocus.issue.fieldId)
  }, [validationFocus])

  function markTouched(field: string) {
    setTouched(prev => (prev[field] ? prev : { ...prev, [field]: true }))
  }

  function showErr(field: string, invalid: boolean): boolean {
    return invalid && (showValidation || Boolean(touched[field]))
  }

  function updateContact(patch: Partial<CmsContent['contact']>) {
    onChange({ ...content, contact: { ...contact, ...patch } })
  }

  const sanitizedNumber = contact.whatsappNumber.replace(/[^\d]/g, '')
  const previewWaHref = sanitizedNumber ? `https://wa.me/${sanitizedNumber}` : ''
  const waInvalid = sanitizedNumber.length < 8
  const igUrlInvalid = isBlank(contact.instagramUrl) || !isValidHttpUrl(contact.instagramUrl)

  return (
    <section className="np-admin-panel" aria-labelledby="contact-settings-heading">
      <div className="np-admin-panel-header">
        <div>
          <h2 id="contact-settings-heading">Kontak Studio &amp; Identitas Footer</h2>
          <p>Nomor WhatsApp dan akun sosial ini dipakai di seluruh tombol konsultasi serta footer situs publik.</p>
        </div>
      </div>

      <div className="np-admin-subcard">
        <div className="np-adm-block-head">
          <h3>Kanal Kontak Aktif</h3>
          <div className="np-admin-row-actions">
            {previewWaHref && (
              <a href={previewWaHref} target="_blank" rel="noreferrer" className="np-admin-btn-secondary">
                <ExternalLinkIcon />
                <span>Uji WhatsApp</span>
              </a>
            )}
            {contact.instagramUrl && isValidHttpUrl(contact.instagramUrl) && (
              <a href={contact.instagramUrl} target="_blank" rel="noreferrer" className="np-admin-btn-secondary">
                <ExternalLinkIcon />
                <span>Buka Instagram</span>
              </a>
            )}
          </div>
        </div>

        <div className="np-admin-grid-2">
          <div className="np-admin-field">
            <label htmlFor="contact-wa">Nomor WhatsApp (kode negara tanpa +) *</label>
            <input
              id="contact-wa"
              className="np-admin-input"
              value={contact.whatsappNumber}
              placeholder="6285600604388"
              aria-invalid={showErr('contact-wa', waInvalid)}
              onChange={event => updateContact({ whatsappNumber: event.target.value })}
              onBlur={() => markTouched('contact-wa')}
            />
            {showErr('contact-wa', waInvalid) ? (
              <p className="np-admin-field-error">
                Nomor WhatsApp wajib diisi minimal 8 digit angka (misal: 6285600604388).
              </p>
            ) : (
              <span className="np-admin-field-hint">
                Format aktif: {previewWaHref || 'Isi nomor WhatsApp untuk mengaktifkan tautan.'}
              </span>
            )}
          </div>

          <div className="np-admin-field">
            <label htmlFor="contact-ig-handle">Handle Instagram *</label>
            <input
              id="contact-ig-handle"
              className="np-admin-input"
              value={contact.instagramHandle}
              aria-invalid={showErr('contact-ig-handle', isBlank(contact.instagramHandle))}
              onChange={event => updateContact({ instagramHandle: event.target.value })}
              onBlur={() => markTouched('contact-ig-handle')}
            />
            {showErr('contact-ig-handle', isBlank(contact.instagramHandle)) && (
              <p className="np-admin-field-error">Handle Instagram wajib diisi.</p>
            )}
          </div>
        </div>

        <div className="np-admin-field">
          <label htmlFor="contact-ig-url">URL Profil Instagram *</label>
          <input
            id="contact-ig-url"
            type="url"
            className="np-admin-input"
            value={contact.instagramUrl}
            aria-invalid={showErr('contact-ig-url', igUrlInvalid)}
            onChange={event => updateContact({ instagramUrl: event.target.value })}
            onBlur={() => markTouched('contact-ig-url')}
          />
          {showErr('contact-ig-url', igUrlInvalid) && (
            <p className="np-admin-field-error">
              URL Profil Instagram wajib diisi dengan format http:// atau https:// yang valid.
            </p>
          )}
        </div>
      </div>

      <div className="np-admin-subcard">
        <div className="np-adm-block-head">
          <h3>Identitas &amp; Wilayah Studio</h3>
        </div>

        <div className="np-admin-media-box">
          <div className="np-admin-thumb">
            <img
              src={contact.logoUrl || DEFAULT_BRAND_LOGO_URL}
              alt="Logo North Production"
              width={296}
              height={222}
              style={{ objectFit: 'contain', padding: '16px' }}
            />
          </div>
          <div className="np-admin-field">
            <label htmlFor="contact-logo">URL Logo Studio (Header, Footer &amp; Admin)</label>
            <input
              id="contact-logo"
              className="np-admin-input"
              value={contact.logoUrl ?? DEFAULT_BRAND_LOGO_URL}
              onChange={event => updateContact({ logoUrl: event.target.value })}
            />
            <span className="np-admin-field-hint">
              Opsional. Kosongkan jika ingin memakai logo bawaan studio.
            </span>
            <div className="np-admin-media-actions">
              <button
                type="button"
                className="np-admin-btn-secondary"
                onClick={() =>
                  onPickMedia({
                    acceptVideo: false,
                    currentUrl: contact.logoUrl || DEFAULT_BRAND_LOGO_URL,
                    onSelect: url => updateContact({ logoUrl: url }),
                  })
                }
              >
                <ImageIcon />
                <span>Pilih / Unggah Logo</span>
              </button>
            </div>
          </div>
        </div>

        <div className="np-admin-field">
          <label htmlFor="contact-location">Label wilayah pada pita kolaborasi beranda *</label>
          <input
            id="contact-location"
            className="np-admin-input"
            value={contact.locationLabel ?? ''}
            placeholder="Sleman · Yogyakarta"
            aria-invalid={showErr('contact-location', isBlank(contact.locationLabel ?? ''))}
            onChange={event => updateContact({ locationLabel: event.target.value })}
            onBlur={() => markTouched('contact-location')}
          />
          {showErr('contact-location', isBlank(contact.locationLabel ?? '')) && (
            <p className="np-admin-field-error">Label wilayah studio wajib diisi.</p>
          )}
        </div>
      </div>
    </section>
  )
}
