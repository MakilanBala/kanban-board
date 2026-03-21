import type { PropsWithChildren } from 'react'
import SignOutButton from './signOutButton'

export default function BoardsLayout({ children }: PropsWithChildren) {
  
  return (
    <div className="min-h-screen flex flex-col bg-zinc-900 text-white">
      <header className="w-full border-b border-zinc-700 bg-zinc-800">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <h1 className="text-lg font-semibold">Kanban Board</h1>
          <div>
            <SignOutButton />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto px-4 py-6">
        {children}
      </main>
    </div>
  )
}
