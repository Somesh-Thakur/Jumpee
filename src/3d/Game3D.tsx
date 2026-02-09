import { Canvas } from '@react-three/fiber'
import { PointerLockControls } from '@react-three/drei'
import { useState, useRef, useEffect } from 'react'
import { Player3D } from './Player3D'
import { Level3D } from './Level3D'
import { MobileControls } from '../components/MobileControls'

export function Game3D({ onBack }: { onBack: () => void }) {
    // State lifted up to Game3D so UI can access it outside Canvas
    const [score, setScore] = useState(0)
    const [gameOver, setGameOver] = useState(false)
    const [gameKey, setGameKey] = useState(0)
    const [isMobile, setIsMobile] = useState(false)
    const [mobileInput, setMobileInput] = useState<{ move: { x: number, y: number }, jump: boolean, look: { x: number, y: number } }>({
        move: { x: 0, y: 0 },
        jump: false,
        look: { x: 0, y: 0 }
    })

    // Detect Mobile
    useEffect(() => {
        const checkMobile = () => {
            return /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth < 800
        }
        setIsMobile(checkMobile())
        window.addEventListener('resize', () => setIsMobile(checkMobile()))
    }, [])

    // Mobile Handlers
    const handleMobileMove = (x: number, y: number) => {
        setMobileInput(prev => ({ ...prev, move: { x, y } }))
    }
    const handleMobileJump = () => {
        // Trigger Jump
        setMobileInput(prev => ({ ...prev, jump: true }))
        // Reset jump flag after a frame? Or let Player handle it.
        // Better: Dispatch 'keydown' Space
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }))
        setTimeout(() => {
            window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }))
        }, 100)
    }

    // For move, we need to continuously dispatch keys or update Player state directly.
    // Direct state update is better. We need to pass `mobileInput` to Player3D.

    const handleRestart = () => {
        setGameOver(false)
        setScore(0)
        setGameKey(prev => prev + 1)
    }

    // R to Restart...
    // ...

    return (
        <div className="w-full h-screen bg-black relative">
            <Canvas shadows camera={{ position: [0, 5, 10], fov: 50 }}>
                {/* ...Lights... */}
                <color attach="background" args={['#87CEEB']} />
                <ambientLight intensity={0.6} />
                <directionalLight position={[50, 100, 50]} intensity={1.5} castShadow shadow-mapSize={[2048, 2048]} />

                <mesh position={[100, 100, 100]} rotation={[0, 0, 0]}>
                    <boxGeometry args={[20, 20, 20]} />
                    <meshBasicMaterial color="#ffff00" />
                </mesh>

                {/* Only use PointerLock on Desktop */}
                {!isMobile && <PointerLockControls />}

                <GameContent
                    key={gameKey}
                    setScore={setScore}
                    setGameOver={setGameOver}
                    gameOver={gameOver}
                    mobileInput={mobileInput}
                    isMobile={isMobile}
                    setMobileInput={setMobileInput} // Pass setter to reset look delta
                />
            </Canvas>

            {/* UI Overlay */}
            <HtmlOverlay score={score} gameOver={gameOver} onBack={onBack} onRestart={handleRestart} />

            {/* Mobile Controls Overlay */}
            {isMobile && !gameOver && (
                <MobileControls
                    onMove={handleMobileMove}
                    onJump={handleMobileJump}
                    onLook={(dx, dy) => {
                        setMobileInput(prev => ({ ...prev, look: { x: dx, y: dy } }))
                    }}
                />
            )}
        </div>
    )
}

