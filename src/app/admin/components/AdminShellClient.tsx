'use client'

import { useState } from 'react'
import type { CmsContent, StudioMediaAsset } from '../../../lib/cms-types'
import AdminLogin from './AdminLogin'
import AdminWorkspace from './AdminWorkspace'

type AdminShellClientProps = {
  initiallyAuthenticated: boolean
  initialAdminName?: string | null
  initialContent: CmsContent | null
  initialAssets: StudioMediaAsset[]
  initialAdminWriteWarning?: string | null
}

export default function AdminShellClient({
  initiallyAuthenticated,
  initialAdminName = null,
  initialContent,
  initialAssets,
  initialAdminWriteWarning = null,
}: AdminShellClientProps) {
  const [authenticated, setAuthenticated] = useState(initiallyAuthenticated)
  const [adminName, setAdminName] = useState<string | null>(initialAdminName)
  const [useFreshFetch, setUseFreshFetch] = useState(false)

  if (!authenticated) {
    return (
      <AdminLogin
        onSuccess={loggedInName => {
          if (loggedInName) setAdminName(loggedInName)
          setAuthenticated(true)
        }}
      />
    )
  }

  return (
    <AdminWorkspace
      initialAdminName={adminName}
      initialContent={useFreshFetch ? null : initialContent}
      initialAssets={useFreshFetch ? [] : initialAssets}
      initialAdminWriteWarning={useFreshFetch ? null : initialAdminWriteWarning}
      onLoggedOut={() => {
        setUseFreshFetch(true)
        setAdminName(null)
        setAuthenticated(false)
      }}
    />
  )
}
