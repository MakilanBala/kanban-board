'use client'

import { Button } from '@/components/ui/button'

export function DragButton() {
    return (
        <Button 
            type="button"
            variant="ghost"
            size="icon"
            className="cursor-grab active:cursor-grabbing text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 "
            onClick={(e) => e.stopPropagation()}
            aria-label="Drag handle"
        >
            {/* simple handle icon */}
            <span className="text-lg leading-none">⋮⋮</span>
        </Button>
    )
}
