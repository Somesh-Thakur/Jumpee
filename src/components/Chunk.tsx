import { useBox } from '@react-three/cannon'
import { useMemo } from 'react'

const COLORS = ['hotpink', 'cyan', 'lime', 'yellow', 'orange', 'purple']

export function Chunk({ z, length }: { z: number, length: number }) {
    // Deterministic "random" generation based on Z position
    const platforms = useMemo(() => {
        const items = []
        const count = 5 // Platforms per chunk

        for (let i = 0; i < count; i++) {
            // Simple pseudo-random using Math.sin
            const seed = z + i * 123.45
            const x = Math.sin(seed) * 5
            const y = Math.abs(Math.cos(seed * 2)) * 3 + 1 // Height 1-4
            const pZ = i * (length / count) + (Math.sin(seed * 3) * 2)

            items.push({
                position: [x, y, z - pZ] as [number, number, number],
                color: COLORS[Math.floor(Math.abs(Math.sin(seed * 4) * COLORS.length))]
            })
        }
        return items
    }, [z, length])

    return (
        <>
            {platforms.map((p, i) => (
                <Block key={i} position={p.position} color={p.color} />
            ))}
            {/* Floor for this chunk (optional, maybe gaps?) */}
            {/* Risk: falling forever. Let's keep it void-heavy. No floor. */}
        </>
    )
}

function Block({ position, args = [2, 0.5, 2], color = 'white' }: any) {
    const [ref] = useBox(() => ({
        type: 'Static',
        position,
        args,
    }))

    return (
        <mesh ref={ref}>
            <boxGeometry args={args} />
            <meshStandardMaterial color={color} />
        </mesh>
    )
}
