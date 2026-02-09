import { useRef, useState } from 'react'

interface MobileControlsProps {
    onMove: (x: number, y: number) => void // x, y from -1 to 1
    onJump: () => void
    onLook: (dx: number, dy: number) => void
}

export function MobileControls({ onMove, onJump, onLook }: MobileControlsProps) {
    // const joystickRef = useRef<HTMLDivElement>(null) // Unused
    const [stickPos, setStickPos] = useState({ x: 0, y: 0 })
    const [touchId, setTouchId] = useState<number | null>(null)
    const originRef = useRef({ x: 0, y: 0 })

    // Joystick Logic
    const handleJoystickStart = (e: React.TouchEvent) => {
        if (touchId !== null) return
        const touch = e.changedTouches[0]
        setTouchId(touch.identifier)

        // Center of the joystick area
        const rect = e.currentTarget.getBoundingClientRect()
        originRef.current = {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2
        }

        updateJoystick(touch.clientX, touch.clientY)
    }

    const handleJoystickMove = (e: React.TouchEvent) => {
        if (touchId === null) return
        const touch = Array.from(e.changedTouches).find(t => t.identifier === touchId)
        if (touch) {
            updateJoystick(touch.clientX, touch.clientY)
        }
    }

    const handleJoystickEnd = (e: React.TouchEvent) => {
        if (touchId === null) return
        const touch = Array.from(e.changedTouches).find(t => t.identifier === touchId)
        if (touch) {
            setTouchId(null)
            setStickPos({ x: 0, y: 0 })
            onMove(0, 0)
        }
    }

    const updateJoystick = (clientX: number, clientY: number) => {
        const maxDist = 50 // Max radius
        let dx = clientX - originRef.current.x
        let dy = clientY - originRef.current.y

        const dist = Math.sqrt(dx * dx + dy * dy)

        if (dist > maxDist) {
            const ratio = maxDist / dist
            dx *= ratio
            dy *= ratio
        }

        setStickPos({ x: dx, y: dy })

        // Normalize output -1 to 1
        onMove(dx / maxDist, dy / maxDist)
    }

    // Look Logic
    const lastLook = useRef<{ x: number, y: number } | null>(null)

    // Jump Logic handled by simple button

    return (
        <div className="absolute inset-0 z-50 pointer-events-none flex select-none touch-none">
            {/* Left Zone: Joystick */}
            <div className="w-1/2 h-full relative pointer-events-auto flex items-end justify-start p-10">
                {/* Joystick Base */}
                <div
                    className="w-32 h-32 bg-white/10 rounded-full border border-white/30 relative flex items-center justify-center backdrop-blur-sm"
                    onTouchStart={handleJoystickStart}
                    onTouchMove={handleJoystickMove}
                    onTouchEnd={handleJoystickEnd}
                >
                    {/* Stick */}
                    <div
                        className="w-12 h-12 bg-white/50 rounded-full absolute"
                        style={{
                            transform: `translate(${stickPos.x}px, ${stickPos.y}px)`
                        }}
                    />
                </div>
            </div>

            {/* Right Zone: Look + Jump */}
            <div className="w-1/2 h-full relative pointer-events-auto">
                {/* Look Area (Invisible overlay) */}
                <div
                    className="absolute inset-0 z-10"
                    onTouchStart={(e) => {
                        const t = e.changedTouches[0]
                        lastLook.current = { x: t.clientX, y: t.clientY }
                    }}
                    onTouchMove={(e) => {
                        const t = e.changedTouches[0]
                        if (lastLook.current) {
                            const dx = t.clientX - lastLook.current.x
                            const dy = t.clientY - lastLook.current.y
                            onLook(dx, dy)
                            lastLook.current = { x: t.clientX, y: t.clientY }
                        }
                    }}
                    onTouchEnd={() => {
                        lastLook.current = null
                    }}
                />

                {/* Jump Button */}
                <button
                    className="absolute bottom-20 right-10 w-24 h-24 bg-white/20 rounded-full border-2 border-white/50 text-white font-bold active:bg-white/40 select-none z-50 backdrop-blur-md text-xl"
                    onTouchStart={(e) => {
                        e.preventDefault()
                        onJump()
                    }}
                >
                    JUMP
                </button>
            </div>
        </div>
    )
}
