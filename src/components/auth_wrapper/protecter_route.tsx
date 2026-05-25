'use client'

import { PropsWithChildren, useEffect } from 'react'
import { useAuthenticationStatus } from '@nhost/react'
import { useRouter } from 'next/navigation'


type ProtectedRouteProps = PropsWithChildren<{
  redirectTo?: string
}>

export function ProtectedRoute({children, redirectTo = '/'}: ProtectedRouteProps) {
  const { isAuthenticated, isLoading } = useAuthenticationStatus()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace(redirectTo)
    }
  }, [isAuthenticated, isLoading, router, redirectTo])


  if (isLoading) {
    return null
  }

  if (!isAuthenticated) {
    return null
  }
  return <>{children}</>
}
