'use client'

import { gql, useMutation, useSubscription } from '@apollo/client'
import {
  closestCorners,
  type CollisionDetection,
  DndContext,
  DragOverlay,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  pointerWithin,
  type UniqueIdentifier,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  useSortable,
  horizontalListSortingStrategy,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { use, useEffect, useMemo, useRef, useState } from 'react'
import { Card as CardShell, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { MoreHorizontal, Plus, Trash2 } from 'lucide-react'
import type { Board, Card, Column } from '@/types'

type BoardWithColumns = Board & {
  columns: Column[]
}

type BoardDetailSubscription = {
  boards_by_pk: BoardWithColumns | null
}

type BoardDetailVariables = {
  boardId: string
}

type CardLocation = {
  columnIndex: number
  cardIndex: number
}

const BOARD_DETAIL = gql`
  subscription BoardDetail($boardId: uuid!) {
    boards_by_pk(id: $boardId) {
      id
      name
      position
      columns(order_by: { position: asc }) {
        id
        board_id
        name
        position
        cards(order_by: { position: asc }) {
          id
          column_id
          title
          description
          position
        }
      }
    }
  }
`

const UPDATE_COLUMN_POSITION = gql`
  mutation UpdateColumnPosition($id: uuid!, $position: numeric!) {
    update_columns_by_pk(pk_columns: { id: $id }, _set: { position: $position }) {
      id
      position
    }
  }
`

const UPDATE_CARD_LOCATION = gql`
  mutation UpdateCardLocation($id: uuid!, $columnId: uuid!, $position: numeric!) {
    update_cards_by_pk(
      pk_columns: { id: $id }
      _set: { column_id: $columnId, position: $position }
    ) {
      id
      column_id
      position
    }
  }
`

const DELETE_CARD = gql`
  mutation DeleteCard($id: uuid!) {
    delete_cards_by_pk(id: $id) {
      id
    }
  }
`
const DELETE_COLUMN = gql`
  mutation DeleteColumn($id: uuid!) {
    delete_cards(where: { column_id: { _eq: $id } }) {
      affected_rows
    }
    delete_columns_by_pk(id: $id) {
      id
    }
  }
`

const CREATE_COLUMN = gql`
  mutation CreateColumn($boardId: uuid!, $name: String!, $position: numeric!) {
    insert_columns_one(object: { board_id: $boardId, name: $name, position: $position }) {
      id
      board_id
      name
      position
    }
  }
`

const CREATE_CARD = gql`
  mutation CreateCard($columnId: uuid!, $title: String!, $description: String!, $position: numeric!) {
    insert_cards_one(object: { column_id: $columnId, title: $title, description: $description, position: $position }) {
      id
      column_id
      title
      description
      position
    }
  }
`

const pointerFirstCollisionDetection: CollisionDetection = (args) => {
  const pointerCollisions = pointerWithin(args)

  if (pointerCollisions.length > 0) {
    return pointerCollisions
  }

  return closestCorners(args)
}

export default function BoardPage({ params }: { params: Promise<{ boardId: string }> }) {
  const { boardId } = use(params)
  const [localBoard, setLocalBoard] = useState<BoardWithColumns | null>(null)
  const [activeCard, setActiveCard] = useState<Card | null>(null)
  const [activeColumn, setActiveColumn] = useState<Column | null>(null)
  const [newColumnName, setNewColumnName] = useState('')
  const isSavingOrderRef = useRef(false)
  const dragStartBoardRef = useRef<BoardWithColumns | null>(null)
  const [updateColumnPosition] = useMutation(UPDATE_COLUMN_POSITION)
  const [updateCardLocation] = useMutation(UPDATE_CARD_LOCATION)
  const [createColumn] = useMutation(CREATE_COLUMN)
  const { data, loading, error } = useSubscription<BoardDetailSubscription, BoardDetailVariables>(
    BOARD_DETAIL,
    {
      variables: { boardId },
      fetchPolicy: 'cache-first',
      errorPolicy: 'all',
    },
  )

  const columnIds = useMemo(
    () => localBoard?.columns.map((column) => column.id) ?? [],
    [localBoard?.columns],
  )

  useEffect(() => {
    if (!data?.boards_by_pk) return
    if (isSavingOrderRef.current) return

    setLocalBoard(data.boards_by_pk)
  }, [data?.boards_by_pk])

  const nextColumnPosition = (localBoard?.columns.length ?? 0) + 1

  async function onCreateColumn() {
    if (newColumnName.trim().length === 0) return

    try {
      await createColumn({
        variables: {
          boardId: boardId,
          name: newColumnName,
          position: nextColumnPosition,
        },
      })
      setNewColumnName('')
    } catch (error) {
      console.error('Failed to create column:', error)
    }
  }

  if (loading && !localBoard) {
    return <p className="text-zinc-300">Loading board...</p>
  }

  if (error) {
    console.error('Board detail subscription error:', error)
    return <p className="text-red-300">Error loading board</p>
  }

  if (!localBoard) {
    return <p className="text-zinc-300">Board not found</p>
  }

  return (
    <section className="w-full">
      <div className="mb-8 flex flex-col gap-2">
        <h1 className="font-bold text-white text-center text-4xl">{localBoard.name}</h1>
      </div>

      <form
        className="mb-6"
        onSubmit={(event) => event.preventDefault()}
      >
        <div className="flex flex-col gap-3 rounded-md border border-zinc-700 bg-zinc-800 p-4 sm:flex-row sm:items-center">
          <Input
            aria-label="Column name"
            className="h-10 border-zinc-600 bg-zinc-900 text-white placeholder:text-zinc-500"
            placeholder="New column name"
            value={newColumnName}
            onChange={(event) => setNewColumnName(event.target.value)}
          />
          <Button
            className="h-10 bg-zinc-100 text-zinc-950 hover:bg-zinc-300"
            disabled={newColumnName.trim().length === 0}
            type="submit"
            onClick={onCreateColumn}
          >
            <Plus className="size-4" />
            Add column
          </Button>
        </div>
      </form>

      <DndContext
        collisionDetection={pointerFirstCollisionDetection}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragCancel={onDragCancel}
        onDragEnd={onDragEnd}
      >
        <SortableContext items={columnIds} strategy={horizontalListSortingStrategy}>
          <div className="scrollbar-hidden flex gap-4 overflow-x-auto pb-4">
            {localBoard.columns.map((column) => (
              <SortableColumn key={column.id} column={column} />
            ))}
          </div>
        </SortableContext>
        <DragOverlay>
          {activeColumn ? <ColumnPreview column={activeColumn} /> : null}
          {activeCard ? <CardPreview card={activeCard} /> : null}
        </DragOverlay>
      </DndContext>
    </section>
  )
  

  function onDragStart(event: DragStartEvent) {
    if (!localBoard) return

    dragStartBoardRef.current = localBoard

    if (event.active.data.current?.type === 'column') {
      setActiveColumn(event.active.data.current.column)
    }

    if (event.active.data.current?.type === 'card') {
      setActiveCard(event.active.data.current.card)
      isSavingOrderRef.current = true
    }
  }

  function onDragOver(event: DragOverEvent) {
    const { active, over } = event

    if (!over || active.data.current?.type !== 'card') return

    setLocalBoard((currentBoard) => previewCardMoveInBoard(currentBoard, active.id, over.id) ?? currentBoard)
  }

  function onDragCancel() {
    if (dragStartBoardRef.current) {
      setLocalBoard(dragStartBoardRef.current)
    }

    setActiveCard(null)
    setActiveColumn(null)
    isSavingOrderRef.current = false
    dragStartBoardRef.current = null
  }

  async function onDragEnd(event: DragEndEvent) {
    const { active, over } = event

    if (!localBoard) return
    if (!over) {
      setActiveCard(null)
      setActiveColumn(null)
      isSavingOrderRef.current = false
      dragStartBoardRef.current = null
      return
    }

    const activeType = active.data.current?.type

    if (activeType === 'column') {
      if (active.id === over.id) {
        setActiveCard(null)
        setActiveColumn(null)
        dragStartBoardRef.current = null
        return
      }

      const targetColumnId = over.data.current?.type === 'card'
        ? over.data.current.card.column_id
        : over.id

      await moveColumn(active.id, targetColumnId)
      return
    }

    if (activeType === 'card') {
      await finishCardMove(active.id, over.id)
    }

    setActiveCard(null)
    setActiveColumn(null)
  }

  async function moveColumn(activeId: UniqueIdentifier, overId: UniqueIdentifier) {
    if (!localBoard) return

    const previousBoard = localBoard
    const oldIndex = previousBoard.columns.findIndex((column) => column.id === activeId)
    const newIndex = previousBoard.columns.findIndex((column) => column.id === overId)

    if (oldIndex === -1 || newIndex === -1) return

    const nextColumns = reindexColumns(arrayMove(previousBoard.columns, oldIndex, newIndex))
    const nextBoard = {
      ...previousBoard,
      columns: nextColumns,
    }

    isSavingOrderRef.current = true
    setLocalBoard(nextBoard)

    const changedColumns = nextColumns.filter((column) => {
      const previousColumn = previousBoard.columns.find((item) => item.id === column.id)
      return previousColumn?.position !== column.position
    })

    try {
      await Promise.all(
        changedColumns.map((column) =>
          updateColumnPosition({
            variables: {
              id: column.id,
              position: column.position,
            },
            optimisticResponse: {
              update_columns_by_pk: {
                __typename: 'columns',
                id: column.id,
                position: column.position,
              },
            },
          }),
        ),
      )
    } catch (error) {
      console.error('Failed to update column order:', error)
      setLocalBoard(previousBoard)
    } finally {
      isSavingOrderRef.current = false
      dragStartBoardRef.current = null
      setActiveCard(null)
      setActiveColumn(null)
    }
  }

  async function finishCardMove(activeId: UniqueIdentifier, overId: UniqueIdentifier) {
    if (!localBoard) return

    const previousBoard = dragStartBoardRef.current ?? localBoard
    const nextBoard = moveCardInBoard(localBoard, activeId, overId) ?? localBoard

    isSavingOrderRef.current = true
    setLocalBoard(nextBoard)

    const previousCards = previousBoard.columns.flatMap((column) => column.cards)
    const changedCards = nextBoard.columns.flatMap((column) =>
      column.cards.filter((card) => {
        const previousCard = previousCards.find((item) => item.id === card.id)

        return previousCard?.position !== card.position || previousCard?.column_id !== card.column_id
      }),
    )

    try {
      await Promise.all(
        changedCards.map((card) =>
          updateCardLocation({
            variables: {
              id: card.id,
              columnId: card.column_id,
              position: card.position,
            },
            optimisticResponse: {
              update_cards_by_pk: {
                __typename: 'cards',
                id: card.id,
                column_id: card.column_id,
                position: card.position,
              },
            },
          }),
        ),
      )
    } catch (error) {
      console.error('Failed to update card order:', error)
      setLocalBoard(previousBoard)
    } finally {
      isSavingOrderRef.current = false
      dragStartBoardRef.current = null
      setActiveCard(null)
      setActiveColumn(null)
    }
  }
}

function SortableColumn({ column }: { column: Column }) {
  const cardIds = useMemo(() => column.cards.map((card) => card.id), [column.cards])
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: column.id,
    data: {
      type: 'column',
      column,
    },
  })

  const style = {
    transform: !isDragging && transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
    transition,
  }

  return (
    <section
      ref={setNodeRef}
      style={style}
      className={`min-h-96 w-80 shrink-0 rounded-md border border-zinc-700 bg-zinc-800/80 ${
        isDragging ? 'opacity-0' : ''
      }`}
    >
      <div
        className="flex cursor-grab items-center justify-between gap-3 border-b border-zinc-700 px-4 py-3 active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <h2 className="min-w-0 flex-1 truncate font-semibold text-white text-2xl">{column.name}</h2>
        <div className="flex shrink-0 items-center gap-2">
          <span className="rounded bg-zinc-700 px-2 py-1 text-xs font-medium text-zinc-300">
            {column.cards.length}
          </span>
          <ColumnActions column={column} />
        </div>
      </div>

      <SortableContext items={cardIds} strategy={verticalListSortingStrategy}>
        <div className="flex min-h-72 flex-col gap-3 p-3">
          {column.cards.map((card) => <SortableCard key={card.id} card={card} />)}
          <NewCardForm column={column} />
        </div>
      </SortableContext>
    </section>
  )
}

