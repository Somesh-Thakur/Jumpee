import { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Chunk } from './Chunk'

const CHUNK_LENGTH = 30
const VISIBLE_CHUNKS = 4

export function LevelManager({ playerZ }: { playerZ: number }) {
    const [chunks, setChunks] = useState<number[]>([0])
    const lastUpdateZ = useRef(0)

    useFrame(() => {
        // Player moves in negative Z.
        // If player crosses a chunk definition, add new one, remove old one.

        // Logic: -playerZ increases as we go forward.
        const currentDist = -playerZ

        if (currentDist > lastUpdateZ.current + CHUNK_LENGTH) {
            lastUpdateZ.current += CHUNK_LENGTH

            setChunks(prev => {
                // const nextChunkZ = -((prev.length) * CHUNK_LENGTH) // Unused logic
                // Wait, my Chunk logic places items at `z - pZ`. 
                // If main chunk `z` is the START of the chunk.

                // Let's stick to a simpler index system.
                // Chunks are indexed 0, 1, 2...
                // Chunk 0 starts at 0, ends at -30.
                // Chunk 1 starts at -30, ends at -60.
                const lastChunkIdx = prev[prev.length - 1]
                const newChunkIdx = lastChunkIdx + 1

                // Keep last N chunks
                return [...prev.slice(-VISIBLE_CHUNKS), newChunkIdx]
            })
        }
    })

    return (
        <>
            {chunks.map(idx => (
                <Chunk key={idx} z={-idx * CHUNK_LENGTH} length={CHUNK_LENGTH} />
            ))}
        </>
    )
}
