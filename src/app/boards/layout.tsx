import type { PropsWithChildren } from 'react'
import Link from 'next/link'
import SignOutButton from './sign_out_button'
import { ProtectedRoute } from '@/components/auth_wrapper/protecter_route'

export default function BoardsLayout({ children }: PropsWithChildren) {
  
  return (
    < ProtectedRoute>
    <div className="min-h-screen flex flex-col bg-zinc-900 text-white">
      <header className="w-full border-b border-zinc-700 bg-zinc-800">
        <div className="max-w-full mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/boards" className="text-lg font-semibold hover:text-zinc-300">
            Kanban Board
          </Link>
          <div>
            <SignOutButton />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-screen mx-auto px-4 py-6">
        {children}
      </main>
    </div>
    </ProtectedRoute>
  )
}
