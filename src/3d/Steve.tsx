import { useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'

// Simple Steve Rig
export function Steve() {
    const group = useRef<THREE.Group>(null)
    const legL = useRef<THREE.Mesh>(null)
    const legR = useRef<THREE.Mesh>(null)
    const armL = useRef<THREE.Mesh>(null)
    const armR = useRef<THREE.Mesh>(null)

    useFrame((state) => {
        if (!group.current) return

        // Simple Walking Animation based on time
        const t = state.clock.getElapsedTime()
        const speed = 10

        // Only animate if moving (we'd need velocity prop, but let's just make him breathe/idle for now or walk in place)
        // Ideally we pass isMoving prop.
        // For now, let's just do a subtle idle breath + walk swing if we assume he moves

        if (legL.current && legR.current && armL.current && armR.current) {
            // Legs
            legL.current.rotation.x = Math.sin(t * speed) * 0.5
            legR.current.rotation.x = Math.sin(t * speed + Math.PI) * 0.5

            // Arms (Opposite to legs)
            armL.current.rotation.x = Math.sin(t * speed + Math.PI) * 0.5
            armR.current.rotation.x = Math.sin(t * speed) * 0.5
        }
    })

    const skinMaterial = new THREE.MeshStandardMaterial({ color: '#b97a57' }) // Brown skin
    const shirtMaterial = new THREE.MeshStandardMaterial({ color: '#00aaaa' }) // Cyan Shirt
    const pantsMaterial = new THREE.MeshStandardMaterial({ color: '#0000aa' }) // Blue Pants

    return (
        <group ref={group}>
            {/* Head */}
            <mesh position={[0, 1.4, 0]} material={skinMaterial}>
                <boxGeometry args={[0.5, 0.5, 0.5]} />
            </mesh>

            {/* Body */}
            <mesh position={[0, 0.75, 0]} material={shirtMaterial}>
                <boxGeometry args={[0.5, 0.75, 0.25]} />
            </mesh>

            {/* Arm L */}
            <mesh ref={armL} position={[-0.375, 1.0, 0]} material={shirtMaterial}>
                <boxGeometry args={[0.25, 0.75, 0.25]} />
            </mesh>

            {/* Arm R */}
            <mesh ref={armR} position={[0.375, 1.0, 0]} material={shirtMaterial}>
                <boxGeometry args={[0.25, 0.75, 0.25]} />
            </mesh>

            {/* Leg L */}
            <mesh ref={legL} position={[-0.125, 0, 0]} material={pantsMaterial}>
                <boxGeometry args={[0.25, 0.75, 0.25]} />
            </mesh>

            {/* Leg R */}
            <mesh ref={legR} position={[0.125, 0, 0]} material={pantsMaterial}>
                <boxGeometry args={[0.25, 0.75, 0.25]} />
            </mesh>
        </group>
    )
}
