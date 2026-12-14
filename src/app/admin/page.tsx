import type { Metadata } from 'next'
import { getAdminLoginName, isAdminAuthenticated } from '../../lib/admin-auth'
import { listPublicMediaAssetsWithStatus, readCmsContent } from '../../lib/cms-store'
import AdminShellClient from './components/AdminShellClient'
import './admin.css'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Studio Admin | North Production',
  description: 'Panel pengelola isi konten website North Production.',
  robots: { index: false, follow: false },
}

export default async function AdminPage() {
  const authenticated = await isAdminAuthenticated()
  const initialAdminName = authenticated ? getAdminLoginName() : null
  let initialContent = null
  let initialAssets: Awaited<ReturnType<typeof listPublicMediaAssetsWithStatus>>['assets'] = []
  let initialAdminWriteWarning: string | null = null

  if (authenticated) {
    try {
      const [loadedContent, mediaResult] = await Promise.all([
        readCmsContent({ strict: true }),
        listPublicMediaAssetsWithStatus(),
      ])
      initialContent = loadedContent
      initialAssets = mediaResult.assets
      initialAdminWriteWarning = mediaResult.adminWriteWarning
    } catch {
      initialContent = null
      const fallbackMedia = await listPublicMediaAssetsWithStatus().catch(() => ({
        assets: [],
        adminWriteWarning: null,
      }))
      initialAssets = fallbackMedia.assets
      initialAdminWriteWarning = fallbackMedia.adminWriteWarning
    }
  }

  return (
    <AdminShellClient
      initiallyAuthenticated={authenticated}
      initialAdminName={initialAdminName}
      initialContent={initialContent}
      initialAssets={initialAssets}
      initialAdminWriteWarning={initialAdminWriteWarning}
    />
  )
}
