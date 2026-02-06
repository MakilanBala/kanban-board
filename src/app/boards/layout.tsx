import type { PropsWithChildren } from 'react'
import SignOutButton from '../../components/signOutButton'
import { ProtectedRoute } from '@/components/protecterRoute'

export default function BoardsLayout({ children }: PropsWithChildren) {
  
  return (
    < ProtectedRoute>
      <div className="min-h-screen flex flex-col bg-zinc-900 text-white">
        <header className="w-full border-b border-zinc-700 bg-zinc-800">
          {/* full-width header so title and button align to viewport edges */}
          <div className="w-full px-4 py-3 flex items-center justify-between">
            <h1 className="text-lg font-semibold">Kanban Board</h1>
            <div>
              <SignOutButton />
            </div>
          </div>
        </header>

        <main className="flex-1 flex justify-center">
          {children}
        </main>
      </div>
    </ProtectedRoute>
  )
}
