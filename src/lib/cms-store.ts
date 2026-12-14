import fs from 'node:fs/promises'
import path from 'node:path'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { WorkSample } from '../app/contoh-foto-video/samples'
import type { PriceCategory } from '../app/harga/packages'
import type { ProductionService } from '../app/layanan/services'
import { defaultCmsContent } from './cms-defaults'
import type {
  AboutContent,
  CmsContent,
  ContactSettings,
  CtaBandContent,
  HeroContent,
  SelectedWorkItem,
  SocialPostItem,
  StudioMediaAsset,
} from './cms-types'
import { createAdminSupabaseClient } from './supabase/admin'
import { getSupabaseAdminConfigStatus, hasSupabaseConfig } from './supabase/config'
import { STUDIO_MEDIA_BUCKET, STUDIO_MEDIA_FOLDERS, studioMediaUrl } from './supabase/media'
import { createPublicSupabaseClient } from './supabase/public'
import {
  collectCmsMediaUrls,
  normalizeCmsContentForSave,
  validateCmsContentPayload,
  type CmsValidationIssue,
} from './cms-validation'

export { STUDIO_MEDIA_BUCKET }
const PUBLIC_DIR = path.join(process.cwd(), 'public')

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.avif'])
const VIDEO_EXTENSIONS = new Set(['.mp4', '.webm'])

export class CmsValidationError extends Error {
  issues: CmsValidationIssue[]

  constructor(message: string, issues: CmsValidationIssue[] = []) {
    super(message)
    this.name = 'CmsValidationError'
    this.issues = issues
  }
}

export class CmsAdminAuthError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CmsAdminAuthError'
  }
}

export class CmsMediaDeleteError extends Error {
  status: number

  constructor(message: string, status = 400) {
    super(message)
    this.name = 'CmsMediaDeleteError'
    this.status = status
  }
}

function throwSupabaseWriteError(prefix: string, error: { message: string }): never {
  if (/invalid api key|jwt|unauthorized/i.test(error.message)) {
    throw new CmsAdminAuthError(
      `${prefix}: ${error.message}. Periksa SUPABASE_SERVICE_ROLE_KEY atau SUPABASE_SECRET_KEY pada file .env server dan pastikan nilainya sesuai dengan Supabase Dashboard > Project Settings > API Keys.`,
    )
  }
  throw new Error(`${prefix}: ${error.message}`)
}

function cloneDefaults(): CmsContent {
  return JSON.parse(JSON.stringify(defaultCmsContent)) as CmsContent
}

function validateCmsContent(content: CmsContent): CmsContent {
  const safeContent: CmsContent = {
    ...content,
    works: Array.isArray(content.works) ? content.works : [],
    services: Array.isArray(content.services) ? content.services : [],
    priceCategories: Array.isArray(content.priceCategories) ? content.priceCategories : [],
    workSamples: Array.isArray(content.workSamples) ? content.workSamples : [],
    socialGallery: Array.isArray(content.socialGallery) ? content.socialGallery : [],
  }
  const normalized = normalizeCmsContentForSave(safeContent)
  const issues = validateCmsContentPayload(normalized)
  if (issues.length > 0) {
    throw new CmsValidationError(issues[0].message, issues)
  }
  return normalized
}

