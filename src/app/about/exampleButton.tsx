'use client'
import { Button } from '@/components/ui/button';

export default function ExampleButton() {
    return (
        <Button className='mt-4 px-4 py-2 bg-blue-500 text-white rounded active:bg-blue-600 transition' onClick={() => console.log('clicked')}>Click me</Button>
    )
}