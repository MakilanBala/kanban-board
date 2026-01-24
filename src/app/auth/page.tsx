'use client'

import { useSignInEmailPassword, useAuthenticationStatus } from '@nhost/react'
import { useEffect, useState } from 'react'

export default function SignInPage() {
  const { isAuthenticated, isLoading } = useAuthenticationStatus()
  const { signInEmailPassword, isLoading: signingIn, error } = useSignInEmailPassword()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Keep server and initial client render identical
  if (!mounted) return <p>Checking auth…</p>

  if (isLoading) return <p>Checking auth…</p>
  if (isAuthenticated) return <p>Signed in ✅</p>

  return (
    <form
      className="p-6 flex flex-col gap-3 max-w-sm"
      onSubmit={async (e) => {
        e.preventDefault()
        await signInEmailPassword(email, password)
      }}
    >
      <input
        className="border p-2"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <input
        className="border p-2"
        placeholder="Password"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <button className="border p-2" disabled={signingIn}>
        {signingIn ? 'Signing in…' : 'Sign in'}
      </button>
      {error && <p className="text-red-600">{error.message}</p>}
    </form>
  )
}

