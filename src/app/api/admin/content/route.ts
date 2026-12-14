import { revalidatePath } from 'next/cache'
import { NextResponse } from 'next/server'
import { getAdminLoginName, isAdminAuthenticated } from '../../../../lib/admin-auth'
import {
  CmsAdminAuthError,
  CmsValidationError,
  listPublicMediaAssetsWithStatus,
  readCmsContent,
  resetCmsContent,
  writeCmsContent,
} from '../../../../lib/cms-store'
import type { CmsContent } from '../../../../lib/cms-types'
import { getSupabaseAdminConfigStatus } from '../../../../lib/supabase/config'

function revalidateSiteRoutes() {
  revalidatePath('/', 'layout')
  revalidatePath('/')
  revalidatePath('/harga')
  revalidatePath('/layanan/[slug]', 'page')
  revalidatePath('/harga/[slug]', 'page')
  revalidatePath('/contoh-foto-video/[slug]', 'page')
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Sesi admin belum aktif.' }, { status: 401 })
  }

  try {
    const [content, mediaResult] = await Promise.all([
      readCmsContent({ strict: true }),
      listPublicMediaAssetsWithStatus(),
    ])

    return NextResponse.json({
      adminName: getAdminLoginName(),
      content,
      assets: mediaResult.assets,
      adminWriteWarning: mediaResult.adminWriteWarning,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal memuat konten CMS dari Supabase.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function PUT(request: Request) {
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
    let body: { content?: CmsContent }
    try {
      body = (await request.json()) as { content?: CmsContent }
    } catch {
      return NextResponse.json({ error: 'Format JSON tidak valid.' }, { status: 400 })
    }

    if (!body?.content || typeof body.content !== 'object' || Array.isArray(body.content)) {
      return NextResponse.json({ error: 'Format data konten tidak valid.' }, { status: 400 })
    }

    const saved = await writeCmsContent(body.content)
    revalidateSiteRoutes()
    return NextResponse.json({ ok: true, content: saved })
  } catch (error) {
    if (error instanceof CmsValidationError) {
      return NextResponse.json({ error: error.message, issues: error.issues }, { status: 422 })
    }
    if (error instanceof CmsAdminAuthError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    const message = error instanceof Error ? error.message : 'Gagal menyimpan perubahan konten ke Supabase.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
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
    const body = (await request.json()) as { action?: string }
    if (body.action !== 'reset') {
      return NextResponse.json({ error: 'Aksi tidak dikenali.' }, { status: 400 })
    }

    const reset = await resetCmsContent()
    revalidateSiteRoutes()
    return NextResponse.json({ ok: true, content: reset })
  } catch (error) {
    if (error instanceof CmsAdminAuthError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    const message = error instanceof Error ? error.message : 'Gagal mengatur ulang konten ke data awal.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