function NewCardForm({ column }: { column: Column }) {
  const [cardTitle, setCardTitle] = useState('')
  const [cardDescription, setCardDescription] = useState('')
  const [createCard] = useMutation(CREATE_CARD)
  
  async function onCreateCard() {
    if (cardTitle.trim().length === 0) return

    await createCard({
      variables: {
        columnId: column.id,
        title: cardTitle,
        description: cardDescription,
        position: column.cards.length + 1,
      },
    })

    setCardTitle('')
    setCardDescription('')
  }

  return (
    <form
      className="rounded-md border border-dashed border-zinc-700 bg-zinc-900/70 p-3"
      onSubmit={(event) => event.preventDefault()}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <div className="flex flex-col gap-3">
        <Input
          aria-label={`Card title for ${column.name}`}
          className="h-9 border-zinc-700 bg-zinc-950 text-white placeholder:text-zinc-500"
          placeholder="Card title"
          value={cardTitle}
          onChange={(event) => setCardTitle(event.target.value)}
        />
        <textarea
          aria-label={`Card description for ${column.name}`}
          className="min-h-20 resize-none rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none placeholder:text-zinc-500 focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
          placeholder="Description"
          value={cardDescription}
          onChange={(event) => setCardDescription(event.target.value)}
        />
        <Button
          className="h-9 bg-zinc-100 text-zinc-950 hover:bg-zinc-300"
          disabled={cardTitle.trim().length === 0}
          type="submit"
          onClick={onCreateCard}
        >
          <Plus className="size-4" />
          Add card
        </Button>
      </div>
    </form>
  )
}

