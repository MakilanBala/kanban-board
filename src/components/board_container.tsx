'use client'

import Link from 'next/link';
import { Board } from '@/types';
import { Card, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useSortable } from '@dnd-kit/sortable';
import { MoreHorizontal, Trash2 } from 'lucide-react';
import { gql, useMutation } from '@apollo/client';

const DELETE_BOARD = gql`
  mutation DeleteBoard($id: uuid!) {

    delete_cards(where: { column: { board_id: { _eq: $id } } }) {
      affected_rows
    }

    delete_columns(where: { board_id: { _eq: $id } }) {
      affected_rows
    }

    delete_boards_by_pk(id: $id) {
      id
    }
  }
`

interface Props {
  board: Board;
}

export function BoardContainer({ board }: Props) {
  const [deleteBoard] = useMutation(DELETE_BOARD)
  const { setNodeRef, attributes, listeners, transform, transition } = useSortable({
    id: board.id,
    data: {
      type: 'board',
      board,
    },
  });

  const style: React.CSSProperties = {
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
    transition,
  };

  function onDeleteBoard(boardId: string) {
    deleteBoard({
      variables: { id: boardId }
    })
  }

  return (
    <div ref={setNodeRef} style={style}>
      <Card className="w-full bg-zinc-600 hover:bg-zinc-700 my-2 h-32 border-zinc-500">
        <div className="relative h-full flex items-center px-4">
          {/* Clickable area (Link) - behind controls */}
          <Link href={`/boards/${board.id}`} className="absolute inset-0 z-0">
            <span className="sr-only">Open board {board.name}</span>
          </Link>

          {/* Drag handle (button) - above link */}
          <Button
            variant="ghost"
            size="icon"
            className="z-10 cursor-grab active:cursor-grabbing shrink-0 bg-zinc-400 hover:bg-zinc-300"
            {...attributes}
            {...listeners}
            onClick={(e) => e.preventDefault()}
          >
            <span className="text-2xl leading-none">⋮⋮</span>
          </Button>

          {/* Centered title */}
          <CardTitle className="absolute left-1/2 -translate-x-1/2 z-10 text-white text-2xl m-0 leading-none max-w-[70%] truncate pointer-events-none">
            {board.name}
          </CardTitle>

          <div className="absolute right-4 z-10">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  aria-label={`Open actions for ${board.name}`}
                  className="size-9 text-zinc-200 hover:bg-zinc-500 hover:text-white"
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
                <DropdownMenuItem variant="destructive" onClick={() => onDeleteBoard(board.id)}>
                  <Trash2 className="size-4" />
                  Delete board
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </Card>
    </div>
  );
}

