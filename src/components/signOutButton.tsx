'use client'

import { useCallback, useState } from 'react'
import { useRouter } from 'next/navigation'
import { nhost } from '@/lib/nhost'
import { Button } from '@/components/ui/button'
import { useApolloClient } from '@apollo/client'

export default function SignOutButton() {
  const router = useRouter()
  const client = useApolloClient()
  const [loading, setLoading] = useState(false)

  const handleSignOut = useCallback(async () => {
    setLoading(true)
    try {
      await nhost.auth.signOut()

      if (client) {
        try {
          // stop polling/active watches first
          client.stop()
          // clear cache without forcing refetch of active queries
          await client.clearStore()
        } catch (cacheErr) {
          console.error('Error clearing Apollo cache', cacheErr)
          // do not rethrow — continue to navigate
        }
      } else {
        console.warn('No Apollo client available to clear cache')
      }
    } catch (err) {
      console.error('Error signing out', err)
    } finally {
      setLoading(false)
      // navigate after attempting cache clear
      router.push('/')
    }
  }, [client, router])

  return (
    <Button
      onClick={handleSignOut}
      className="px-3 py-1 text-sm border-gray-100 border-2 hover:bg-zinc-700"
      disabled={loading}
    >
      {loading ? 'Signing out…' : 'Sign out'}
    </Button>
  )
}