export async function readCmsContent(options?: { strict?: boolean }): Promise<CmsContent> {
  const strict = Boolean(options?.strict)

  if (!hasSupabaseConfig()) {
    if (strict) {
      throw new Error('Konfigurasi Supabase belum tersedia di environment server.')
    }
    return cloneDefaults()
  }

  try {
    const supabase = createPublicSupabaseClient()

    const [
      settingsRes,
      worksRes,
      servicesRes,
      pricesRes,
      samplesRes,
      socialRes,
    ] = await Promise.all([
      supabase
        .from('site_settings')
        .select('contact, hero, about, cta_band, updated_at')
        .eq('id', 1)
        .maybeSingle(),
      supabase
        .from('works')
        .select('item_key, num, type, title, src, alt')
        .order('sort_order', { ascending: true })
        .order('id', { ascending: true }),
      supabase
        .from('services')
        .select('slug, name, eyebrow, summary, detail_title, description, cta_title, scope, timeline, image, image_alt')
        .order('sort_order', { ascending: true })
        .order('id', { ascending: true }),
      supabase
        .from('price_categories')
        .select('slug, name, eyebrow, summary, description, factors, facts, packages, image, image_alt')
        .order('sort_order', { ascending: true })
        .order('id', { ascending: true }),
      supabase
        .from('work_samples')
        .select('slug, label, title, description, context, details, facts, gallery, src, alt')
        .order('sort_order', { ascending: true })
        .order('id', { ascending: true }),
      supabase
        .from('social_gallery')
        .select('shortcode, image, video, alt, caption')
        .order('sort_order', { ascending: true })
        .order('id', { ascending: true }),
    ])

    const queryError =
      settingsRes.error ??
      worksRes.error ??
      servicesRes.error ??
      pricesRes.error ??
      samplesRes.error ??
      socialRes.error

    if (queryError) {
      throw new Error(queryError.message)
    }

    const base = cloneDefaults()
    if (!settingsRes.data) {
      return base
    }

    const contact = (settingsRes.data.contact ?? {}) as Partial<ContactSettings>
    const hero = (settingsRes.data.hero ?? {}) as Partial<HeroContent>
    const about = (settingsRes.data.about ?? {}) as Partial<AboutContent>
    const ctaBand = (settingsRes.data.cta_band ?? {}) as Partial<CtaBandContent>

    const works: SelectedWorkItem[] = (worksRes.data ?? []).map(row => ({
      id: row.item_key,
      num: row.num,
      type: row.type,
      title: row.title,
      src: row.src,
      alt: row.alt,
    }))

    const services: ProductionService[] = (servicesRes.data ?? []).map(row => ({
      slug: row.slug,
      name: row.name,
      eyebrow: row.eyebrow,
      summary: row.summary,
      detailTitle: row.detail_title,
      description: row.description,
      ctaTitle: row.cta_title,
      scope: Array.isArray(row.scope) ? (row.scope as string[]) : [],
      timeline: Array.isArray(row.timeline) ? (row.timeline as ProductionService['timeline']) : [],
      image: row.image,
      imageAlt: row.image_alt,
    }))

    const priceCategories: PriceCategory[] = (pricesRes.data ?? []).map(row => ({
      slug: row.slug,
      name: row.name,
      eyebrow: row.eyebrow,
      summary: row.summary,
      description: row.description,
      factors: Array.isArray(row.factors) ? (row.factors as PriceCategory['factors']) : [],
      facts: Array.isArray(row.facts) ? (row.facts as PriceCategory['facts']) : [],
      packages: Array.isArray(row.packages) ? (row.packages as PriceCategory['packages']) : [],
      image: row.image,
      imageAlt: row.image_alt,
    }))

    const workSamples: WorkSample[] = (samplesRes.data ?? []).map(row => ({
      slug: row.slug,
      label: row.label,
      title: row.title,
      description: row.description,
      context: row.context,
      details: Array.isArray(row.details) ? (row.details as WorkSample['details']) : [],
      facts: Array.isArray(row.facts) ? (row.facts as WorkSample['facts']) : [],
      gallery: Array.isArray(row.gallery) ? (row.gallery as WorkSample['gallery']) : [],
      src: row.src,
      alt: row.alt,
    }))

    const socialGallery: SocialPostItem[] = (socialRes.data ?? []).map(row => ({
      shortcode: row.shortcode,
      image: row.image,
      ...(row.video ? { video: row.video } : {}),
      alt: row.alt,
      caption: row.caption,
    }))

    const mergedHero = { ...base.hero, ...hero }
    const mergedCtaBand = { ...base.ctaBand, ...ctaBand }

    return {
      updatedAt: typeof settingsRes.data.updated_at === 'string' ? settingsRes.data.updated_at : base.updatedAt,
      contact: {
        ...base.contact,
        ...contact,
        locationLabel: contact.locationLabel?.trim() ? contact.locationLabel : base.contact.locationLabel,
        logoUrl: contact.logoUrl?.trim() ? contact.logoUrl : base.contact.logoUrl,
      },
      hero: {
        ...mergedHero,
        titleLead: mergedHero.titleLead.trimEnd(),
        backgroundImage: mergedHero.backgroundImage?.trim()
          ? mergedHero.backgroundImage
          : base.hero.backgroundImage,
      },
      about: { ...base.about, ...about },
      ctaBand: {
        ...mergedCtaBand,
        headingPrefix: mergedCtaBand.headingPrefix.trimEnd(),
        backgroundImage: mergedCtaBand.backgroundImage?.trim()
          ? mergedCtaBand.backgroundImage
          : base.ctaBand.backgroundImage,
      },
      works,
      services,
      priceCategories,
      workSamples,
      socialGallery,
    }
  } catch (error) {
    if (strict) {
      throw error
    }
    console.error('Gagal membaca konten CMS dari Supabase, menggunakan data bawaan:', error)
    return cloneDefaults()
  }
}

