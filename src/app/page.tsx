'use client'

import { useSignUpEmailPassword, useSignInEmailPassword, useAuthenticationStatus } from '@nhost/react'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

import { Button } from "@/components/ui/button"
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"


export default function Home() {
  const router = useRouter()
  const { isAuthenticated} = useAuthenticationStatus()
  const { signInEmailPassword, isLoading: signingIn, error: loginError } = useSignInEmailPassword()
  const { signUpEmailPassword, isLoading: signingUp, error: signUpError } = useSignUpEmailPassword()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  
  const [loginErrorMessage, setLoginError] = useState<string | null>(null)
  const [signUpErrorMessage, setSignUpError] = useState<string | null>(null)

  type SignInResult = Awaited<ReturnType<typeof signInEmailPassword>>
  type SignUpResult = Awaited<ReturnType<typeof signUpEmailPassword>>

  // Redirect authenticated users
  useEffect(() => {
    if (isAuthenticated) {
      router.push('/boards')
    }
  }, [isAuthenticated, router])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoginError(null)
    setSignUpError(null)
    try {
      const result: SignInResult = await signInEmailPassword(email, password)
      if (result?.isSuccess || isAuthenticated) {
        router.push('/boards')
        return
      }
      const msg = result?.error?.message ?? loginError?.message ?? 'Invalid email or password'
      setLoginError(msg)
    } catch (err) {
      console.error('Sign in failed', err)
      setLoginError('Sign in failed. Please try again.')
    }
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault()
    setSignUpError(null)
    setLoginError(null)
    try {
      const result: SignUpResult = await signUpEmailPassword(email, password)
      if (result?.isSuccess) {
        router.push('/boards')
        return
      }
      const msg = result?.error?.message ?? signUpError?.message ?? 'Sign up failed'
      setSignUpError(msg)
    } catch (err) {
      console.error('Sign up failed', err)
      setSignUpError('Sign up failed. Please try again.')
    }
  }

  // Show nothing while redirecting to avoid flash of content
  if (isAuthenticated) {
    return null
  }

  return (
    <>
      <div className="pt-40 text-center px-12">
        <h1 className="text-6xl font-bold text-white pb-20">Kanban Board</h1>

        <form onSubmit={handleSubmit}>
          <FieldGroup className="max-w-md mx-auto gap-6">
            <Field className="text-zinc-100">
              <FieldLabel htmlFor="fieldgroup-email">Email</FieldLabel>
              <Input 
                className="bg-zinc-800 text-white placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 selection:bg-indigo-500 selection:text-white"
                onChange={(e) => setEmail(e.target.value)}
                id="fieldgroup-email"
                type="email"
                value={email}
                placeholder="name@example.com"
              />
            </Field>
            <Field className="text-zinc-100">
              <FieldLabel htmlFor="fieldgroup-name">Password</FieldLabel>
              <Input 
                className="bg-zinc-800 text-white placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 selection:bg-indigo-500 selection:text-white"
                onChange={(e) => setPassword(e.target.value)}
                id="fieldgroup-name"
                type="password"
                value={password}
                placeholder="Enter Password"
              />
            </Field>
            <Field orientation="horizontal">
              <Button type="button" variant="default" className="border-zinc-100 border-2 hover:bg-zinc-700" disabled={signingUp} onClick={handleSignUp}>
                {signingUp ? 'Signing up…' : 'Sign Up'}
              </Button>
              <Button type="submit" variant="outline" className="hover:bg-zinc-300" disabled={signingIn}>
                {signingIn ? 'Signing in…' : 'Log In'}
              </Button>
            </Field>
            {loginErrorMessage && <p className="text-red-500">{loginErrorMessage}</p>}
            {signUpErrorMessage && <p className="text-red-500">{signUpErrorMessage}</p>}
          </FieldGroup>
        </form>
      </div>
    </>
  )
}
