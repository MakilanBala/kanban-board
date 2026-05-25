export type Board = {
    id: string
    name: string
    position: number
}

export type Column = {
    id: string
    board_id: string
    name: string
    position: number
    cards: Card[]
}

export type Card = {
    id: string
    column_id: string
    title: string
    description: string | null
    position: number
    assignee: string | null
}
