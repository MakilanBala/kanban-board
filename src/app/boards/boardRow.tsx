import { useSortable } from '@dnd-kit/sortable'
import { BoardCard } from '@/components/boardCard'
import { DragButton } from '@/components/dragButton'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { DropdownMenuBoardRow } from '@/components/dropdownMenu'



type BoardRowProps = {
    id: string
    name: string
    onOpen: () => void
    onDelete: () => void
}

export function BoardRow({ id, name, onOpen, onDelete }: BoardRowProps) {
    const { 
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id })

    

    const style = {
        transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
        transition,
    }

    
    
    return (
        
            <div ref={setNodeRef} style={style}>
                <BoardCard onOpen={onOpen}>
                    <div className='self-start' {...attributes} {...listeners}>
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <DragButton />
                                </TooltipTrigger>
                                <TooltipContent>Drag to reorder</TooltipContent>
                            </Tooltip>
                        </TooltipProvider> 
                    </div>
                    
                    <div className="self-center-safe text-center font-semibold text-3xl text-zinc-100">{name}</div>

                    <div className='flex self-end'>
                        <DropdownMenuBoardRow onDelete={onDelete}/>
                    </div>
                </BoardCard>
            </div>
        
    )
}
