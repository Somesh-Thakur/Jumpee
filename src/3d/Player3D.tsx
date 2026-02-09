import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { playSound } from '../game/audio'
import { Hand } from './Hand'

const SPEED = 6 // Faster walking
const SPRINT_SPEED = 9 // Faster sprinting
const JUMP_FORCE = 10
const GRAVITY = 30

export function Player3D({ blocks, setScore, setGameOver, gameOver, mobileInput, isMobile, setMobileInput }: any) {
    const { camera } = useThree()
    const meshRef = useRef<THREE.Mesh>(null)

    // Physics State
    const position = useRef(new THREE.Vector3(0, 5, 0))
    const velocity = useRef(new THREE.Vector3(0, 0, 0))
    const isGrounded = useRef(false)

    // View State
    // const [isFirstPerson, setIsFirstPerson] = useState(true) // Always 1st person now

    // Input state
    const keys = useRef<{ [key: string]: boolean }>({})

    // Euler for camera rotation (Pitch and Yaw)
    const cameraEuler = useRef(new THREE.Euler(0, 0, 0, 'YXZ'))

    useEffect(() => {
        // Initialize Euler from camera (if it was set by other means)
        cameraEuler.current.setFromQuaternion(camera.quaternion)
    }, [])

    useEffect(() => {
        const down = (e: KeyboardEvent) => {
            keys.current[e.code] = true
            // if (e.code === 'KeyC') {
            //     setIsFirstPerson(prev => !prev)
            // }
        }
        const up = (e: KeyboardEvent) => keys.current[e.code] = false
        window.addEventListener('keydown', down)
        window.addEventListener('keyup', up)
        return () => {
            window.removeEventListener('keydown', down)
            window.removeEventListener('keyup', up)
        }
    }, [])

    useFrame((_, dt) => {
        if (gameOver || !meshRef.current) return

        const delta = Math.min(dt, 0.1)

        // 1. Camera Rotation (Mobile)
        if (isMobile && mobileInput && (mobileInput.look.x !== 0 || mobileInput.look.y !== 0)) {
            const sensitivity = 0.005
            cameraEuler.current.y -= mobileInput.look.x * sensitivity
            cameraEuler.current.x -= mobileInput.look.y * sensitivity

            // Clamp pitch
            cameraEuler.current.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, cameraEuler.current.x))

            camera.quaternion.setFromEuler(cameraEuler.current)

            // Reset look delta
            setMobileInput((prev: any) => ({ ...prev, look: { x: 0, y: 0 } }))
        } else if (!isMobile) {
            // PointerLock controls handles camera, but we might want to sync our Euler tracker
            // actually we don't need to sync back unless we switch modes dynamically.
        }

        // 1. Apply Gravity
        velocity.current.y -= GRAVITY * delta

        // 2. Input Movement (Camera Relative)
        const moveDir = new THREE.Vector3(0, 0, 0)

        // Get Camera Direction (XZ plane only)
        const forward = new THREE.Vector3(0, 0, -1)
        forward.applyQuaternion(camera.quaternion)
        forward.y = 0
        forward.normalize()

        const right = new THREE.Vector3(1, 0, 0)
        right.applyQuaternion(camera.quaternion)
        right.y = 0
        right.normalize()

        // Desktop Input
        if (keys.current['ArrowUp'] || keys.current['KeyW']) moveDir.add(forward)
        if (keys.current['ArrowDown'] || keys.current['KeyS']) moveDir.sub(forward)
        if (keys.current['ArrowLeft'] || keys.current['KeyA']) moveDir.sub(right)
        if (keys.current['ArrowRight'] || keys.current['KeyD']) moveDir.add(right)

        // Mobile Input
        if (isMobile && mobileInput) {
            // Joystick Y is negative up usually, but our logic above:
            // Up (Drag up) -> negative dy -> wait, my joystick logic:
            // clientY - center. If I drag UP, clientY is SMALLER, so dy is NEGATIVE.
            // On joystick: Up should be Forward.
            // So negative Y = Forward.

            const joyX = mobileInput.move.x
            const joyY = mobileInput.move.y

            // Forward/Back
            if (Math.abs(joyY) > 0.1) {
                // joyY is negative for UP.
                // We want Add Forward if Negative.
                moveDir.add(forward.clone().multiplyScalar(-joyY))
            }
            // Left/Right
            if (Math.abs(joyX) > 0.1) {
                moveDir.add(right.clone().multiplyScalar(joyX))
            }
        }

        if (moveDir.length() > 0) moveDir.normalize()

        // Sprinting?
        // Mobile auto-sprint if pushed full? Or add a sprint button.
        // Let's say max joystick = sprint.
        let currentSpeed = SPEED
        if (keys.current['ShiftLeft']) currentSpeed = SPRINT_SPEED
        if (isMobile && mobileInput) {
            // Calculate magnitude
            const mag = Math.sqrt(mobileInput.move.x ** 2 + mobileInput.move.y ** 2)
            if (mag > 0.8) currentSpeed = SPRINT_SPEED
        }

        // Minecraft Movement: Snappy, no inertia
        velocity.current.x = moveDir.x * currentSpeed
        velocity.current.z = moveDir.z * currentSpeed

        // 3. Jump (Minecraft Style: Fixed height)
        if ((keys.current['Space']) && isGrounded.current) {
            velocity.current.y = JUMP_FORCE
            isGrounded.current = false
            playSound('jump')
        }

        // Mobile Jump is handled via window dispatch 'Space', so keys.current['Space'] will catch it!

        // 4. Collision Detection (Block based)
        const nextPos = position.current.clone()
        nextPos.x += velocity.current.x * delta
        nextPos.y += velocity.current.y * delta
        nextPos.z += velocity.current.z * delta

        let onGround = false

        // Check blocks
        // This is O(N) where N is blocks. For 200 blocks it's fine.
        // For larger worlds we need a spatial hash/chunk map.
        if (blocks) {
            for (const b of blocks) {
                const [bx, by, bz] = b.position

                // Player AABB (0.6 width, 1.8 height)
                // Block AABB (1 width, 1 height)

                // Simple checking: Treat player as point at feet for ground check
                // And simple radius for horizontal

                // Horizontal Check
                if (nextPos.x > bx - 0.8 && nextPos.x < bx + 0.8 &&
                    nextPos.z > bz - 0.8 && nextPos.z < bz + 0.8) {

                    const topY = by + 0.5 // Block top is at center Y + 0.5

                    // Vertical Check: Falling onto block
                    const feetY = nextPos.y - 1

                    // Landing logic
                    if (velocity.current.y <= 0) {
                        if (feetY <= topY + 0.1 && feetY >= topY - 0.5) {
                            nextPos.y = topY + 1
                            velocity.current.y = 0
                            onGround = true

                            // Thud if falling hard
                            if (velocity.current.y < -15) playSound('thud')
                        }
                    }
                }
            }
        }

        // Void Trigger
        if (nextPos.y < -30) {
            setGameOver(true)
            playSound('die')
            velocity.current.set(0, 0, 0)
        }

        if (onGround) isGrounded.current = true
        else isGrounded.current = false

        // Apply
        position.current.copy(nextPos)

        // 5. Camera & Visuals
        meshRef.current.position.copy(position.current)

        // Always First Person
        camera.position.x = position.current.x
        camera.position.z = position.current.z
        camera.position.y = position.current.y + 0.6

        // Hide player mesh
        meshRef.current.visible = false

        // Score (Distance)
        setScore(Math.floor(-position.current.z))
    })

    return (
        <>
            <mesh ref={meshRef} visible={false}>
                {/* Invisible collider box or wrapper */}
            </mesh>
            {/* First Person Hand - Always Visible */}
            <group position={camera.position} rotation={camera.rotation}>
                {/* We need to portal this or just stick it to camera? 
                        The camera is controlled by PointerLock, so we can just put it as a child of the camera object usually?
                        But in R3F, camera is not easily parentable unless we wrap it.
                        
                        However, we are updating camera position manually in useFrame for 3rd person, but for 1st person PointerLock controls it.
                        PointerLock adds the camera to a "Controls" object.
                        
                        Alternative: Create a HUD scene. 
                        
                        Simplest hack: Put the Hand in a <createPortal> to the camera? No.
                        
                        Let's try simply parenting it to the camera if we can access it.
                        Actually, let's just use <drei/Hud> if needed, or simple position update.
                        
                        Wait, if we use primitives we can attach to camera.
                        
                        For now, let's use a simple approach: 
                        We can't easily put it "inside" the camera because PointerLock controls the camera node.
                        
                        Let's try putting it in the scene and updating its position/rotation to match camera every frame.
                    */}
                <HandWrapper />
            </group>
        </>
    )
}

function HandWrapper() {
    const { camera } = useThree()
    const group = useRef<THREE.Group>(null)
    const keys = useRef<{ [key: string]: boolean }>({})

    // Listen to keys for "isMoving" check
    useEffect(() => {
        const down = (e: KeyboardEvent) => keys.current[e.code] = true
        const up = (e: KeyboardEvent) => keys.current[e.code] = false
        window.addEventListener('keydown', down)
        window.addEventListener('keyup', up)
        return () => {
            window.removeEventListener('keydown', down)
            window.removeEventListener('keyup', up)
        }
    }, [])

    useFrame(() => {
        if (group.current) {
            group.current.position.copy(camera.position)
            group.current.quaternion.copy(camera.quaternion)
        }
    })

    const isMoving = keys.current['KeyW'] || keys.current['KeyA'] || keys.current['KeyS'] || keys.current['KeyD'] || keys.current['ArrowUp'] || keys.current['ArrowDown'] || keys.current['ArrowLeft'] || keys.current['ArrowRight']

    return (
        <group ref={group}>
            <Hand isMoving={!!isMoving} />
        </group>
    )
}
