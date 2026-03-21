'use client'

import { useRouter } from 'next/navigation'
import { useAuthenticationStatus } from '@nhost/react'
import { gql, useQuery } from '@apollo/client'
import { ProtectedRoute } from '@/components/protecterRoute'


const BOARDS = gql`
  query Boards { boards { id name } }
`

function BoardsContent() {
  const router = useRouter()

  const { isAuthenticated, isLoading: authLoading } = useAuthenticationStatus()

  const { data, loading, error } = useQuery(BOARDS, {
    skip: authLoading || !isAuthenticated,
    fetchPolicy: 'cache-first',
    // optional: avoid throwing on partial errors
    errorPolicy: 'all',
  })

  if (authLoading) return null
  if (!isAuthenticated) return null
  if (loading) return <p>Loading…</p>
  if (error) {
    // show a friendly message and log server errors
    console.error('Boards query error:', error)
    return <p>Error loading boards</p>
  }

  const boards = data?.boards ?? []

  return (
    <>
      <p>hi</p>
      <ul className="p-6 list-disc pl-6">
        {boards.map((b: { id: string; name: string }) => (
          <li key={b.id}>{b.name}</li>
        ))}
      </ul>
    </>
  )
}

export default function BoardsPage() {
  return (
      <BoardsContent /> 
  )
}