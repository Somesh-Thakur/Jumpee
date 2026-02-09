import { TEXTURES } from '../game/textures'

interface BlockProps {
    position: [number, number, number]
    type: 'grass' | 'dirt' | 'stone' | 'wood' | 'leaves' | 'gold'
}

export function Block({ position, type }: BlockProps) {

    // Grass Block Logic (Multi-material)
    if (type === 'grass') {
        const materials = [
            <meshStandardMaterial attach="material-0" map={TEXTURES.grassSide} />, // Right
            <meshStandardMaterial attach="material-1" map={TEXTURES.grassSide} />, // Left
            <meshStandardMaterial attach="material-2" map={TEXTURES.grassTop} />,  // Top
            <meshStandardMaterial attach="material-3" map={TEXTURES.dirt} />,      // Bottom
            <meshStandardMaterial attach="material-4" map={TEXTURES.grassSide} />, // Front
            <meshStandardMaterial attach="material-5" map={TEXTURES.grassSide} />, // Back
        ]

        return (
            <mesh position={position} receiveShadow castShadow>
                <boxGeometry args={[1, 1, 1]} />
                {materials}
            </mesh>
        )
    }

    // Standard Single Texture Blocks
    let map = TEXTURES.dirt
    if (type === 'stone') map = TEXTURES.stone
    if (type === 'wood') map = TEXTURES.wood
    if (type === 'gold') map = TEXTURES.gold
    if (type === 'dirt') map = TEXTURES.dirt
    // Leaves fallback to grass top for now (green)
    if (type === 'leaves') map = TEXTURES.grassTop

    return (
        <mesh position={position} receiveShadow castShadow>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial
                map={map}
                color={type === 'leaves' ? '#388e3c' : undefined} // Tint leaves
                roughness={1} // Minecraft blocks are matte
                metalness={type === 'gold' ? 0.3 : 0}
            />
        </mesh>
    )
}
