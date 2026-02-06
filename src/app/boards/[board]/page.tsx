import { BoardContent } from './boardContent'

export default async function BoardPage({ params }: { params: Promise<{ board: string }> }) {
    const { board: boardId } = await params
    
    return (
        <BoardContent boardId={boardId} />
    )
}
        