async function syncListTable(
  supabase: SupabaseClient,
  table: string,
  keyColumn: string,
  rows: Record<string, unknown>[],
) {
  const { data: existingRows, error: fetchError } = await supabase
    .from(table)
    .select(`id, ${keyColumn}`)

  if (fetchError) {
    throwSupabaseWriteError(`Gagal membaca tabel ${table}`, fetchError)
  }

  const incomingKeys = new Set(rows.map(row => String(row[keyColumn])))
  const existing = (existingRows ?? []) as unknown as Array<Record<string, unknown>>
  const removedIds = existing
    .filter(row => !incomingKeys.has(String(row[keyColumn])))
    .map(row => Number(row.id))

  if (removedIds.length > 0) {
    const { error: deleteError } = await supabase
      .from(table)
      .delete()
      .in('id', removedIds)

    if (deleteError) {
      throwSupabaseWriteError(`Gagal menghapus data lama di ${table}`, deleteError)
    }
  }

  if (rows.length > 0) {
    const { error: upsertError } = await supabase
      .from(table)
      .upsert(rows, { onConflict: keyColumn })

    if (upsertError) {
      throwSupabaseWriteError(`Gagal menyimpan data di ${table}`, upsertError)
    }
  }
}

export async function writeCmsContent(content: CmsContent): Promise<CmsContent> {
  const validated = validateCmsContent(content)
  const supabase = createAdminSupabaseClient()
  const now = new Date().toISOString()

  const { error: settingsError } = await supabase
    .from('site_settings')
    .upsert(
      {
        id: 1,
        contact: validated.contact,
        hero: validated.hero,
        about: validated.about,
        cta_band: validated.ctaBand,
        updated_at: now,
      },
      { onConflict: 'id' },
    )

  if (settingsError) {
    throwSupabaseWriteError('Gagal menyimpan pengaturan situs', settingsError)
  }

  await syncListTable(
    supabase,
    'works',
    'item_key',
    validated.works.map((item, idx) => ({
      item_key: item.id.trim(),
      num: item.num,
      type: item.type,
      title: item.title,
      src: item.src,
      alt: item.alt,
      sort_order: idx,
      updated_at: now,
    })),
  )

  await syncListTable(
    supabase,
    'services',
    'slug',
    validated.services.map((item, idx) => ({
      slug: item.slug.trim(),
      name: item.name,
      eyebrow: item.eyebrow,
      summary: item.summary,
      detail_title: item.detailTitle,
      description: item.description,
      cta_title: item.ctaTitle,
      scope: item.scope,
      timeline: item.timeline,
      image: item.image,
      image_alt: item.imageAlt,
      sort_order: idx,
      updated_at: now,
    })),
  )

  await syncListTable(
    supabase,
    'price_categories',
    'slug',
    validated.priceCategories.map((item, idx) => ({
      slug: item.slug.trim(),
      name: item.name,
      eyebrow: item.eyebrow,
      summary: item.summary,
      description: item.description,
      factors: item.factors,
      facts: item.facts,
      packages: item.packages,
      image: item.image,
      image_alt: item.imageAlt,
      sort_order: idx,
      updated_at: now,
    })),
  )

  await syncListTable(
    supabase,
    'work_samples',
    'slug',
    validated.workSamples.map((item, idx) => ({
      slug: item.slug.trim(),
      label: item.label,
      title: item.title,
      description: item.description,
      context: item.context,
      details: item.details,
      facts: item.facts,
      gallery: item.gallery,
      src: item.src,
      alt: item.alt,
      sort_order: idx,
      updated_at: now,
    })),
  )

  await syncListTable(
    supabase,
    'social_gallery',
    'shortcode',
    validated.socialGallery.map((item, idx) => ({
      shortcode: item.shortcode.trim(),
      image: item.image,
      video: item.video ? item.video : null,
      alt: item.alt,
      caption: item.caption,
      sort_order: idx,
      updated_at: now,
    })),
  )

  return {
    ...validated,
    updatedAt: now,
  }
}

