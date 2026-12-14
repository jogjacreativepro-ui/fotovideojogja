import type { WorkSample } from '../app/contoh-foto-video/samples'
import type { PriceCategory } from '../app/harga/packages'
import type { ProductionService } from '../app/layanan/services'
import type { CmsContent, SocialPostItem } from './cms-types'
import { DEFAULT_BRAND_LOGO_URL } from './supabase/media'

export type AdminSectionId = 'home' | 'services' | 'pricing' | 'samples' | 'social' | 'contact'

export type FieldErrors = Record<string, string>

export type CmsValidationIssue = {
  section: AdminSectionId
  label: string
  message: string
  tab?: string
  itemIndex?: number
  subItemIndex?: number
  fieldId?: string
}

export type ValidationFocusRequest = {
  issue: CmsValidationIssue
  seq: number
}

export function focusValidationField(fieldId?: string, delayFrames = 2): () => void {
  if (!fieldId || typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {}
  }
  let cancelled = false
  let frameId = 0

  const step = (remaining: number) => {
    frameId = window.requestAnimationFrame(() => {
      if (cancelled) return
      if (remaining > 1) {
        step(remaining - 1)
        return
      }
      const target = document.getElementById(fieldId)
      if (!target) return
      target.scrollIntoView({ behavior: 'smooth', block: 'center' })
      target.focus({ preventScroll: true })
    })
  }

  step(delayFrames)
  return () => {
    cancelled = true
    window.cancelAnimationFrame(frameId)
  }
}

export function asString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

export function isBlank(value: unknown): boolean {
  return typeof value !== 'string' || value.trim().length === 0
}

