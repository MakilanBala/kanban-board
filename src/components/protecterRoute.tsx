'use client'

import { PropsWithChildren, useEffect, useState } from 'react'
import { useAuthenticationStatus } from '@nhost/react'
import { useRouter } from 'next/navigation'


type ProtectedRouteProps = PropsWithChildren<{
  redirectTo?: string
}>

export function ProtectedRoute({children, redirectTo = '/'}: ProtectedRouteProps) {
  const { isAuthenticated, isLoading } = useAuthenticationStatus()
  const router = useRouter()
  const [mounted, setMounted] = useState(false)

  // Mark when we're on the client
  useEffect(() => {
    setMounted(true)
  }, [])

  // Redirect AFTER mount & auth resolution
  useEffect(() => {
    if (mounted && !isLoading && !isAuthenticated) {
      router.replace(redirectTo)
    }
  }, [mounted, isAuthenticated, isLoading, router, redirectTo])


  if (!mounted || isLoading) {
    return null
  }

  if (!isAuthenticated) {
    return null
  }
  return <>{children}</>
}