export async function resetCmsContent(): Promise<CmsContent> {
  return writeCmsContent(cloneDefaults())
}

const PROTECTED_DEFAULT_MEDIA_URLS = collectCmsMediaUrls(defaultCmsContent)

export function isProtectedStudioAssetUrl(url: string): boolean {
  return PROTECTED_DEFAULT_MEDIA_URLS.has(url.trim())
}

export function resolveStudioStorageObjectPath(input: {
  url?: unknown
  folder?: unknown
  name?: unknown
}): string | null {
  let rawPath = ''
  if (typeof input.folder === 'string' && typeof input.name === 'string') {
    rawPath = `${input.folder.trim()}/${input.name.trim()}`
  } else if (typeof input.url === 'string') {
    const marker = `/storage/v1/object/public/${STUDIO_MEDIA_BUCKET}/`
    const idx = input.url.indexOf(marker)
    if (idx === -1) return null
    const tail = input.url.slice(idx + marker.length).split('?')[0].split('#')[0]
    try {
      rawPath = decodeURIComponent(tail)
    } catch {
      return null
    }
  }

  const normalized = rawPath.replace(/^\/+/, '').trim()
  const parts = normalized.split('/')
  if (parts.length !== 2) return null

  const [folder, fileName] = parts
  if (!(STUDIO_MEDIA_FOLDERS as readonly string[]).includes(folder)) return null
  if (!fileName || fileName.startsWith('.') || fileName.includes('..') || fileName.includes('\\')) {
    return null
  }

  const ext = path.extname(fileName).toLowerCase()
  if (!IMAGE_EXTENSIONS.has(ext) && !VIDEO_EXTENSIONS.has(ext)) {
    return null
  }

  return `${folder}/${fileName}`
}

async function listLocalStaticAssets(): Promise<StudioMediaAsset[]> {
  const assets: StudioMediaAsset[] = []

  async function walk(currentDir: string, relativePrefix: string) {
    try {
      const entries = await fs.readdir(currentDir, { withFileTypes: true })
      for (const entry of entries) {
        const fullPath = path.join(currentDir, entry.name)
        const relPath = relativePrefix ? `${relativePrefix}/${entry.name}` : entry.name
        if (entry.isDirectory()) {
          await walk(fullPath, relPath)
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name).toLowerCase()
          const isImage = IMAGE_EXTENSIONS.has(ext)
          const isVideo = VIDEO_EXTENSIONS.has(ext)
          if (!isImage && !isVideo) continue
          assets.push({
            url: `/${relPath.replace(/\\/g, '/')}`,
            name: entry.name,
            folder: relativePrefix || 'root',
            kind: isVideo ? 'video' : 'image',
            source: 'local',
            deletable: false,
          })
        }
      }
    } catch {
      // Ignore unreadable directories so partial media scans still succeed.
    }
  }

  await walk(PUBLIC_DIR, '')
  return assets.sort((a, b) => a.url.localeCompare(b.url))
}