function ColumnActions({ column }: { column: Column }) {
  const [deleteColumn] = useMutation(DELETE_COLUMN)

  function onDeleteColumn(columnId: string) {
    deleteColumn({
      variables: { id: columnId }
    })
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          aria-label={`Open actions for ${column.name}`}
          className="-mr-2 size-7 text-zinc-400 hover:bg-zinc-700 hover:text-white"
          size="icon"
          type="button"
          variant="ghost"
          onClick={(event) => event.stopPropagation()}
          onPointerDown={(event) => event.stopPropagation()}
        >
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="border-zinc-700 bg-zinc-900 text-zinc-100"
        onClick={(event) => event.stopPropagation()}
        onPointerDown={(event) => event.stopPropagation()}
      >
        <DropdownMenuItem variant="destructive" onClick={() => onDeleteColumn(column.id)}>
          <Trash2 className="size-4" />
          Delete column
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function ColumnPreview({ column }: { column: Column }) {
  return (
    <section className="min-h-96 w-80 cursor-grabbing rounded-md border border-zinc-600 bg-zinc-800 py-0 shadow-2xl">
      <div className="flex items-center justify-between gap-4 border-b border-zinc-700 px-4 py-3">
        <h2 className="min-w-0 flex-1 truncate font-semibold text-white text-2xl">{column.name}</h2>
        <span className="rounded bg-zinc-700 px-2 py-1 text-xs font-medium text-zinc-300">
          {column.cards.length}
        </span>
      </div>

      <div className="flex min-h-72 flex-col gap-3 p-3">
        {column.cards.map((card) => (
          <CardShell key={card.id} className="gap-3 rounded-md border-zinc-700 bg-zinc-900 py-4 shadow-none">
            <CardBody card={card} />
          </CardShell>
        ))}
      </div>
    </section>
  )
}

function SortableCard({ card }: { card: Card }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: card.id,
    data: {
      type: 'card',
      card,
    },
  })

  const style = {
    transform: !isDragging && transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
    transition,
  }

  return (
    <CardShell
      ref={setNodeRef}
      style={style}
      className={`gap-3 rounded-md border-zinc-700 bg-zinc-900 py-4 shadow-none ${
        isDragging ? 'opacity-0' : ''
      }`}
      {...attributes}
      {...listeners}
    >
      <CardBody card={card} />
    </CardShell>
  )
}

