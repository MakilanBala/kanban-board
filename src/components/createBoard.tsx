'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

type CreateBoardProps = {
  onCreateBoard: (name: string) => void | Promise<void>
  isCreating?: boolean
}

export function CreateBoard({ onCreateBoard, isCreating = false }: CreateBoardProps) {
  const [boardName, setBoardName] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!boardName.trim()) return

    await onCreateBoard(boardName.trim())
    setBoardName('')
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 w-full sm:w-2/3 mx-auto padding-b-4 mb-4">
      <Input
        placeholder="Create new board"
        value={boardName}
        onChange={(e) => setBoardName(e.target.value)}
        className="bg-zinc-800 border-zinc-700 text-white placeholder-zinc-500 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 selection:bg-indigo-500 selection:text-white"
        disabled={isCreating}
      />
      <Button
        type="submit"
        disabled={!boardName.trim() || isCreating}
        className="bg-zinc-700 hover:bg-zinc-600 text-white"
      >
        {isCreating ? 'Creating...' : 'Create'}
      </Button>
    </form>
  )
}