async function listSupabaseStorageAssetsWithStatus(): Promise<{
  assets: StudioMediaAsset[]
  adminWriteWarning: string | null
}> {
  const adminStatus = getSupabaseAdminConfigStatus()
  if (!adminStatus.ok) {
    return { assets: [], adminWriteWarning: adminStatus.message }
  }

  try {
    const supabase = createAdminSupabaseClient()
    const folderResults = await Promise.all(
      STUDIO_MEDIA_FOLDERS.map(async folder => {
        const { data, error } = await supabase.storage
          .from(STUDIO_MEDIA_BUCKET)
          .list(folder, {
            limit: 200,
            sortBy: { column: 'created_at', order: 'desc' },
          })
        return { folder, data, error }
      }),
    )

    const authError = folderResults.find(
      res => res.error && /invalid api key|jwt|unauthorized/i.test(res.error.message),
    )?.error

    if (authError) {
      return {
        assets: [],
        adminWriteWarning:
          'Kunci admin Supabase (SUPABASE_SERVICE_ROLE_KEY / SUPABASE_SECRET_KEY) di server ditolak oleh Supabase (Invalid API key). Perubahan tidak akan tersimpan sampai kunci di file .env server diperbarui.',
      }
    }

    const uploaded: StudioMediaAsset[] = []
    const seenUrls = new Set<string>()
    for (const { folder, data } of folderResults) {
      if (!data) continue
      for (const item of data) {
        if (!item.name || item.name.startsWith('.')) continue
        const ext = path.extname(item.name).toLowerCase()
        const isImage = IMAGE_EXTENSIONS.has(ext)
        const isVideo = VIDEO_EXTENSIONS.has(ext)
        if (!isImage && !isVideo) continue

        const objectPath = `${folder}/${item.name}`
        const {
          data: { publicUrl },
        } = supabase.storage.from(STUDIO_MEDIA_BUCKET).getPublicUrl(objectPath)

        if (seenUrls.has(publicUrl)) continue
        seenUrls.add(publicUrl)

        const protectedAsset =
          isProtectedStudioAssetUrl(publicUrl) || isProtectedStudioAssetUrl(studioMediaUrl(objectPath))

        uploaded.push({
          url: publicUrl,
          name: item.name,
          folder,
          kind: isVideo ? 'video' : 'image',
          source: 'supabase',
          deletable: !protectedAsset,
        })
      }
    }

    return { assets: uploaded, adminWriteWarning: null }
  } catch {
    return { assets: [], adminWriteWarning: null }
  }
}

export async function deleteSupabaseStorageAsset(objectPath: string): Promise<StudioMediaAsset[]> {
  const supabase = createAdminSupabaseClient()
  const {
    data: { publicUrl },
  } = supabase.storage.from(STUDIO_MEDIA_BUCKET).getPublicUrl(objectPath)
  const canonicalUrl = studioMediaUrl(objectPath)

  if (isProtectedStudioAssetUrl(publicUrl) || isProtectedStudioAssetUrl(canonicalUrl)) {
    throw new CmsMediaDeleteError('Aset bawaan studio tidak dapat dihapus.', 409)
  }

  const savedContent = await readCmsContent({ strict: true })
  const usedUrls = collectCmsMediaUrls(savedContent)
  if (usedUrls.has(publicUrl) || usedUrls.has(canonicalUrl)) {
    throw new CmsMediaDeleteError(
      'File media masih digunakan di konten yang tersimpan. Ganti penggunaannya lalu simpan perubahan sebelum menghapus file.',
      409,
    )
  }

  const { data, error } = await supabase.storage.from(STUDIO_MEDIA_BUCKET).remove([objectPath])
  if (error) {
    if (/invalid api key|jwt|unauthorized/i.test(error.message)) {
      throw new CmsAdminAuthError(
        `Gagal menghapus dari Supabase Storage: ${error.message}. Periksa SUPABASE_SERVICE_ROLE_KEY / SUPABASE_SECRET_KEY di file .env server.`,
      )
    }
    throw new CmsMediaDeleteError(`Gagal menghapus file dari Supabase Storage: ${error.message}`, 500)
  }

  if (!data || data.length === 0) {
    throw new CmsMediaDeleteError('File media tidak ditemukan di Supabase Storage.', 404)
  }

  return listPublicMediaAssets()
}

export async function listPublicMediaAssetsWithStatus(): Promise<{
  assets: StudioMediaAsset[]
  adminWriteWarning: string | null
}> {
  const [storageResult, localAssets] = await Promise.all([
    listSupabaseStorageAssetsWithStatus(),
    listLocalStaticAssets(),
  ])
  return {
    assets: [...storageResult.assets, ...localAssets],
    adminWriteWarning: storageResult.adminWriteWarning,
  }
}

export async function listPublicMediaAssets(): Promise<StudioMediaAsset[]> {
  const { assets } = await listPublicMediaAssetsWithStatus()
  return assets
}