function CardPreview({ card }: { card: Card }) {
  return (
    <CardShell className="w-74 cursor-grabbing gap-3 rounded-md border-zinc-600 bg-zinc-900 py-4 shadow-2xl">
      <CardBody card={card} />
    </CardShell>
  )
}

function CardBody({ card }: { card: Card }) {
  const [deleteCard] = useMutation(DELETE_CARD)

  function onDeleteCard(cardId: string) {
    deleteCard({
      variables: { id: cardId }
    })
  }

  return (
    <>
      <CardHeader className="cursor-grab grid-cols-[1fr_auto] px-4 active:cursor-grabbing">
        <CardTitle className="min-w-0 truncate text-sm leading-5 text-white">{card.title}</CardTitle>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              aria-label={`Open actions for ${card.title}`}
              className="-mr-2 size-7 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              size="icon"
              type="button"
              variant="ghost"
              onClick={(event) => event.stopPropagation()}
              onPointerDown={(event) => event.stopPropagation()}
            >
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="border-zinc-700 bg-zinc-900 text-zinc-100"
            onClick={(event) => event.stopPropagation()}
            onPointerDown={(event) => event.stopPropagation()}
          >
            <DropdownMenuItem variant="destructive" onClick={() => onDeleteCard(card.id)}>
              <Trash2 className="size-4" />
              Delete card
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </CardHeader>
      {card.description ? (
        <CardContent className="px-4">
          <p className="whitespace-pre-wrap text-sm leading-6 text-zinc-400">{card.description}</p>
        </CardContent>
      ) : null}
    </>
  )
}