export function isValidHttpUrl(value: unknown): boolean {
  if (typeof value !== 'string') return false
  try {
    const parsed = new URL(value.trim())
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

export function cleanNonEmptyLines(lines: unknown): string[] {
  if (!Array.isArray(lines)) return []
  return lines.map(line => asString(line).trim()).filter(Boolean)
}

export function collectCmsMediaUrls(content: CmsContent | null | undefined): Set<string> {
  const urls = new Set<string>()
  if (!content) return urls

  const add = (value: unknown) => {
    if (typeof value !== 'string') return
    const trimmed = value.trim()
    if (trimmed) urls.add(trimmed)
  }

  add(content.hero?.backgroundImage)
  add(content.ctaBand?.backgroundImage)
  add(content.contact?.logoUrl)

  if (Array.isArray(content.works)) {
    content.works.forEach(work => add(work?.src))
  }
  if (Array.isArray(content.services)) {
    content.services.forEach(service => add(service?.image))
  }
  if (Array.isArray(content.priceCategories)) {
    content.priceCategories.forEach(category => add(category?.image))
  }
  if (Array.isArray(content.workSamples)) {
    content.workSamples.forEach(sample => {
      add(sample?.src)
      if (Array.isArray(sample?.gallery)) {
        sample.gallery.forEach(photo => add(photo?.src))
      }
    })
  }
  if (Array.isArray(content.socialGallery)) {
    content.socialGallery.forEach(post => {
      add(post?.image)
      add(post?.video)
    })
  }

  return urls
}

export function generateUniqueKey(basePrefix: string, existingKeys: string[], suffixLength = 4): string {
  const existing = new Set(existingKeys.map(key => key.trim()))
  const stamp = Date.now().toString().slice(-suffixLength)
  let candidate = `${basePrefix}-${stamp}`
  let counter = 1
  while (existing.has(candidate)) {
    candidate = `${basePrefix}-${stamp}-${counter}`
    counter += 1
  }
  return candidate
}

export function validateSocialPost(
  post: SocialPostItem,
  allPosts: SocialPostItem[],
  index: number,
): FieldErrors {
  const errors: FieldErrors = {}
  if (isBlank(post?.image)) {
    errors.image = 'Poster atau gambar postingan wajib diisi.'
  }
  const trimmedShortcode = asString(post?.shortcode).trim()
  if (!trimmedShortcode) {
    errors.shortcode = 'Shortcode Instagram wajib diisi.'
  } else if (
    allPosts.some((other, otherIndex) => otherIndex !== index && asString(other?.shortcode).trim() === trimmedShortcode)
  ) {
    errors.shortcode = `Shortcode "${trimmedShortcode}" sudah digunakan postingan lain.`
  }
  if (isBlank(post?.alt)) {
    errors.alt = 'Teks alternatif (alt) wajib diisi.'
  }
  if (isBlank(post?.caption)) {
    errors.caption = 'Caption postingan wajib diisi.'
  }
  return errors
}

export function validatePriceFactor(factor: PriceCategory['factors'][number]): FieldErrors {
  const errors: FieldErrors = {}
  if (isBlank(factor?.title)) {
    errors.title = 'Judul faktor wajib diisi.'
  }
  if (isBlank(factor?.tag)) {
    errors.tag = 'Tag faktor wajib diisi.'
  }
  if (isBlank(factor?.description)) {
    errors.description = 'Penjelasan faktor wajib diisi.'
  }
  return errors
}

export function validatePricePackage(pkg: PriceCategory['packages'][number]): FieldErrors {
  const errors: FieldErrors = {}
  if (isBlank(pkg?.tier)) {
    errors.tier = 'Label tier wajib diisi.'
  }
  if (isBlank(pkg?.name)) {
    errors.name = 'Nama paket wajib diisi.'
  }
  if (isBlank(pkg?.action)) {
    errors.action = 'Label tombol CTA wajib diisi.'
  }
  if (isBlank(pkg?.description)) {
    errors.description = 'Deskripsi paket wajib diisi.'
  }
  if (cleanNonEmptyLines(pkg?.features).length === 0) {
    errors.features = 'Daftar fitur wajib memiliki minimal satu poin.'
  }
  return errors
}

export function validateSampleDetail(detail: WorkSample['details'][number]): FieldErrors {
  const errors: FieldErrors = {}
  if (isBlank(detail?.title)) {
    errors.title = 'Judul elemen wajib diisi.'
  }
  if (isBlank(detail?.description)) {
    errors.description = 'Penjelasan elemen wajib diisi.'
  }
  if (cleanNonEmptyLines(detail?.tags).length === 0) {
    errors.tags = 'Tag elemen wajib diisi minimal satu baris.'
  }
  return errors
}

export function validateSampleGalleryPhoto(photo: WorkSample['gallery'][number]): FieldErrors {
  const errors: FieldErrors = {}
  if (isBlank(photo?.src)) {
    errors.src = 'URL atau path foto wajib diisi.'
  }
  if (isBlank(photo?.caption)) {
    errors.caption = 'Caption foto wajib diisi.'
  }
  if (isBlank(photo?.alt)) {
    errors.alt = 'Alt teks foto wajib diisi.'
  }
  return errors
}

export function firstFieldErrorMessage(errors: FieldErrors): string | null {
  const firstKey = Object.keys(errors)[0]
  return firstKey ? errors[firstKey] : null
}

const FACTOR_FIELD_IDS: Record<string, string> = {
  title: 'drawer-factor-title',
  tag: 'drawer-factor-tag',
  description: 'drawer-factor-desc',
}

const PKG_FIELD_IDS: Record<string, string> = {
  tier: 'drawer-pkg-tier',
  name: 'drawer-pkg-name',
  action: 'drawer-pkg-action',
  description: 'drawer-pkg-desc',
  features: 'drawer-pkg-features',
}

const DETAIL_FIELD_IDS: Record<string, string> = {
  title: 'drawer-detail-title',
  description: 'drawer-detail-desc',
  tags: 'drawer-detail-tags',
}

const PHOTO_FIELD_IDS: Record<string, string> = {
  src: 'drawer-gal-src',
  caption: 'drawer-gal-caption',
  alt: 'drawer-gal-alt',
}

const SOCIAL_FIELD_IDS: Record<string, string> = {
  image: 'drawer-social-image',
  shortcode: 'drawer-social-shortcode',
  alt: 'drawer-social-alt',
  caption: 'drawer-social-caption',
}

export function validateCmsContentPayload(content: CmsContent): CmsValidationIssue[] {
  const issues: CmsValidationIssue[] = []
  const push = (
    section: AdminSectionId,
    label: string,
    message: string,
    target?: Omit<CmsValidationIssue, 'section' | 'label' | 'message'>,
  ) => {
    issues.push({ section, label, message, ...target })
  }

  const hero = content.hero ?? ({} as CmsContent['hero'])
  const about = content.about ?? ({} as CmsContent['about'])
  const ctaBand = content.ctaBand ?? ({} as CmsContent['ctaBand'])
  const contact = content.contact ?? ({} as CmsContent['contact'])
  const services = Array.isArray(content.services) ? content.services : []
  const priceCategories = Array.isArray(content.priceCategories) ? content.priceCategories : []
  const workSamples = Array.isArray(content.workSamples) ? content.workSamples : []
  const socialGallery = Array.isArray(content.socialGallery) ? content.socialGallery : []

  // 01 Beranda & Identitas
  if (isBlank(hero.backgroundImage)) {
    push('home', 'Hero · Foto latar', 'Foto latar utama hero wajib diisi.', {
      tab: 'hero',
      fieldId: 'hero-bg-image',
    })
  }
  if (isBlank(hero.eyebrow)) {
    push('home', 'Hero · Eyebrow', 'Label atas hero (eyebrow) wajib diisi.', {
      tab: 'hero',
      fieldId: 'hero-eyebrow',
    })
  }
  if (isBlank(hero.titleLead) && isBlank(hero.titleAccent) && isBlank(hero.titleTail)) {
    push('home', 'Hero · Judul', 'Judul utama hero wajib diisi.', {
      tab: 'hero',
      fieldId: 'hero-title-lead',
    })
  }
  if (isBlank(hero.description)) {
    push('home', 'Hero · Deskripsi', 'Deskripsi utama hero wajib diisi.', {
      tab: 'hero',
      fieldId: 'hero-desc',
    })
  }
  if (isBlank(hero.primaryCtaLabel)) {
    push('home', 'Hero · Tombol utama', 'Label tombol utama hero wajib diisi.', {
      tab: 'hero',
      fieldId: 'hero-cta-1',
    })
  }
  const marqueeItems = Array.isArray(hero.marqueeItems) ? hero.marqueeItems : []
  marqueeItems.forEach((item, index) => {
    if (isBlank(item)) {
      push('home', `Hero · Pita marquee #${index + 1}`, `Item pita marquee #${index + 1} wajib diisi.`, {
        tab: 'hero',
        fieldId: `marquee-item-${index}`,
      })
    }
  })

  if (isBlank(about.eyebrow)) {
    push('home', 'Tentang Kami · Label bagian', 'Label bagian Tentang Kami wajib diisi.', {
      tab: 'about',
      fieldId: 'about-eyebrow',
    })
  }
  if (isBlank(about.titleLineOne) || isBlank(about.titleLineTwo)) {
    push('home', 'Tentang Kami · Judul', 'Judul baris pertama dan kedua Tentang Kami wajib diisi.', {
      tab: 'about',
      fieldId: isBlank(about.titleLineOne) ? 'about-line-1' : 'about-line-2',
    })
  }
  if (isBlank(about.intro)) {
    push('home', 'Tentang Kami · Pengantar', 'Paragraf pengantar Tentang Kami wajib diisi.', {
      tab: 'about',
      fieldId: 'about-intro',
    })
  }
  const principles = Array.isArray(about.principles) ? about.principles : []
  if (principles.length === 0) {
    push('home', 'Tentang Kami · Prinsip Studio', 'Minimal satu prinsip studio harus tersedia.', {
      tab: 'about',
    })
  }
  principles.forEach((principle, index) => {
    const num = String(index + 1).padStart(2, '0')
    if (isBlank(principle?.title)) {
      push('home', `Prinsip ${index + 1} · Judul`, `Judul Prinsip ${num} wajib diisi.`, {
        tab: 'about',
        fieldId: `principle-title-${index}`,
      })
    }
    if (isBlank(principle?.description)) {
      push('home', `Prinsip ${index + 1} · Penjelasan`, `Penjelasan Prinsip ${num} wajib diisi.`, {
        tab: 'about',
        fieldId: `principle-desc-${index}`,
      })
    }
  })

  if (isBlank(ctaBand.backgroundImage)) {
    push('home', 'Ajakan Kolaborasi · Foto latar', 'Foto latar pita kolaborasi wajib diisi.', {
      tab: 'cta',
      fieldId: 'cta-bg-image',
    })
  }
  if (isBlank(ctaBand.eyebrow)) {
    push('home', 'Ajakan Kolaborasi · Label atas', 'Label atas CTA wajib diisi.', {
      tab: 'cta',
      fieldId: 'cta-eyebrow',
    })
  }
  if (isBlank(ctaBand.buttonLabel)) {
    push('home', 'Ajakan Kolaborasi · Tombol', 'Label tombol CTA wajib diisi.', {
      tab: 'cta',
      fieldId: 'cta-btn',
    })
  }
  if (isBlank(ctaBand.headingPrefix) && isBlank(ctaBand.headingEmphasis)) {
    push('home', 'Ajakan Kolaborasi · Judul', 'Judul awal atau kata penekanan CTA wajib diisi.', {
      tab: 'cta',
      fieldId: 'cta-prefix',
    })
  }
  if (isBlank(ctaBand.description)) {
    push('home', 'Ajakan Kolaborasi · Deskripsi', 'Deskripsi CTA wajib diisi.', {
      tab: 'cta',
      fieldId: 'cta-desc',
    })
  }

  // 02 Layanan Produksi
  const serviceSlugs = new Set<string>()
  services.forEach((service, sIndex) => {
    const prefix = `Layanan "${asString(service?.name).trim() || `#${sIndex + 1}`}"`
    const slug = asString(service?.slug).trim()
    if (isBlank(service?.image)) {
      push('services', `${prefix} · Foto`, `Foto utama pada ${prefix} wajib diisi.`, {
        itemIndex: sIndex,
        tab: 'info',
        fieldId: 'svc-image',
      })
    }
    if (isBlank(service?.name)) {
      push('services', `${prefix} · Nama`, `Nama layanan #${sIndex + 1} wajib diisi.`, {
        itemIndex: sIndex,
        tab: 'info',
        fieldId: 'svc-name',
      })
    }
    if (!slug) {
      push('services', `${prefix} · Slug`, `Slug URL pada ${prefix} wajib diisi.`, {
        itemIndex: sIndex,
        tab: 'info',
        fieldId: 'svc-slug',
      })
    } else if (slug.includes('/')) {
      push('services', `${prefix} · Slug`, `Slug URL pada ${prefix} tidak boleh mengandung "/".`, {
        itemIndex: sIndex,
        tab: 'info',
        fieldId: 'svc-slug',
      })
    } else if (serviceSlugs.has(slug)) {
      push('services', `${prefix} · Slug`, `Terdapat duplikat slug Layanan "${slug}".`, {
        itemIndex: sIndex,
        tab: 'info',
        fieldId: 'svc-slug',
      })
    } else {
      serviceSlugs.add(slug)
    }
    if (isBlank(service?.eyebrow)) {
      push('services', `${prefix} · Eyebrow`, `Label eyebrow pada ${prefix} wajib diisi.`, {
        itemIndex: sIndex,
        tab: 'info',
        fieldId: 'svc-eyebrow',
      })
    }
    if (isBlank(service?.detailTitle)) {
      push('services', `${prefix} · Judul detail`, `Judul halaman detail pada ${prefix} wajib diisi.`, {
        itemIndex: sIndex,
        tab: 'info',
        fieldId: 'svc-detail-title',
      })
    }
    if (isBlank(service?.summary)) {
      push('services', `${prefix} · Ringkasan`, `Ringkasan kartu pada ${prefix} wajib diisi.`, {
        itemIndex: sIndex,
        tab: 'info',
        fieldId: 'svc-summary',
      })
    }
    if (isBlank(service?.description)) {
      push('services', `${prefix} · Deskripsi`, `Deskripsi lengkap pada ${prefix} wajib diisi.`, {
        itemIndex: sIndex,
        tab: 'info',
        fieldId: 'svc-description',
      })
    }
    if (isBlank(service?.ctaTitle)) {
      push('services', `${prefix} · Judul ajakan`, `Judul ajakan konsultasi pada ${prefix} wajib diisi.`, {
        itemIndex: sIndex,
        tab: 'info',
        fieldId: 'svc-cta',
      })
    }
    if (isBlank(service?.imageAlt)) {
      push('services', `${prefix} · Alt foto`, `Alt teks foto pada ${prefix} wajib diisi.`, {
        itemIndex: sIndex,
        tab: 'info',
        fieldId: 'svc-alt',
      })
    }

    const scope = Array.isArray(service?.scope) ? service.scope : []
    scope.forEach((item, scIndex) => {
      if (isBlank(item)) {
        push('services', `${prefix} · Cakupan #${scIndex + 1}`, `Cakupan #${scIndex + 1} pada ${prefix} wajib diisi.`, {
          itemIndex: sIndex,
          tab: 'scope',
          fieldId: `svc-scope-${scIndex}`,
        })
      }
    })
  })

  // 03 Daftar Harga
  const priceSlugs = new Set<string>()
  priceCategories.forEach((category, cIndex) => {
    const prefix = `Kategori Harga "${asString(category?.name).trim() || `#${cIndex + 1}`}"`
    const slug = asString(category?.slug).trim()
    if (isBlank(category?.image)) {
      push('pricing', `${prefix} · Gambar`, `Gambar kategori pada ${prefix} wajib diisi.`, {
        itemIndex: cIndex,
        tab: 'info',
        fieldId: 'price-img',
      })
    }
    if (isBlank(category?.name)) {
      push('pricing', `${prefix} · Nama`, `Nama kategori harga #${cIndex + 1} wajib diisi.`, {
        itemIndex: cIndex,
        tab: 'info',
        fieldId: 'price-name',
      })
    }
    if (!slug) {
      push('pricing', `${prefix} · Slug`, `Slug URL pada ${prefix} wajib diisi.`, {
        itemIndex: cIndex,
        tab: 'info',
        fieldId: 'price-slug',
      })
    } else if (slug.includes('/')) {
      push('pricing', `${prefix} · Slug`, `Slug URL pada ${prefix} tidak boleh mengandung "/".`, {
        itemIndex: cIndex,
        tab: 'info',
        fieldId: 'price-slug',
      })
    } else if (priceSlugs.has(slug)) {
      push('pricing', `${prefix} · Slug`, `Terdapat duplikat slug Kategori Harga "${slug}".`, {
        itemIndex: cIndex,
        tab: 'info',
        fieldId: 'price-slug',
      })
    } else {
      priceSlugs.add(slug)
    }
    if (isBlank(category?.eyebrow)) {
      push('pricing', `${prefix} · Eyebrow`, `Label eyebrow pada ${prefix} wajib diisi.`, {
        itemIndex: cIndex,
        tab: 'info',
        fieldId: 'price-eyebrow',
      })
    }
    if (isBlank(category?.imageAlt)) {
      push('pricing', `${prefix} · Alt gambar`, `Alt teks gambar pada ${prefix} wajib diisi.`, {
        itemIndex: cIndex,
        tab: 'info',
        fieldId: 'price-img-alt',
      })
    }
    if (isBlank(category?.summary)) {
      push('pricing', `${prefix} · Ringkasan`, `Ringkasan pada ${prefix} wajib diisi.`, {
        itemIndex: cIndex,
        tab: 'info',
        fieldId: 'price-summary',
      })
    }
    if (isBlank(category?.description)) {
      push('pricing', `${prefix} · Deskripsi`, `Deskripsi penawaran pada ${prefix} wajib diisi.`, {
        itemIndex: cIndex,
        tab: 'info',
        fieldId: 'price-desc',
      })
    }

    const factors = Array.isArray(category?.factors) ? category.factors : []
    factors.forEach((factor, fIndex) => {
      const errors = validatePriceFactor(factor)
      const num = String(fIndex + 1).padStart(2, '0')
      Object.entries(errors).forEach(([field, message]) => {
        push('pricing', `${prefix} · Faktor ${num}`, `${message} (${prefix}, Faktor ${num})`, {
          itemIndex: cIndex,
          tab: 'factors',
          subItemIndex: fIndex,
          fieldId: FACTOR_FIELD_IDS[field],
        })
      })
    })
    const packages = Array.isArray(category?.packages) ? category.packages : []
    packages.forEach((pkg, pIndex) => {
      const errors = validatePricePackage(pkg)
      Object.entries(errors).forEach(([field, message]) => {
        push(
          'pricing',
          `${prefix} · Paket ${asString(pkg?.tier).trim() || `#${pIndex + 1}`}`,
          `${message} (${prefix}, Paket #${pIndex + 1})`,
          {
            itemIndex: cIndex,
            tab: 'packages',
            subItemIndex: pIndex,
            fieldId: PKG_FIELD_IDS[field],
          },
        )
      })
    })
  })

  // 04 Contoh Portofolio
  const sampleSlugs = new Set<string>()
  workSamples.forEach((sample, sIndex) => {
    const prefix = `Portofolio "${asString(sample?.label).trim() || `#${sIndex + 1}`}"`
    const slug = asString(sample?.slug).trim()
    if (isBlank(sample?.src)) {
      push('samples', `${prefix} · Sampul`, `Foto sampul utama pada ${prefix} wajib diisi.`, {
        itemIndex: sIndex,
        tab: 'info',
        fieldId: 'sample-cover',
      })
    }
    if (isBlank(sample?.label)) {
      push('samples', `${prefix} · Nama menu`, `Nama di menu pada kategori #${sIndex + 1} wajib diisi.`, {
        itemIndex: sIndex,
        tab: 'info',
        fieldId: 'sample-label',
      })
    }
    if (isBlank(sample?.title)) {
      push('samples', `${prefix} · Judul`, `Judul halaman pada ${prefix} wajib diisi.`, {
        itemIndex: sIndex,
        tab: 'info',
        fieldId: 'sample-title',
      })
    }
    if (!slug) {
      push('samples', `${prefix} · Slug`, `Slug URL pada ${prefix} wajib diisi.`, {
        itemIndex: sIndex,
        tab: 'info',
        fieldId: 'sample-slug',
      })
    } else if (slug.includes('/')) {
      push('samples', `${prefix} · Slug`, `Slug URL pada ${prefix} tidak boleh mengandung "/".`, {
        itemIndex: sIndex,
        tab: 'info',
        fieldId: 'sample-slug',
      })
    } else if (sampleSlugs.has(slug)) {
      push('samples', `${prefix} · Slug`, `Terdapat duplikat slug Contoh Portofolio "${slug}".`, {
        itemIndex: sIndex,
        tab: 'info',
        fieldId: 'sample-slug',
      })
    } else {
      sampleSlugs.add(slug)
    }
    if (isBlank(sample?.description)) {
      push('samples', `${prefix} · Ringkasan`, `Ringkasan halaman pada ${prefix} wajib diisi.`, {
        itemIndex: sIndex,
        tab: 'info',
        fieldId: 'sample-desc',
      })
    }
    if (isBlank(sample?.alt)) {
      push('samples', `${prefix} · Alt sampul`, `Alt teks sampul utama pada ${prefix} wajib diisi.`, {
        itemIndex: sIndex,
        tab: 'info',
        fieldId: 'sample-alt',
      })
    }
    if (isBlank(sample?.context)) {
      push('samples', `${prefix} · Konteks`, `Konteks pendekatan visual pada ${prefix} wajib diisi.`, {
        itemIndex: sIndex,
        tab: 'info',
        fieldId: 'sample-context',
      })
    }

    const details = Array.isArray(sample?.details) ? sample.details : []
    details.forEach((detail, dIndex) => {
      const errors = validateSampleDetail(detail)
      const num = String(dIndex + 1).padStart(2, '0')
      Object.entries(errors).forEach(([field, message]) => {
        push('samples', `${prefix} · Elemen ${num}`, `${message} (${prefix}, Elemen ${num})`, {
          itemIndex: sIndex,
          tab: 'approach',
          subItemIndex: dIndex,
          fieldId: DETAIL_FIELD_IDS[field],
        })
      })
    })
    const gallery = Array.isArray(sample?.gallery) ? sample.gallery : []
    gallery.forEach((photo, gIndex) => {
      const errors = validateSampleGalleryPhoto(photo)
      const num = String(gIndex + 1).padStart(2, '0')
      Object.entries(errors).forEach(([field, message]) => {
        push('samples', `${prefix} · Galeri ${num}`, `${message} (${prefix}, Galeri ${num})`, {
          itemIndex: sIndex,
          tab: 'gallery',
          subItemIndex: gIndex,
          fieldId: PHOTO_FIELD_IDS[field],
        })
      })
    })
  })

  // 05 Galeri Instagram
  socialGallery.forEach((post, index) => {
    const errors = validateSocialPost(post, socialGallery, index)
    Object.entries(errors).forEach(([field, message]) => {
      push('social', `Instagram #${index + 1}`, message, {
        itemIndex: index,
        fieldId: SOCIAL_FIELD_IDS[field],
      })
    })
  })

  // 06 Kontak & Lokasi
  const waDigits = asString(contact.whatsappNumber).replace(/[^\d]/g, '')
  if (waDigits.length < 8) {
    push(
      'contact',
      'Nomor WhatsApp',
      'Nomor WhatsApp studio wajib diisi dengan nomor yang valid (minimal 8 digit).',
      { fieldId: 'contact-wa' },
    )
  }
  if (isBlank(contact.instagramHandle)) {
    push('contact', 'Handle Instagram', 'Handle Instagram wajib diisi.', {
      fieldId: 'contact-ig-handle',
    })
  }
  if (isBlank(contact.instagramUrl) || !isValidHttpUrl(contact.instagramUrl)) {
    push(
      'contact',
      'URL Instagram',
      'URL Profil Instagram wajib diisi dengan tautan http:// atau https:// yang valid.',
      { fieldId: 'contact-ig-url' },
    )
  }
  if (isBlank(contact.locationLabel)) {
    push('contact', 'Lokasi Studio', 'Label wilayah studio di bagian kolaborasi wajib diisi.', {
      fieldId: 'contact-location',
    })
  }

  return issues
}

export function normalizeCmsContentForSave(content: CmsContent): CmsContent {
  const hero = content.hero ?? ({} as CmsContent['hero'])
  const about = content.about ?? ({} as CmsContent['about'])
  const ctaBand = content.ctaBand ?? ({} as CmsContent['ctaBand'])
  const contact = content.contact ?? ({} as CmsContent['contact'])
  const works = Array.isArray(content.works) ? content.works : []
  const services = Array.isArray(content.services) ? content.services : []
  const priceCategories = Array.isArray(content.priceCategories) ? content.priceCategories : []
  const workSamples = Array.isArray(content.workSamples) ? content.workSamples : []
  const socialGallery = Array.isArray(content.socialGallery) ? content.socialGallery : []

  return {
    ...content,
    hero: {
      ...hero,
      eyebrow: asString(hero.eyebrow),
      titleLead: asString(hero.titleLead).trimEnd(),
      titleAccent: asString(hero.titleAccent),
      titleTail: asString(hero.titleTail),
      description: asString(hero.description),
      primaryCtaLabel: asString(hero.primaryCtaLabel),
      backgroundImage: asString(hero.backgroundImage).trim(),
      marqueeItems: Array.isArray(hero.marqueeItems) ? hero.marqueeItems.map(item => asString(item)) : [],
    },
    about: {
      ...about,
      eyebrow: asString(about.eyebrow),
      titleLineOne: asString(about.titleLineOne),
      titleLineTwo: asString(about.titleLineTwo),
      intro: asString(about.intro),
      principles: Array.isArray(about.principles)
        ? about.principles.map(principle => ({
            title: asString(principle?.title),
            description: asString(principle?.description),
          }))
        : [],
    },
    ctaBand: {
      ...ctaBand,
      eyebrow: asString(ctaBand.eyebrow),
      headingPrefix: asString(ctaBand.headingPrefix).trimEnd(),
      headingEmphasis: asString(ctaBand.headingEmphasis),
      description: asString(ctaBand.description),
      buttonLabel: asString(ctaBand.buttonLabel),
      backgroundImage: asString(ctaBand.backgroundImage).trim(),
    },
    contact: {
      ...contact,
      whatsappNumber: asString(contact.whatsappNumber).trim(),
      instagramHandle: asString(contact.instagramHandle).trim(),
      instagramUrl: asString(contact.instagramUrl).trim(),
      locationLabel: asString(contact.locationLabel).trim(),
      logoUrl: asString(contact.logoUrl).trim() || DEFAULT_BRAND_LOGO_URL,
    },
    works: works.map((work, idx) => ({
      ...work,
      id: asString(work?.id).trim(),
      num: String(idx + 1).padStart(2, '0'),
    })),
    services: services.map(service => ({
      ...service,
      slug: asString(service?.slug).trim(),
      scope: Array.isArray(service?.scope) ? service.scope.map(item => asString(item).trim()) : [],
      timeline: Array.isArray(service?.timeline) ? service.timeline : [],
    })),
    priceCategories: priceCategories.map(category => ({
      ...category,
      slug: asString(category?.slug).trim(),
      factors: Array.isArray(category?.factors) ? category.factors : [],
      facts: Array.isArray(category?.facts) ? category.facts : [],
      packages: Array.isArray(category?.packages)
        ? category.packages.map(pkg => ({
            ...pkg,
            price: asString(pkg?.price).trim() ? asString(pkg.price).trim() : undefined,
            priceNote: asString(pkg?.priceNote).trim() ? asString(pkg.priceNote).trim() : undefined,
            badge: asString(pkg?.badge).trim() ? asString(pkg.badge).trim() : undefined,
            features: cleanNonEmptyLines(pkg?.features),
          }))
        : [],
    })),
    workSamples: workSamples.map(sample => ({
      ...sample,
      slug: asString(sample?.slug).trim(),
      details: Array.isArray(sample?.details)
        ? sample.details.map(detail => ({
            ...detail,
            tags: cleanNonEmptyLines(detail?.tags),
          }))
        : [],
      facts: Array.isArray(sample?.facts) ? sample.facts : [],
      gallery: Array.isArray(sample?.gallery) ? sample.gallery : [],
    })),
    socialGallery: socialGallery.map(post => ({
      ...post,
      shortcode: asString(post?.shortcode).trim(),
      video: asString(post?.video).trim() ? asString(post.video).trim() : undefined,
    })),
  }
}

/**
 * Compares two CMS payloads regardless of object key ordering or omitted vs undefined optional fields.
 */
function canonicalEqualsStrictEmpty(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') {
    return false
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false
    return a.every((item, idx) => canonicalEqualsStrictEmpty(item, b[idx]))
  }

  const objA = a as Record<string, unknown>
  const objB = b as Record<string, unknown>
  const keysA = Object.keys(objA).filter(key => objA[key] !== undefined)
  const keysB = Object.keys(objB).filter(key => objB[key] !== undefined)
  if (keysA.length !== keysB.length) return false

  return keysA.every(key => {
    if (!Object.prototype.hasOwnProperty.call(objB, key)) return false
    return canonicalEqualsStrictEmpty(objA[key], objB[key])
  })
}

export function areCmsContentsEqual(a: CmsContent | null, b: CmsContent | null): boolean {
  if (a === b) return true
  if (!a || !b) return false
  return canonicalEqualsStrictEmpty(a, b)
}
