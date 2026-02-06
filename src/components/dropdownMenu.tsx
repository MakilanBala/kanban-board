import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'

type BoardRowProps = {
    onDelete: () => void
}

export function DropdownMenuBoardRow({ onDelete }: BoardRowProps) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800"
                    onClick={(e) => e.stopPropagation()}
                    aria-label="Board actions"
                    >
                    <span className="text-lg leading-none">⋯</span>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                <DropdownMenuItem
                className="text-red-500 focus:text-red-500"
                    onClick={(e) => {
                        e.stopPropagation() 
                        e.preventDefault()
                        onDelete?.()
                    }}
                >
                Delete
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}