function findCardLocation(columns: Column[], cardId: UniqueIdentifier): CardLocation | null {
  for (const [columnIndex, column] of columns.entries()) {
    const cardIndex = column.cards.findIndex((card) => card.id === cardId)

    if (cardIndex !== -1) {
      return { columnIndex, cardIndex }
    }
  }

  return null
}

function moveCardInBoard(
  board: BoardWithColumns | null,
  activeId: UniqueIdentifier,
  overId: UniqueIdentifier,
) {
  if (!board) return null
  if (activeId === overId) return null

  const activeLocation = findCardLocation(board.columns, activeId)
  const overLocation = findCardLocation(board.columns, overId)
  const overColumnIndex = board.columns.findIndex((column) => column.id === overId)

  if (!activeLocation) return null
  if (!overLocation && overColumnIndex === -1) return null

  if (overLocation && activeLocation.columnIndex === overLocation.columnIndex) {
    if (activeLocation.cardIndex === overLocation.cardIndex) return null

    const nextColumns = board.columns.map((column, columnIndex) => {
      if (columnIndex !== activeLocation.columnIndex) return column

      return {
        ...column,
        cards: reindexCards(
          arrayMove(column.cards, activeLocation.cardIndex, overLocation.cardIndex),
          column.id,
        ),
      }
    })

    return {
      ...board,
      columns: nextColumns,
    }
  }

  const targetColumn = overLocation
    ? board.columns[overLocation.columnIndex]
    : board.columns[overColumnIndex]

  if (!overLocation && activeLocation.columnIndex === overColumnIndex) {
    return null
  }

  const nextColumns = board.columns.map((column) => ({
    ...column,
    cards: [...column.cards],
  }))

  const [movingCard] = nextColumns[activeLocation.columnIndex].cards.splice(activeLocation.cardIndex, 1)
  const targetColumnIndex = nextColumns.findIndex((column) => column.id === targetColumn.id)
  const insertIndex = overLocation?.cardIndex ?? nextColumns[targetColumnIndex].cards.length

  nextColumns[targetColumnIndex].cards.splice(insertIndex, 0, {
    ...movingCard,
    column_id: targetColumn.id,
  })

  const reindexedColumns = nextColumns.map((column) => ({
    ...column,
    cards: reindexCards(column.cards, column.id),
  }))

  return {
    ...board,
    columns: reindexedColumns,
  }
}

function previewCardMoveInBoard(
  board: BoardWithColumns | null,
  activeId: UniqueIdentifier,
  overId: UniqueIdentifier,
) {
  if (!board) return null

  const activeLocation = findCardLocation(board.columns, activeId)
  const overLocation = findCardLocation(board.columns, overId)
  const overColumnIndex = board.columns.findIndex((column) => column.id === overId)

  if (!activeLocation) return null

  const targetColumnIndex = overLocation?.columnIndex ?? overColumnIndex

  if (targetColumnIndex === -1) return null
  if (targetColumnIndex === activeLocation.columnIndex) return null

  return moveCardInBoard(board, activeId, overId)
}

function reindexColumns(columns: Column[]) {
  return columns.map((column, index) => ({
    ...column,
    position: index + 1,
  }))
}

function reindexCards(cards: Card[], columnId: string) {
  return cards.map((card, index) => ({
    ...card,
    column_id: columnId,
    position: index + 1,
  }))
}
