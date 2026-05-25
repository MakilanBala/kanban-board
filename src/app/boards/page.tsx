'use client'

import { gql, useMutation, useSubscription } from '@apollo/client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Board } from '@/types'
import { BoardContainer } from '@/components/board_container'
import { closestCenter, DndContext, DragEndEvent } from '@dnd-kit/core'
import { arrayMove, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'

const BOARDS = gql`
  subscription Boards { boards(order_by: { position: asc }) { id name position } }
`

const UPDATE_BOARD_POSITION = gql`
  mutation UpdateBoardPosition($id: uuid!, $position: numeric!) {
    update_boards_by_pk(pk_columns: { id: $id }, _set: { position: $position }) {
      id
      position
    }
  }
`
const CREATE_BOARD = gql`
  mutation CreateBoard($name: String!, $position: numeric!) {
    insert_boards_one(object: { name: $name, position: $position }) {
      id
      name
      position
    }
   }
`

function BoardsContent() {
  const [localBoards, setLocalBoards] = useState<Board[]>([])
  const [newBoardName, setNewBoardName] = useState('')
  const [createBoard] = useMutation(CREATE_BOARD)
  const isSavingOrderRef = useRef(false)
  const boardsId = useMemo(() => localBoards.map(board => board.id), [localBoards])

  const [updateBoardPosition] = useMutation(UPDATE_BOARD_POSITION)

  const { data, loading, error } = useSubscription(BOARDS, {
    fetchPolicy: 'cache-first',
    errorPolicy: 'all',
  })

  useEffect(() => {
    if (!data?.boards) return
    if (isSavingOrderRef.current) return

    const incoming = data.boards

    setLocalBoards((prev) => {
      // Compare a stable signature (id+position+name) to avoid pointless updates
      const prevSig = prev.map((board: Board) => `${board.id}:${board.position}:${board.name}`).join('|')
      const nextSig = incoming.map((board: Board) => `${board.id}:${board.position}:${board.name}`).join('|')

      if (prevSig === nextSig) return prev
      return incoming
    })
  }, [data?.boards])

  function getNextPosition() {
    if (localBoards.length === 0) return 1
    const maxPosition = Math.max(...localBoards.map(board => board.position))
    return maxPosition + 1
  }

  async function onCreateBoard() {
    if (newBoardName.trim().length === 0) return

    try {
      await createBoard({
        variables: {
          name: newBoardName,
          position: getNextPosition(),
        },
      })
      setNewBoardName('')
    } catch (error) {
      console.error('Failed to create board:', error)
    }
  }

  if (loading) return <p>Loading…</p>
  if (error) {
    // show a friendly message and log server errors
    console.error('Boards query error:', error)
    return <p>Error loading boards</p>
  }

  return (
    <>
      <h1 className="text-4xl font-bold my-10 text-center">Your Boards</h1>
      <form
        className="w-6xl max-w-full mx-auto px-4 mb-6"
        onSubmit={(event) => event.preventDefault()}
      >
        <div className="flex flex-col gap-3 rounded-md border border-zinc-700 bg-zinc-800 p-4 sm:flex-row sm:items-center">
          <Input
            aria-label="Board name"
            className="h-10 border-zinc-600 bg-zinc-900 text-white placeholder:text-zinc-500"
            placeholder="New board name"
            value={newBoardName}
            onChange={(event) => setNewBoardName(event.target.value)}
          />
          <Button
            className="h-10 bg-zinc-100 text-zinc-950 hover:bg-zinc-300"
            disabled={newBoardName.trim().length === 0}
            type="submit"
            onClick={onCreateBoard}
          >
            <Plus className="size-4" />
            Add board
          </Button>
        </div>
      </form>
      <DndContext
        collisionDetection={closestCenter}
        onDragEnd={onDragEnd}
      >
        <div className="w-6xl max-w-full mx-auto px-4 flex flex-col gap-4">
          <SortableContext items={boardsId} strategy={verticalListSortingStrategy}>
            {localBoards.map((board) => (
              <BoardContainer key={board.id} board={board} />
            ))}
          </SortableContext>

        </div>
      </DndContext>
    </>
  )

  async function onDragEnd(event: DragEndEvent) {
    const { active, over } = event

    if (!over) return;

    const activeBoardId = active.id
    const overBoardId = over.id

    if (activeBoardId === overBoardId) return

    const previousBoards = localBoards
    const oldIndex = previousBoards.findIndex((board) => board.id === activeBoardId)
    const newIndex = previousBoards.findIndex((board) => board.id === overBoardId)

    if (oldIndex === -1 || newIndex === -1) return

    const reorderedBoards = arrayMove(previousBoards, oldIndex, newIndex).map((board, index) => ({
      ...board,
      position: index + 1,
    }))

    isSavingOrderRef.current = true
    setLocalBoards(reorderedBoards)

    const changedBoards = reorderedBoards.filter((board) => {
      const previousBoard = previousBoards.find((previous) => previous.id === board.id)
      return previousBoard?.position !== board.position
    })

    try {
      await Promise.all(
        changedBoards.map((board) =>
          updateBoardPosition({
            variables: {
              id: board.id,
              position: board.position,
            },
            optimisticResponse: {
              update_boards_by_pk: {
                __typename: 'boards',
                id: board.id,
                position: board.position,
              },
            },
          }),
        ),
      )
    } catch (error) {
      console.error('Failed to update board order:', error)
      setLocalBoards(previousBoards)
    } finally {
      isSavingOrderRef.current = false
    }
  }
}

export default function BoardsPage() {
  return (
      <BoardsContent /> 
  )
}
