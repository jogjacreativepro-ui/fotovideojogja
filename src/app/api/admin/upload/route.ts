import path from 'node:path'
import { NextResponse } from 'next/server'
import { isAdminAuthenticated } from '../../../../lib/admin-auth'
import {
  CmsAdminAuthError,
  CmsMediaDeleteError,
  deleteSupabaseStorageAsset,
  listPublicMediaAssets,
  resolveStudioStorageObjectPath,
  STUDIO_MEDIA_BUCKET,
} from '../../../../lib/cms-store'
import { createAdminSupabaseClient } from '../../../../lib/supabase/admin'
import { getSupabaseAdminConfigStatus } from '../../../../lib/supabase/config'

const EXTENSION_MIME_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
}

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024

function sanitizeSlug(raw: string): string {
  return (
    raw
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'media'
  )
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Sesi admin belum aktif.' }, { status: 401 })
  }

  const adminConfigStatus = getSupabaseAdminConfigStatus()
  if (!adminConfigStatus.ok) {
    return NextResponse.json(
      {
        error: adminConfigStatus.message,
      },
      { status: 503 },
    )
  }

  try {
    const formData = await request.formData()
    const file = formData.get('file')
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Pilih file foto atau video terlebih dahulu.' }, { status: 400 })
    }

    if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: 'Ukuran file harus lebih dari 0 dan maksimal 15 MB.' },
        { status: 400 },
      )
    }

    const ext = path.extname(file.name).toLowerCase()
    const contentType = EXTENSION_MIME_TYPES[ext]
    if (!contentType) {
      return NextResponse.json(
        { error: 'Format file tidak didukung. Gunakan PNG, JPG, WEBP, AVIF, MP4, atau WEBM.' },
        { status: 400 },
      )
    }

    const baseName = sanitizeSlug(path.basename(file.name, ext))
    const finalName = `${baseName}-${Date.now()}${ext}`
    const objectPath = `uploads/${finalName}`
    const buffer = Buffer.from(await file.arrayBuffer())

    const supabase = createAdminSupabaseClient()
    const { error: uploadError } = await supabase.storage
      .from(STUDIO_MEDIA_BUCKET)
      .upload(objectPath, buffer, {
        contentType,
        upsert: false,
      })

    if (uploadError) {
      const isAuthKeyError = /invalid api key|jwt|unauthorized/i.test(uploadError.message)
      return NextResponse.json(
        {
          error: isAuthKeyError
            ? `Gagal mengunggah ke Supabase Storage: ${uploadError.message}. Periksa SUPABASE_SERVICE_ROLE_KEY / SUPABASE_SECRET_KEY di file .env server.`
            : `Gagal mengunggah ke Supabase Storage: ${uploadError.message}`,
        },
        { status: isAuthKeyError ? 503 : 500 },
      )
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from(STUDIO_MEDIA_BUCKET).getPublicUrl(objectPath)

    const assets = await listPublicMediaAssets()
    return NextResponse.json({
      url: publicUrl,
      assets,
    })
  } catch (error) {
    const message = error instanceof Error && error.message ? error.message : 'Gagal mengunggah file media.'
    return NextResponse.json(
      { error: message },
      { status: 500 },
    )
  }
}

export async function DELETE(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Sesi admin belum aktif.' }, { status: 401 })
  }

  const adminConfigStatus = getSupabaseAdminConfigStatus()
  if (!adminConfigStatus.ok) {
    return NextResponse.json(
      {
        error: adminConfigStatus.message,
      },
      { status: 503 },
    )
  }

  try {
    let body: { url?: unknown; folder?: unknown; name?: unknown }
    try {
      body = (await request.json()) as { url?: unknown; folder?: unknown; name?: unknown }
    } catch {
      return NextResponse.json({ error: 'Format permintaan hapus media tidak valid.' }, { status: 400 })
    }

    const objectPath = resolveStudioStorageObjectPath(body ?? {})
    if (!objectPath) {
      return NextResponse.json(
        { error: 'Lokasi file media tidak valid atau tidak dapat dihapus.' },
        { status: 400 },
      )
    }

    const assets = await deleteSupabaseStorageAsset(objectPath)
    return NextResponse.json({ ok: true, assets })
  } catch (error) {
    if (error instanceof CmsMediaDeleteError) {
      return NextResponse.json({ error: error.message }, { status: error.status })
    }
    if (error instanceof CmsAdminAuthError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    const message = error instanceof Error && error.message ? error.message : 'Gagal menghapus file media.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
