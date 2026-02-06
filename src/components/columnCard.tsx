'use client'

import { useSortable } from '@dnd-kit/sortable'
import { useState } from 'react'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from './ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

type ColumnCardProps = {
    id: string
    name: string
    onDelete?: () => void
}

export function ColumnCard({ id, name, onDelete }: ColumnCardProps) {
    const [isDropdownOpen, setIsDropdownOpen] = useState(false)
    
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ 
        id,
        disabled: isDropdownOpen // Disable dragging when dropdown is open
    })

    const style = {
        transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
        transition,
    }

    return (
        <Card 
            className="shrink-0 w-80 bg-zinc-800 border-zinc-700 flex flex-col" 
            ref={setNodeRef} 
            style={style}
        >
            <CardHeader 
                className="border-b border-zinc-700 flex flex-row items-center justify-between space-y-0 pb-3 cursor-grab active:cursor-grabbing"
                {...attributes}
                {...listeners}
            >
                <CardTitle className="text-white">{name}</CardTitle>
                <DropdownMenu onOpenChange={setIsDropdownOpen}>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-700"
                            onPointerDown={(e) => e.stopPropagation()}
                        >
                            <span className="text-lg">⋯</span>
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuItem 
                            className="text-red-500 focus:text-red-500"
                            onSelect={() => {
                                console.log('Delete column clicked')
                                onDelete?.()
                            }}
                        >
                            Delete Column
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </CardHeader>
            <CardContent className="flex-1 p-4 space-y-2 overflow-y-auto">
                {/* Individual task cards */}
                <Card className="bg-zinc-700 border-zinc-600">
                    <CardContent className="p-3">
                        <p className="text-white text-sm">Example task card</p>
                    </CardContent>
                </Card>
            </CardContent>
            <div className="p-3 border-t border-zinc-700">
                <Button 
                    variant="ghost" 
                    size="sm" 
                    className="w-full text-zinc-400 hover:text-white hover:bg-zinc-700"
                    onPointerDown={(e) => e.stopPropagation()}
                >
                    + Add Card
                </Button>
            </div>
        </Card>
    )
}