function GameContent({ setScore, setGameOver, gameOver, mobileInput, isMobile, setMobileInput }: any) {
    const [blocks, setBlocks] = useState<any[]>([])
    const playerZRef = useRef(0) // Track internally for generation trigger

    // Initial Generation
    useState(() => {
        const initialBlocks = []
        // Starting Area
        for (let x = -1; x <= 1; x++) {
            for (let z = -1; z <= 1; z++) {
                initialBlocks.push({ position: [x, -1, z], type: 'grass' })
            }
        }
        setBlocks(initialBlocks)
        // generateChunk(-2, 50) 
        // We need to use addBlocks but generationTip is a Ref, so we can just call it?
        // But addBlocks uses setBlocks(prev => ...).
        // Let's just call addBlocks(50) in a separate effect or just here?
        // But addBlocks relies on generationTip which is initialized to -2.

        // Actually, we can just call addBlocks(50) in the *next* effect, or just let the initial load effect do it.
        // Wait, I see a second useState below that calls addBlocks(50).
        // So I can just remove generateChunk call here.
    })


    // Correct Approach: Use a single Ref for the generation tip
    const generationTip = useRef({ x: 0, y: -1, z: -2 })

    // Helper to add blocks
    const addBlocks = (count: number) => {
        setBlocks(prev => {
            const output = [...prev]
            for (let i = 0; i < count; i++) {
                // Logic from before
                const jumptype = Math.random()
                if (jumptype < 0.6) {
                    generationTip.current.z -= (2 + Math.floor(Math.random() * 2))
                } else if (jumptype < 0.8) {
                    generationTip.current.y += 1
                    generationTip.current.z -= 2
                } else {
                    generationTip.current.y -= (1 + Math.floor(Math.random() * 2))
                    generationTip.current.z -= 3
                }

                generationTip.current.x += Math.floor(Math.random() * 3) - 1

                // Bounds check for gameplay sanity (don't go too wide)
                if (generationTip.current.x > 10) generationTip.current.x = 10
                if (generationTip.current.x < -10) generationTip.current.x = -10

                output.push({
                    position: [generationTip.current.x, generationTip.current.y, generationTip.current.z],
                    type: Math.random() > 0.9 ? 'gold' : (Math.random() > 0.8 ? 'wood' : (Math.random() > 0.7 ? 'stone' : 'grass'))
                })

                // Double block
                if (Math.random() > 0.7) {
                    output.push({
                        position: [generationTip.current.x + 1, generationTip.current.y, generationTip.current.z],
                        type: 'dirt'
                    })
                }
            }
            return output
        })
    }

    // Initial Load
    useState(() => {
        addBlocks(50)
    })

    // Infinite Gen Loop
    // We hook into the score update to trigger generation
    const handleSetScore = (s: number) => {
        setScore(s)
        playerZRef.current = -s

        // If player is within 30 blocks of the end, generate more
        // generationTip.current.z is negative (e.g. -150)
        // playerZ is negative (e.g. -140)
        // If (playerZ - tipZ) < 30

        if (Math.abs(playerZRef.current - generationTip.current.z) < 40) {
            addBlocks(20)
        }

        // Cleanup old blocks? (Performance optimization)
        // For now, let's keep them. 1-2k blocks is fine.
    }

    return (
        <>
            <Player3D
                blocks={blocks}
                setScore={handleSetScore}
                setGameOver={setGameOver}
                gameOver={gameOver}
                mobileInput={mobileInput}
                isMobile={isMobile}
                setMobileInput={setMobileInput}
            />
            <Level3D blocks={blocks} />
        </>
    )
}

function HtmlOverlay({ score, gameOver, onBack, onRestart }: any) {
    return (
        <div className="absolute inset-0 pointer-events-none">
            {/* HUD */}
            <div className="absolute top-4 left-4 text-white font-mono text-xl font-bold z-10 pointer-events-auto">
                SCORE: {Number.isNaN(score) ? 0 : score}
            </div>

            <button
                onClick={onBack}
                className="absolute top-4 right-4 bg-red-600 text-white px-4 py-2 rounded font-bold hover:bg-red-500 z-50 pointer-events-auto"
            >
                EXIT 3D
            </button>

            {/* GAMEOVER */}
            {gameOver && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-50 pointer-events-auto">
                    <div className="text-center">
                        <h1 className="text-6xl font-bold text-red-500 mb-4">GAME OVER</h1>
                        <p className="text-2xl text-white mb-8">Score: {score}</p>
                        <button
                            onClick={onRestart}
                            className="bg-white text-black px-8 py-4 rounded font-bold hover:bg-gray-200"
                        >
                            RESTART (R)
                        </button>
                    </div>
                </div>
            )}

            <div className="absolute bottom-4 left-4 text-white/50 font-mono text-sm">
                WASD = Move | SPACE = Jump | SHIFT = Sprint | R = Restart
            </div>

            {/* Crosshair */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-4 h-4 border-2 border-white/80 rounded-full mix-blend-difference" />
            </div>
        </div>
    )
}


