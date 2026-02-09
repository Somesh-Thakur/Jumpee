import { useBox } from '@react-three/cannon'

export function Level() {
    return (
        <>
            {/* Floating Platforms */}
            <Block position={[0, 1, -5]} args={[2, 0.5, 2]} color="hotpink" />
            <Block position={[3, 2, -8]} args={[2, 0.5, 2]} color="cyan" />
            <Block position={[0, 3, -12]} args={[2, 0.5, 2]} color="lime" />

            {/* Wall Run Wall */}
            <Block position={[-5, 2, -10]} args={[0.5, 4, 10]} color="gray" />

            {/* High Tower */}
            <Block position={[0, 6, -18]} args={[3, 0.5, 3]} color="yellow" />

            {/* Ramp */}
            <Block position={[5, 1, 0]} args={[4, 0.5, 4]} rotation={[Math.PI / 8, 0, 0]} color="red" />
        </>
    )
}

function Block({ position, args = [1, 1, 1], color = 'white', rotation = [0, 0, 0] }: any) {
    const [ref] = useBox(() => ({
        type: 'Static',
        position,
        args,
        rotation
    }))

    return (
        <mesh ref={ref}>
            <boxGeometry args={args} />
            <meshStandardMaterial color={color} />
        </mesh>
    )
}
