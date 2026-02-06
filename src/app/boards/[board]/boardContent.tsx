'use client'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { gql, useQuery, useSubscription, useMutation } from '@apollo/client'
import { ColumnCard } from '@/components/columnCard'
import { useEffect, useState } from 'react'
import { Input } from '@/components/ui/input'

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
  horizontalListSortingStrategy,
  arrayMove
} from '@dnd-kit/sortable'

// GraphQL query to get board name by ID
const GET_BOARD_NAME = gql`
    query GetBoardName($id: uuid!) {
        boards_by_pk(id: $id) {
            name
        }
    }
`
// GraphQL subscription to get columns for the board
const GET_BOARD_COLUMNS = gql`
    subscription GetBoardColumns($boardId: uuid!) {
        columns(where: { board_id: { _eq: $boardId } }, order_by: { position: asc }) {
            id
            name
            position
        }
    }
`
// GraphQL mutation to create a new column
const CREATE_COLUMN = gql`
    mutation CreateColumn($boardId: uuid!, $name: String!, $position: numeric!) {
        insert_columns_one(object: { board_id: $boardId, name: $name, position: $position }) {
            id
            name
            position
        }
    }
`
// GraphQL mutation to delete a column
const DELETE_COLUMN = gql`
    mutation DeleteColumn($id: uuid!) {
        delete_columns_by_pk(id: $id) {
            id
        }
    }
`
// GraphQL mutation to update column position
const UPDATE_COLUMN_POSITION = gql`
    mutation UpdateColumnPosition($id: uuid!, $position: numeric!) {
        update_columns_by_pk(pk_columns: { id: $id }, _set: { position: $position }) {
            id
            position
        }
    }
`


