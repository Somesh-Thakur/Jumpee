import { useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'

export function Hand({ isMoving }: { isMoving: boolean }) {
    const ref = useRef<THREE.Mesh>(null)

    // Skin color material
    const material = new THREE.MeshStandardMaterial({ color: '#b97a57' })

    useFrame((state) => {
        if (!ref.current) return

        const t = state.clock.getElapsedTime()

        // Bobbing animation
        // Idle sway
        let targetX = 0.5
        let targetY = -0.4
        let targetRotX = 0
        let targetRotZ = 0

        if (isMoving) {
            // Walking bob
            const speed = 10
            targetX = 0.5 + Math.cos(t * speed) * 0.1
            targetY = -0.4 + Math.sin(t * speed * 2) * 0.1
            targetRotX = Math.sin(t * speed) * 0.1
            targetRotZ = Math.sin(t * speed) * 0.1
        } else {
            // Idle breath
            targetY = -0.4 + Math.sin(t * 2) * 0.02
        }

        // Lerp for smoothness
        ref.current.position.x = THREE.MathUtils.lerp(ref.current.position.x, targetX, 0.1)
        ref.current.position.y = THREE.MathUtils.lerp(ref.current.position.y, targetY, 0.1)
        ref.current.rotation.x = THREE.MathUtils.lerp(ref.current.rotation.x, targetRotX, 0.1)
        ref.current.rotation.z = THREE.MathUtils.lerp(ref.current.rotation.z, targetRotZ, 0.1)
    })

    return (
        <mesh ref={ref} position={[0.5, -0.4, -0.6]} rotation={[0, -0.2, 0.1]}>
            {/* Hand Geometry (Rectangular Prism) */}
            <boxGeometry args={[0.2, 0.6, 0.2]} />
            <primitive object={material} attach="material" />
        </mesh>
    )
}
