'use client'

import { useAuthenticationStatus } from '@nhost/react'
import { gql, useSubscription, useMutation, useQuery } from '@apollo/client'
import { ProtectedRoute } from '@/components/protecterRoute'
import { useState, useEffect, useRef } from 'react'

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  arrayMove
} from '@dnd-kit/sortable'

import { BoardRow } from './boardRow'
import { Skeleton } from '@/components/ui/skeleton'
import { CreateBoard } from '@/components/createBoard'

// subscription boards
const BOARDS_SUBSCRIPTION = gql`
  subscription BOARDS { boards(order_by: { position: asc }) { 
    id 
    name 
    position 
    } 
  }
`
// query boards
const BOARDS = gql`
  query Boards { 
    boards(order_by: { position: asc }) { 
      id 
      name 
      position 
    } 
  }
`
// create board mutation
const CREATE_NEW_BOARD = gql`
  mutation CreateBoard($name: String!, $position: numeric!) {
    insert_boards_one(object: { name: $name, position: $position }) {
      id
      name
      position
    }
  }
`
// update board position mutation
const UPDATE_BOARD_POSITION = gql`
  mutation UpdateBoardPosition($id: uuid!, $position: numeric!) {
    update_boards_by_pk(pk_columns: { id: $id }, _set: { position: $position }) {
      id
      position
    }
  }
`

// delete board mutation
const DELETE_BOARD = gql`
  mutation DeleteBoard($id: uuid!) {
    delete_boards_by_pk(id: $id) {
      id
    }
  }
`

function BoardsContent() {
  const { isAuthenticated, isLoading: authLoading } = useAuthenticationStatus()
  const [localBoards, setLocalBoards] = useState<Array<{ id: string; name: string; position: number }>>([])
  const lastUpdateTime = useRef(0)

  // subscribe to boards only if authenticated
  const { data, loading, error } = useSubscription(BOARDS_SUBSCRIPTION, {
    skip: authLoading || !isAuthenticated,
    fetchPolicy: 'cache-first',
    errorPolicy: 'all',
  })

  // Smart sync - skip if subscription data matches local order
  useEffect(() => {
    if (!data?.boards) return
    
    const now = Date.now()
    const timeSinceLastUpdate = now - lastUpdateTime.current
    
    // If we recently updated, check if order is same
    if (timeSinceLastUpdate < 1000 && localBoards.length === data.boards.length) {
      const orderMatches = data.boards.every((board : { id: string; name: string; position: number }, idx: number) => 
        localBoards[idx]?.id === board.id
      )
      
      if (orderMatches) return // Skip update, order is already correct
    }
    
    setLocalBoards(data.boards)
  }, [data])

  // Mutation to create a new board
  const [createBoard, { loading: isCreating }] = useMutation(CREATE_NEW_BOARD, {
    refetchQueries: [{ query: BOARDS }],
    onError: (err) => console.error('Error creating board:', err),
  })

  // Mutation to update board position
  const [updateBoardPosition] = useMutation(UPDATE_BOARD_POSITION, {
    onError: (err) => console.error('Error updating board position:', err),
  })

  // delete board mutation
  const [deleteBoard] = useMutation(DELETE_BOARD, {
    refetchQueries: [{ query: BOARDS }],
    onError: (err) => console.error('Error deleting board:', err),
  })

  const boards = localBoards

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates
    })
  )
  
  // Handle drag end event
  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event

    if (!over || active.id === over.id) return

    const oldIndex = boards.findIndex((b) => b.id === active.id)
    const newIndex = boards.findIndex((b) => b.id === over.id)
    
    if (oldIndex === -1 || newIndex === -1) return

    // Update local state immediately
    const reorderedBoards = arrayMove(boards, oldIndex, newIndex)
    setLocalBoards(reorderedBoards)
    lastUpdateTime.current = Date.now()

    let newPosition: number

    if (newIndex === 0) {
      newPosition = boards[0].position / 2
    } else if (newIndex === boards.length - 1) {
      newPosition = boards[boards.length - 1].position + 1000
    } else {
      const prevBoard = reorderedBoards[newIndex - 1]
      const nextBoard = reorderedBoards[newIndex + 1]
      newPosition = (prevBoard.position + nextBoard.position) / 2
    }

    console.log(`Updating board ${active.id} to new position ${newPosition}`)

    try {
      await updateBoardPosition({ 
        variables: { id: active.id, position: newPosition },
        optimisticResponse: {
          update_boards_by_pk: {
            __typename: 'boards',
            id: active.id as string,
            position: newPosition,
          }
        },
        // Update cache manually for smooth animation
        update: (cache, { data }) => {
          const existingData = cache.readQuery<{ boards: typeof boards }>({ query: BOARDS })
          if (existingData && data?.update_boards_by_pk) {
            const updatedBoards = existingData.boards.map(board => 
              board.id === data.update_boards_by_pk.id 
                ? { ...board, position: data.update_boards_by_pk.position }
                : board
            ).sort((a, b) => a.position - b.position)
            
            cache.writeQuery({
              query: BOARDS,
              data: { boards: updatedBoards }
            })
          }
        }
      })
    } catch (err) {
      console.error('Failed to update board position:', err)
    }
  }

  const lastPosition = boards?.[boards.length - 1]?.position ?? 0

  const nextPosition = lastPosition + 1000

  const handleCreateBoard = async (name: string) => {
    try {
      await createBoard({ variables: { name, position: nextPosition } })
    } catch (err) {
      console.error('Failed to create board:', err)
    }
  }
  return (
    <div className="size-300">
      <h2 className="text-4xl font-bold text-white flex justify-center pb-4">Your Boards</h2>
      
      <CreateBoard onCreateBoard={handleCreateBoard} isCreating={isCreating} />

      {authLoading || !isAuthenticated ? null : loading ? (
        <div className="space-y-2">
          <Skeleton className="h-16 w-full sm:w-2/3 mx-auto bg-zinc-700/60" />
          <Skeleton className="h-16 w-full sm:w-2/3 mx-auto bg-zinc-700/60" />
          <Skeleton className="h-16 w-full sm:w-2/3 mx-auto bg-zinc-700/60" />
        </div>
      ) : error ? (
        <>
          {console.error('Boards query error:', error)}
          <p>Error loading boards</p>
        </>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={boards.map(b => b.id)} strategy={verticalListSortingStrategy}>
            {boards.map((board) => (
              <div key={board.id} className='pb-2'>
                <BoardRow
                  id={board.id}
                  name={board.name}
                  onOpen={() => console.log('open', board.id)}
                  onDelete={() => deleteBoard({ variables: { id: board.id } })}
                />
              </div>
            ))}
          </SortableContext>
        </DndContext>
      )}
    </div>
  )
}

export default function BoardsPage() {
  return (
    <ProtectedRoute>
      <BoardsContent />
    </ProtectedRoute>
  )
}