export function BoardContent({ boardId }: { boardId: string }) {
    const [isAddingColumn, setIsAddingColumn] = useState(false)
    const [newColumnName, setNewColumnName] = useState('')

    const [localColumns, setLocalColumns] = useState<Array<{id: string, name: string, position: number}>>([])

    // Fetch board name
    const { data, loading, error } = useQuery(GET_BOARD_NAME, {
        variables: { id: boardId },
        fetchPolicy: 'cache-first',
        errorPolicy: 'all',
    })

    // Subscribe to board columns
    const { data: columnsData, loading: columnsLoading, error: columnsError } = useSubscription(GET_BOARD_COLUMNS, {
        variables: { boardId },
        fetchPolicy: 'cache-first',
    })

    // Smart sync - skip if subscription data matches local order
    useEffect(() => {
        if (!columnsData?.columns) return

        setLocalColumns(columnsData.columns)
    }, [columnsData])

    // Mutation to create a new column
    const [createColumn, { loading: isCreating }] = useMutation(CREATE_COLUMN, {
        onError: (err) => {
            console.error('Error creating column:', err)
        },
        onCompleted: () => {
            setNewColumnName('')
            setIsAddingColumn(false)
        }
    })

    // Mutation to delete a column
    const [deleteColumn] = useMutation(DELETE_COLUMN, {
        onError: (err) => {
            console.error('Error deleting column:', err)
        }
    })

    // Mutation to update column position
    const [updateColumnPosition] = useMutation(UPDATE_COLUMN_POSITION, {
        onError: (err) => {
            console.error('Error updating column position:', err)
        }
    })

    const columns = localColumns 

    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    )

    if (loading) return null
    if (error || columnsError) {
        console.error('Error fetching board name or columns:', error || columnsError)
        return <p>Error loading board</p>
    }


    // Handler for drag end event
    const handleDragEnd = async (event: DragEndEvent) => {
        const { active, over } = event

        if (!over || active.id === over.id) return

        const oldIndex = columns.findIndex((c) => c.id === active.id)
        const newIndex = columns.findIndex((c) => c.id === over.id)

        if (oldIndex === -1 || newIndex === -1) return

        // Update local state immediately
        const reorderedColumns = arrayMove(columns, oldIndex, newIndex)
        setLocalColumns(reorderedColumns)

        // Calculate new position value
        let newPosition: number

        if (newIndex === 0) {
            newPosition = columns[0].position / 2
        } else if (newIndex === columns.length - 1) {
            newPosition = columns[columns.length - 1].position + 1000
        } else {
            const prevColumn = reorderedColumns[newIndex - 1]
            const nextColumn = reorderedColumns[newIndex + 1]
            newPosition = (prevColumn.position + nextColumn.position) / 2
        }

        try {
            await updateColumnPosition({ 
                variables: { id: active.id, position: newPosition },
                optimisticResponse: {
                    update_columns_by_pk: {
                        __typename: 'columns',
                        id: active.id as string,
                        position: newPosition,
                    }
                },
            })
        } catch (err) {
            console.error('Failed to update column position:', err)
        }
    }
    
    // Determine next position for new column
    const lastPosition = columns?.[columns.length - 1]?.position ?? 0
    const nextPosition = lastPosition + 1000

    // Handler to add a new column
    const handleAddColumn = async () => {
        if (!newColumnName.trim()) return
        
        try {
            await createColumn({ 
                variables: { 
                    boardId, 
                    name: newColumnName.trim(), 
                    position: nextPosition 
                } 
            })
        } catch (err) {
            console.error('Failed to create column:', err)
        }
    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            handleAddColumn()
        } else if (e.key === 'Escape') {
            setIsAddingColumn(false)
            setNewColumnName('')
        }
    }

    return (
        <div className="w-full h-full p-8">
            <h1 className="text-4xl font-bold text-white text-center mb-8">{data.boards_by_pk.name}</h1>
            {columnsLoading ? ( 
                <div className="flex gap-4 overflow-x-auto pb-4">
                    <Skeleton className="shrink-0 w-80 h-[calc(100vh-250px)] bg-zinc-700/60 rounded-lg" />
                    <Skeleton className="shrink-0 w-80 h-[calc(100vh-250px)] bg-zinc-700/60 rounded-lg" />
                    <Skeleton className="shrink-0 w-80 h-[calc(100vh-250px)] bg-zinc-700/60 rounded-lg" />
                    <Skeleton className="shrink-0 w-80 h-[calc(100vh-250px)] bg-zinc-700/60 rounded-lg" />
                    <Skeleton className="shrink-0 w-80 h-[calc(100vh-250px)] bg-zinc-700/60 rounded-lg" />
                </div>
            ) : ( 
                <div className="flex gap-4 overflow-x-auto pb-4 h-[calc(100vh-200px)]">
                    <DndContext
                        sensors={sensors}
                        collisionDetection={closestCenter}
                        onDragEnd={handleDragEnd}
                    >
                        <SortableContext items={columns.map(c => c.id)} strategy={horizontalListSortingStrategy}>
                            {columns.map((column) => (
                                <div key={column.id}>
                                    <ColumnCard id={column.id} name={column.name} onDelete={() => deleteColumn({ variables: { id: column.id } })} />
                                </div>
                            ))}
                        </SortableContext>
                    </DndContext>
                    {/* Add Column Button/Input */}
                    <div className="shrink-0 w-80">
                        {isAddingColumn ? (
                            <div className="bg-zinc-800 border-2 border-zinc-700 rounded-lg p-4">
                                <Input
                                    autoFocus
                                    placeholder="Enter column name..."
                                    value={newColumnName}
                                    onChange={(e) => setNewColumnName(e.target.value)}
                                    onKeyDown={handleKeyDown}
                                    className="mb-2 bg-zinc-700 border-zinc-600 text-white"
                                    disabled={isCreating}
                                />
                                <div className="flex gap-2">
                                    <Button 
                                        size="sm"
                                        onClick={handleAddColumn}
                                        disabled={!newColumnName.trim() || isCreating}
                                        className="flex-1"
                                    >
                                        {isCreating ? 'Adding...' : 'Add Column'}
                                    </Button>
                                    <Button 
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => {
                                            setIsAddingColumn(false)
                                            setNewColumnName('')
                                        }}
                                        disabled={isCreating}
                                    >
                                        Cancel
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <Button 
                                variant="outline" 
                                onClick={() => setIsAddingColumn(true)}
                                className="w-full h-full min-h-30 border-dashed border-2 border-zinc-700 bg-zinc-800/50 hover:bg-zinc-800 hover:border-zinc-600 text-zinc-400 hover:text-white"
                            >
                                + Add Column
                            </Button>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}