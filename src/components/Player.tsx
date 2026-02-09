import * as THREE from 'three'
import { useEffect, useRef, useState } from 'react'
import { useSphere } from '@react-three/cannon'
import { useThree, useFrame } from '@react-three/fiber'
import { useKeyboardControls } from '@react-three/drei'
import { Vector3 } from 'three'

export const Controls = {
    forward: 'forward',
    backward: 'backward',
    left: 'left',
    right: 'right',
    jump: 'jump',
} as const
export type Controls = typeof Controls[keyof typeof Controls]

const SPEED = 8
const JUMP_FORCE = 6

function HumanModel({ animationSpeed }: { animationSpeed: number }) {
    const group = useRef<THREE.Group>(null)
    const [limbAngle, setLimbAngle] = useState(0)

    useFrame((_, delta) => {
        setLimbAngle(prev => prev + animationSpeed * delta * 10)
        if (group.current) {
            // Bobbing
            group.current.position.y = Math.sin(limbAngle * 2) * 0.1 - 0.5
        }
    })

    const armLegRot = Math.sin(limbAngle) * 0.5

    return (
        <group ref={group}>
            {/* Head */}
            <mesh position={[0, 0.7, 0]}>
                <boxGeometry args={[0.3, 0.3, 0.3]} />
                <meshStandardMaterial color="#f0c090" />
            </mesh>
            {/* Eyes */}
            <mesh position={[0.08, 0.75, 0.12]}>
                <boxGeometry args={[0.05, 0.05, 0.05]} />
                <meshStandardMaterial color="black" />
            </mesh>
            <mesh position={[-0.08, 0.75, 0.12]}>
                <boxGeometry args={[0.05, 0.05, 0.05]} />
                <meshStandardMaterial color="black" />
            </mesh>

            {/* Body */}
            <mesh position={[0, 0.2, 0]}>
                <boxGeometry args={[0.35, 0.7, 0.2]} />
                <meshStandardMaterial color="#3355cc" />
            </mesh>

            {/* Arms */}
            <mesh position={[0.25, 0.4, 0]} rotation={[armLegRot, 0, 0]}>
                <boxGeometry args={[0.12, 0.5, 0.12]} />
                <meshStandardMaterial color="#3355cc" />
            </mesh>
            <mesh position={[-0.25, 0.4, 0]} rotation={[-armLegRot, 0, 0]}>
                <boxGeometry args={[0.12, 0.5, 0.12]} />
                <meshStandardMaterial color="#3355cc" />
            </mesh>

            {/* Legs */}
            <mesh position={[0.1, -0.4, 0]} rotation={[-armLegRot, 0, 0]}>
                <boxGeometry args={[0.14, 0.6, 0.14]} />
                <meshStandardMaterial color="#111" />
            </mesh>
            <mesh position={[-0.1, -0.4, 0]} rotation={[armLegRot, 0, 0]}>
                <boxGeometry args={[0.14, 0.6, 0.14]} />
                <meshStandardMaterial color="#111" />
            </mesh>
        </group>
    )
}

export function Player({ onPositionChange }: { onPositionChange?: (z: number) => void }) {
    const { camera } = useThree()
    const [ref, api] = useSphere(() => ({
        mass: 1,
        type: 'Dynamic',
        position: [0, 5, 0],
        fixedRotation: true,
        angularDamping: 1,
        linearDamping: 0,
        args: [0.5]
    }))

    const velocity = useRef([0, 0, 0])
    useEffect(() => api.velocity.subscribe((v) => (velocity.current = v)), [api.velocity])

    const pos = useRef([0, 0, 0])
    useEffect(() => api.position.subscribe((p) => {
        pos.current = p
        onPositionChange?.(p[2])
    }), [api.position, onPositionChange])

    const [, get] = useKeyboardControls<Controls>()
    const [moving, setMoving] = useState(false)

    const modelRef = useRef<THREE.Group>(null)

    useFrame(() => {
        // 3RD PERSON CAMERA LOGIC
        // Camera is offset behind the player
        // We need to rotate the offset based on MOUSE movement (PointerLock)
        // Actually, PointerLockControls usually rotates the CAMERA itself.
        // If we want 3rd person, we usually orbit around the player.
        // But PointerLockControls controls the camera looking direction.

        // Strategy:
        // 1. Let PointerLockControls rotate the camera object as usual.
        // 2. But forcing the camera POSITION to be offset from the player, based on that rotation.

        // Calculate the ideal position behind the player
        // e.g., 4 units behind (negative local Z of camera?) NO, camera looks down -Z. So behind is +Z.
        const offset = new Vector3(0, 1.5, 4)
        offset.applyEuler(new THREE.Euler(0, camera.rotation.y, 0)) // Rotate offset by camera Yaw (only Y)

        const targetPos = new Vector3(pos.current[0], pos.current[1], pos.current[2]).add(offset)

        // Lerp camera position for smoothness
        camera.position.lerp(targetPos, 0.1)

        // Ensure camera looks at specific point (slightly above player)
        // Note: PointerLockControls fights `lookAt` if we aren't careful.
        // Actually, PointerLockControls modifies camera.rotation.
        // If we modify camera.position, that's fine.

        // PROBLEM: If we use PointerLockControls, it assumes FPS rotation (rotating the camera in place).
        // In TPS, moving mouse usually rotates the ORBIT angle.
        // Standard PointerLockControls might feel weird for TPS if not modified to orbit.
        // But let's try just following the player position.

        // Correct TPS with PointerLock:
        // Mouse movement rotates a "Pivot", camera is child of pivot?
        // Or we just calculate position based on spherical coordinates.
        // FOR PROTOTYPE:
        // Let's stick to a simpler "Follow Camera" where camera rotation controls direction.

        // 2. Handle Movement
        const { forward, backward, left, right, jump } = get()

        const direction = new THREE.Vector3()
        const frontVector = new THREE.Vector3(0, 0, Number(backward) - Number(forward))
        const sideVector = new THREE.Vector3(Number(left) - Number(right), 0, 0)

        direction
            .subVectors(frontVector, sideVector)
            .normalize()
            .multiplyScalar(SPEED)
            .applyEuler(new THREE.Euler(0, camera.rotation.y, 0))

        api.velocity.set(direction.x, velocity.current[1], direction.z)

        // Jump
        if (jump && Math.abs(velocity.current[1]) < 0.05) {
            api.velocity.set(velocity.current[0], JUMP_FORCE, velocity.current[2])
        }

        // Animation state
        const isMoving = direction.length() > 0.1
        setMoving(isMoving)

        // Rotate Character to face movement direction (if moving)
        if (isMoving && modelRef.current) {
            // We want the mesh to face the way we are moving
            // direction vector is in world space
            const angle = Math.atan2(direction.x, direction.z)
            modelRef.current.rotation.y = angle
        }
    })

    return (
        <group>
            <mesh ref={ref} visible={false}>
                <sphereGeometry args={[0.5]} />
            </mesh>
            <group ref={modelRef} position={[pos.current[0], pos.current[1], pos.current[2]]}>
                <HumanModel animationSpeed={moving ? 1 : 0} />
            </group>
        </group>
    )
}
