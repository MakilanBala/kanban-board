'use client'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

type BoardCardProps = {
    onOpen: () => void
    children?: React.ReactNode
}

export function BoardCard({ onOpen, children }: BoardCardProps) {
    return (
        <Card
            role="button"
            tabIndex={0}
            onClick={onOpen}
            className={cn(
                'w-full sm:w-2/3 mx-auto',
                'group flex items-start justify-between gap-3 p-3',
                'bg-zinc-700/60 border-zinc-800',
                'transition',
                'hover:bg-zinc-600/60 hover:border-zinc-700',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500'
            )}
        >
            {children}
        </Card>
    )
}