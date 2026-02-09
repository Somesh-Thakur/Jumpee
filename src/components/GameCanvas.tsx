import { useRef, useEffect, useState } from 'react'
import { updatePhysics, handleJump, updatePlatforms } from '../game/physics'
import type { Player } from '../game/physics'
import { generateInitialLevel, spawnPlatform } from '../game/levelGen'
import { spawnParticles, updateParticles, drawParticles } from '../game/visuals'
import type { Particle } from '../game/visuals'
import { initAudio, playSound } from '../game/audio'
import { setSeed } from '../game/rng'

const SKINS = [
    { id: 'hotpink', name: 'Neon Pink', price: 0, color: 'hotpink' },
    { id: 'cyan', name: 'Cyber Blue', price: 10, color: 'cyan' },
    { id: 'gold', name: 'Golden God', price: 50, color: '#ffd700' },
    { id: 'ninja', name: 'Ninja Black', price: 100, color: '#000000' },
    { id: 'matrix', name: 'Matrix Green', price: 200, color: '#00ff00' },
    { id: 'rainbow', name: 'RGB GAMER', price: 500, color: 'rainbow' },
    { id: 'glitch', name: 'MISSINGNO', price: 666, color: 'glitch' },
    { id: 'ghost', name: 'Phantasm', price: 800, color: 'rgba(255,255,255,0.5)' },
    { id: 'fire', name: 'Inferno', price: 1000, color: 'fire' },
]

type HighScore = { name: string, score: number, date: string }

export function GameCanvas() {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const [score, setScore] = useState(0)
    const [gameState, setGameState] = useState<'start' | 'playing' | 'gameover'>('start')

    // PERSISTENT STATE
    const [coins, setCoins] = useState(() => parseInt(localStorage.getItem('parkour_coins') || '0'))
    const [inventory, setInventory] = useState<string[]>(() => JSON.parse(localStorage.getItem('parkour_inventory') || '["hotpink"]'))
    const [equippedSkin, setEquippedSkin] = useState(() => localStorage.getItem('parkour_equipped') || 'hotpink')
    const [highScores, setHighScores] = useState<HighScore[]>(() => JSON.parse(localStorage.getItem('parkour_highscores') || '[]'))

    // NEW: CONSUMABLES
    const [totems, setTotems] = useState(() => parseInt(localStorage.getItem('parkour_totems') || '0'))

    const [showShop, setShowShop] = useState(false)
    const [showLeaderboard, setShowLeaderboard] = useState(false)

    const [newHighScore, setNewHighScore] = useState(false)
    const [playerName, setPlayerName] = useState('')

    // REFS FOR NON-REACT STATE
    const state = useRef({
        player: {
            x: 100, y: 300, w: 30, h: 50,
            vx: 0, vy: 0,
            grounded: false, doubleJumped: false,
            wallSliding: false, wallDir: 0,
            dashing: false, dashTimer: 0, canDash: true,
            dashCooldown: 0,
            facing: 1,
            color: equippedSkin
        } as Player,
        platforms: generateInitialLevel(),
        particles: [] as Particle[],
        cameraX: 0
    })

    // Using a ref for input to avoid closure staleness in event listeners
    const inputRef = useRef({ jump: false, dash: false })
    const totemsRef = useRef(totems) // To access current totem count inside render loop without dependency

    // SAVE STATE
    useEffect(() => localStorage.setItem('parkour_coins', coins.toString()), [coins])
    useEffect(() => localStorage.setItem('parkour_inventory', JSON.stringify(inventory)), [inventory])
    useEffect(() => localStorage.setItem('parkour_equipped', equippedSkin), [equippedSkin])
    useEffect(() => localStorage.setItem('parkour_highscores', JSON.stringify(highScores)), [highScores])
    useEffect(() => {
        localStorage.setItem('parkour_totems', totems.toString())
        totemsRef.current = totems
    }, [totems])

    // SYNC COLOR
    useEffect(() => {
        state.current.player.color = SKINS.find(s => s.id === equippedSkin)?.color || 'hotpink'
    }, [equippedSkin])



    const startGame = () => {
        initAudio() // Initialize Audio Context
        // SEED LOGIC
        setSeed(Date.now())

        const color = SKINS.find(s => s.id === equippedSkin)?.color || 'hotpink'
        state.current.player = {
            x: 100, y: 300, w: 30, h: 50,
            vx: 0, vy: 0,
            grounded: false, doubleJumped: false,
            wallSliding: false, wallDir: 0,
            dashing: false, dashTimer: 0, canDash: true,
            dashCooldown: 0,
            facing: 1,
            color: color
        } as Player
        state.current.platforms = generateInitialLevel()
        state.current.particles = []
        state.current.cameraX = 0
        setScore(0)
        setGameState('playing')
        setShowShop(false)
        setShowLeaderboard(false)
        setNewHighScore(false)
    }

    const checkHighScore = (finalScore: number) => {
        if (finalScore > 0) {
            const qualifies = highScores.length < 5 || finalScore > highScores[highScores.length - 1].score
            if (qualifies) {
                setNewHighScore(true)
                setGameState('gameover')
                return
            }
        }
        setGameState('gameover')
    }

    const submitHighScore = () => {
        const name = playerName.trim() || 'Anonymous'
        const newScores = [...highScores, { name, score, date: new Date().toLocaleDateString() }]
            .sort((a, b) => b.score - a.score)
            .slice(0, 5)
        setHighScores(newScores)
        setNewHighScore(false)
        setPlayerName('')
        setShowLeaderboard(true)
    }

    // INPUT HANDLERS
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (newHighScore) return
            if (gameState === 'start') return
            if (gameState === 'gameover') {
                if (e.code === 'KeyR') startGame()
                return
            }
            if (e.code === 'Space' || e.code === 'ArrowUp') {
                const jumpEvent = handleJump(state.current.player)
                if (jumpEvent.didJump) playSound('jump')
                if (jumpEvent.didDoubleJump) playSound('double_jump')
                const p = state.current.player
                if (!p.wallSliding) spawnParticles(p.x + p.w / 2, p.y + p.h, 5, 'white', state.current.particles)
            }
            if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyZ') inputRef.current.dash = true
        }
        const handleKeyUp = (e: KeyboardEvent) => {
            if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyZ') inputRef.current.dash = false
        }
        const handleMouseDown = (e: MouseEvent) => {
            if (gameState !== 'playing') return
            if (showShop || showLeaderboard) return

            if (e.button === 2) inputRef.current.dash = true
            if (e.button === 0) {
                const jumpEvent = handleJump(state.current.player)
                if (jumpEvent.didJump) playSound('jump')
                if (jumpEvent.didDoubleJump) playSound('double_jump')
            }
        }
        const handleMouseUp = (e: MouseEvent) => {
            if (e.button === 2) inputRef.current.dash = false
        }
        const blockContext = (e: MouseEvent) => e.preventDefault()

        window.addEventListener('keydown', handleKeyDown)
        window.addEventListener('keyup', handleKeyUp)
        window.addEventListener('mousedown', handleMouseDown)
        window.addEventListener('mouseup', handleMouseUp)
        window.addEventListener('contextmenu', blockContext)
        return () => {
            window.removeEventListener('keydown', handleKeyDown)
            window.removeEventListener('keyup', handleKeyUp)
            window.removeEventListener('mousedown', handleMouseDown)
            window.removeEventListener('mouseup', handleMouseUp)
            window.removeEventListener('contextmenu', blockContext)
        }
    }, [gameState, newHighScore, showShop, showLeaderboard])

    // GAME LOOP
    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext('2d')
        if (!ctx) return

        let animationFrameId: number
        let lastTime = performance.now()

        const render = (time: number) => {
            const dt = Math.min((time - lastTime) / 1000, 0.1)
            lastTime = time
            const width = canvas.width = window.innerWidth
            const height = canvas.height = window.innerHeight
            const { player, platforms, particles } = state.current

            if (gameState === 'playing') {
                updatePlatforms(platforms, dt)
                const currentDist = Math.max(0, Math.floor(player.x / 100))
                // Speed increases by 5% every 100m, capped at 2.5x speed
                const speedMultiplier = Math.min(2.5, 1 + (currentDist / 2000))

                const events = updatePhysics(player, platforms, dt, inputRef.current, speedMultiplier)
                if (events.collectedCoins > 0) {
                    setCoins(c => c + events.collectedCoins)
                    playSound('coin')
                    spawnParticles(player.x, player.y, 10, 'gold', particles)
                }
                if (events.didDash) playSound('dash')
                if (events.didDie) playSound('die')

                // REVIVE LOGIC
                if (player.dead) {
                    if (totemsRef.current > 0) {
                        // USE TOTEM
                        setTotems(t => t - 1) // Trigger state update
                        totemsRef.current -= 1 // Update local ref immediately for this frame

                        player.dead = false
                        player.vy = -1200 // Super Jump launch
                        player.y = Math.min(player.y - 100, 400) // Teleport up if needed
                        player.grounded = false
                        player.canDash = true

                        // Effects
                        spawnParticles(player.x + 15, player.y + 25, 30, '#ffd700', particles) // Gold pop
                        spawnParticles(player.x + 15, player.y + 25, 30, '#33ff33', particles) // Green pop
                    } else {
                        // ACTUAL DEATH
                        spawnParticles(player.x, player.y, 50, 'red', particles)
                        checkHighScore(Math.floor(player.x / 100))
                    }
                }

                state.current.cameraX = player.x - width / 3

                updateParticles(particles, dt)
                if (player.dashing) spawnParticles(player.x, player.y + player.h / 2, 2, 'cyan', particles)
                if (player.color === 'fire') spawnParticles(player.x + Math.random() * player.w, player.y + Math.random() * player.h, 1, 'orange', particles)

                const lastPlat = platforms[platforms.length - 1]
                if (lastPlat.x < player.x + width + 500) {
                    platforms.push(...spawnPlatform(lastPlat))
                }
                if (platforms[0].x + platforms[0].w < state.current.cameraX - 100) platforms.shift()
                setScore(Math.floor(player.x / 100))
            }

            // DRAW BG
            ctx.fillStyle = '#111'; ctx.fillRect(0, 0, width, height)
            const paraX = state.current.cameraX * 0.5
            ctx.strokeStyle = '#222'; ctx.lineWidth = 2; ctx.beginPath()
            for (let i = 0; i < width; i += 100) { const x = (i - (paraX % 100)); ctx.moveTo(x, 0); ctx.lineTo(x, height) }
            ctx.stroke()

            ctx.save()
            ctx.translate(-state.current.cameraX, 0)

            // DRAW GHOSTS


            drawParticles(ctx, particles)

            for (const p of platforms) {
                if (p.state && !p.state.active) continue
                ctx.globalAlpha = (p.type === 'disappear' && p.state && p.state.timer > 0) ? (Math.sin(time / 50) + 1) / 2 : 1
                if (p.type === 'spike') {
                    ctx.fillStyle = '#ff0044'; ctx.beginPath(); ctx.moveTo(p.x, p.y + p.h); ctx.lineTo(p.x + p.w / 2, p.y); ctx.lineTo(p.x + p.w, p.y + p.h); ctx.fill()
                    ctx.shadowColor = 'red'; ctx.shadowBlur = 10; ctx.stroke(); ctx.shadowBlur = 0
                } else if (p.type === 'coin') {
                    ctx.fillStyle = 'gold'; ctx.beginPath(); ctx.arc(p.x + p.w / 2, p.y + p.h / 2, 10 + Math.sin(time / 100) * 2, 0, Math.PI * 2); ctx.fill()
                    ctx.shadowColor = 'gold'; ctx.shadowBlur = 10; ctx.stroke(); ctx.shadowBlur = 0
                } else {
                    ctx.fillStyle = p.color || 'white'; ctx.shadowBlur = 15; ctx.shadowColor = p.color || 'white'; ctx.fillRect(p.x, p.y, p.w, p.h); ctx.shadowBlur = 0
                }
                ctx.globalAlpha = 1
            }

            if (!player.dead) {
                let skinId = 'hotpink'
                const found = SKINS.find(s => s.color === player.color); if (found) skinId = found.id
                if (player.color === 'rainbow') skinId = 'rainbow'; if (player.color === 'glitch') skinId = 'glitch'; if (player.color === 'fire') skinId = 'fire'
                drawStickman(ctx, player.x, player.y, player.w, time, player.dashing, player.wallSliding, player.color || 'hotpink', skinId)

                // VISUAL DASH METER
                const barW = player.w + 10
                const barX = player.x - 5
                const barY = player.y + player.h + 10

                // Back bar
                ctx.fillStyle = '#333'
                ctx.fillRect(barX, barY, barW, 6)

                // Fill bar
                if (player.dashCooldown <= 0) {
                    ctx.fillStyle = 'cyan'
                    ctx.shadowColor = 'cyan'; ctx.shadowBlur = 10
                    ctx.fillRect(barX, barY, barW, 6)
                    ctx.shadowBlur = 0
                } else {
                    // Recharging (Progress)
                    const progress = 1 - (player.dashCooldown / 10)
                    ctx.fillStyle = '#0088aa'
                    ctx.fillRect(barX, barY, barW * progress, 6)
                }
            }
            ctx.restore()

            animationFrameId = requestAnimationFrame(render)
        }
        render(performance.now())
        return () => cancelAnimationFrame(animationFrameId)
    }, [gameState])

    const buyOrEquip = (skin: typeof SKINS[0]) => {
        if (inventory.includes(skin.id)) setEquippedSkin(skin.id)
        else if (coins >= skin.price) {
            setCoins(c => c - skin.price); setInventory(i => [...i, skin.id]); setEquippedSkin(skin.id)
        }
    }

    // BUY TOTEM
    const buyTotem = () => {
        if (coins >= 200) {
            setCoins(c => c - 200)
            setTotems(t => t + 1)
        }
    }

    const handleUiClick = (e: React.MouseEvent) => e.stopPropagation()

    // SHARED MODAL RENDER HELPERS
    const renderShop = () => (
        <div className="bg-slate-800 p-8 rounded-xl border-2 border-slate-600 relative pointer-events-auto shadow-2xl z-50 overflow-y-auto max-h-[80vh]">
            <h2 className="text-4xl font-bold mb-6 text-yellow-400">SKIN SHOP</h2>

            {/* POWERUPS SECTION */}
            <div className="mb-8 p-4 bg-slate-900 rounded-lg border border-slate-700">
                <h3 className="text-2xl font-bold text-green-400 mb-4">POWERUPS</h3>
                <div className="flex items-center justify-between bg-slate-800 p-4 rounded border border-slate-600">
                    <div className="flex items-center gap-4">
                        <div className="text-4xl">🧿</div>
                        <div>
                            <div className="font-bold text-white text-xl">Totem of Undying</div>
                            <div className="text-slate-400 text-sm">Auto-revive on death. One use.</div>
                        </div>
                    </div>
                    <button onClick={buyTotem} className="bg-green-600 hover:bg-green-500 text-white font-bold py-2 px-6 rounded transition-all active:scale-95">
                        BUY (200 ©)
                    </button>
                </div>
                <div className="mt-2 text-green-400 font-bold text-center">Owned: {totems}</div>
            </div>

            <div className="grid grid-cols-3 gap-4 mb-6">
                {SKINS.map(skin => {
                    const owned = inventory.includes(skin.id); const equipped = equippedSkin === skin.id
                    return (
                        <div key={skin.id} onClick={() => buyOrEquip(skin)}
                            className={`p-4 rounded border-2 cursor-pointer flex flex-col items-center group relative overflow-hidden ${equipped ? 'border-green-500 bg-green-500/20' : 'border-slate-500 hover:bg-white/10'}`}>
                            <div className="w-16 h-24 mb-2 relative">
                                <svg viewBox="0 0 50 80" className="w-full h-full overflow-visible drop-shadow-lg filter">
                                    <g stroke={skin.id === 'rainbow' ? 'url(#rainbowGrad)' : (skin.color === 'glitch' ? 'white' : skin.color)} strokeWidth="4" fill="none" strokeLinecap="round" className={skin.id === 'glitch' ? 'animate-pulse' : ''}>
                                        <defs><linearGradient id="rainbowGrad"><stop offset="0%" stopColor="red" /><stop offset="50%" stopColor="green" /><stop offset="100%" stopColor="blue" /></linearGradient></defs>
                                        <circle cx="25" cy="15" r="8" /><path d="M25 23 L25 50" /><path d="M25 50 L10 75 M25 50 L40 75" /><path d="M25 30 L10 50 M25 30 L40 50" />
                                    </g>
                                </svg>
                            </div>
                            <div className="font-bold text-center leading-tight text-white">{skin.name}</div>
                            <div className="text-xs mt-1 text-slate-300">{owned ? (equipped ? 'EQUIPPED' : 'OWNED') : `© ${skin.price}`}</div>
                        </div>
                    )
                })}
            </div>
            <div className="text-right font-bold text-yellow-400 mb-4">BALANCE: {coins} ©</div>
            <button onClick={() => setShowShop(false)} className="text-slate-400 hover:text-white underline cursor-pointer text-lg">Back</button>
        </div>
    )

    const renderLeaderboard = () => (
        <div className="bg-slate-800 p-8 rounded-xl border-2 border-slate-600 pointer-events-auto shadow-2xl z-50">
            <h2 className="text-4xl font-bold mb-6 text-blue-400">RANKINGS</h2>
            <div className="flex flex-col gap-2 mb-6 w-full">
                {highScores.length === 0 && <p className="text-slate-400">No runs yet.</p>}
                {highScores.map((h, i) => (
                    <div key={i} className="flex justify-between items-center bg-slate-900 p-3 rounded border border-slate-700">
                        <div className="flex items-center gap-4 text-white">
                            <span className={`font-mono text-xl w-6 ${i === 0 ? 'text-yellow-400' : i === 1 ? 'text-gray-300' : i === 2 ? 'text-amber-600' : 'text-slate-500'}`}>#{i + 1}</span>
                            <span className="font-bold text-lg uppercase tracking-wider">{h.name}</span>
                        </div>
                        <div className="flex flex-col text-right text-white">
                            <span className="font-bold text-xl">{h.score}m</span>
                            <span className="text-xs text-slate-500">{h.date}</span>
                        </div>
                    </div>
                ))}
            </div>
            <button onClick={() => { setShowLeaderboard(false); if (newHighScore) setNewHighScore(false) }} className="text-slate-400 hover:text-white underline cursor-pointer text-lg">Back</button>
        </div>
    )

    return (
        <>
            <canvas ref={canvasRef} className="block w-full h-full bg-slate-900 absolute top-0 left-0 z-0" />

            {/* HUD: Top Left */}
            <div className="absolute top-4 left-4 text-white font-mono text-xl select-none flex gap-6 z-10 pointer-events-none">
                <div className="font-bold drop-shadow-md">DIST: {score}m</div>
                <div className="text-yellow-400 font-bold flex items-center gap-2 drop-shadow-md">
                    <span className="text-2xl">©</span> {coins}
                </div>
                {/* TOTEM HUD */}
                {totems > 0 && (
                    <div className="text-green-400 font-bold flex items-center gap-2 drop-shadow-md animate-pulse">
                        <span className="text-2xl">🧿</span> {totems}
                    </div>
                )}

            </div>

            {/* HUD: Top Right (Controls) */}
            <div className="absolute top-4 right-4 text-white/70 font-mono text-sm text-right z-10 pointer-events-none select-none bg-black/20 p-2 rounded backdrop-blur-sm">
                <div>SPACE = Jump</div>
                <div>SHIFT = Dash</div>
                <div>R = Restart</div>
            </div>



            {/* FULLSCREEN OVERLAY (Start / GameOver / Modals) */}
            {/* TOUCH CONTROLS (Mobile Only) */}
            <div className="absolute bottom-4 left-4 right-4 flex justify-between z-30 pointer-events-none md:hidden">
                <button
                    className="pointer-events-auto w-24 h-24 bg-white/20 backdrop-blur rounded-full border-4 border-cyan-400 flex items-center justify-center active:bg-cyan-400/50 transition-all shadow-lg"
                    onTouchStart={(e) => { e.preventDefault(); inputRef.current.dash = true; playSound('dash') }}
                    onTouchEnd={(e) => { e.preventDefault(); inputRef.current.dash = false }}
                >
                    <span className="text-3xl">⚡</span>
                </button>

                <button
                    className="pointer-events-auto w-32 h-32 bg-white/20 backdrop-blur rounded-full border-4 border-pink-500 flex items-center justify-center active:bg-pink-500/50 transition-all shadow-lg"
                    onTouchStart={(e) => {
                        e.preventDefault()
                        const jumpEvent = handleJump(state.current.player)
                        if (jumpEvent.didJump) playSound('jump')
                        if (jumpEvent.didDoubleJump) playSound('double_jump')
                        const p = state.current.player
                        if (!p.wallSliding) spawnParticles(p.x + p.w / 2, p.y + p.h, 5, 'white', state.current.particles)
                    }}
                >
                    <span className="text-5xl">⬆️</span>
                </button>
            </div>

            {(gameState !== 'playing' || showShop || showLeaderboard) && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/80 backdrop-blur z-20" onClick={handleUiClick}>
                    <div className="relative pointer-events-auto flex flex-col items-center">

                        {/* START MENU MAIN */}
                        {gameState === 'start' && !showShop && !showLeaderboard && (
                            <div className="text-center animate-fade-in flex flex-col items-center perspective-container">
                                <TitleWithTilt />
                                <div className="flex flex-col gap-6 items-center mt-8">
                                    <button onClick={() => startGame()} className="group relative px-20 py-8 bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white font-black text-4xl rounded-2xl transform hover:scale-105 transition-all duration-300 border border-white/20 shadow-[0_0_50px_rgba(167,139,250,0.5)] hover:shadow-[0_0_80px_rgba(167,139,250,0.8)] overflow-hidden">
                                        <span className="relative z-10 drop-shadow-md tracking-wider">PLAY NOW</span>
                                        <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out clip-path-slant"></div>
                                        <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors duration-300"></div>
                                    </button>
                                    <div className="flex gap-6 w-full justify-center">
                                        <button onClick={() => setShowShop(true)} className="px-12 py-5 bg-black/40 hover:bg-black/60 text-white font-bold text-xl rounded-xl border border-white/10 hover:border-yellow-400/50 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 shadow-lg hover:shadow-yellow-400/20 flex items-center gap-2 group">
                                            <span>SKINS</span>
                                            <span className="group-hover:rotate-12 transition-transform duration-300 text-2xl">🛒</span>
                                        </button>
                                        <button onClick={() => setShowLeaderboard(true)} className="px-12 py-5 bg-black/40 hover:bg-black/60 text-white font-bold text-xl rounded-xl border border-white/10 hover:border-blue-400/50 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 shadow-lg hover:shadow-blue-400/20 flex items-center gap-2 group">
                                            <span>RANKS</span>
                                            <span className="group-hover:scale-125 transition-transform duration-300 text-2xl">🏆</span>
                                        </button>
                                    </div>

                                    {/* NICKNAME INPUT */}
                                    <div className="flex flex-col items-center">
                                        <label className="text-sm font-bold text-slate-400 mb-1">YOUR NAME</label>
                                        <input
                                            type="text"
                                            className="bg-black/40 text-white font-bold text-center text-xl p-2 rounded border border-white/20 outline-none focus:border-cyan-400 w-48 mb-4 uppercase"
                                            placeholder="PLAYER"
                                            value={playerName}
                                            onChange={e => setPlayerName(e.target.value.toUpperCase())}
                                            maxLength={8}
                                        />
                                    </div>

                                </div>
                            </div>
                        )}



                        {/* GAME OVER MAIN */}
                        {gameState === 'gameover' && !showShop && !showLeaderboard && !newHighScore && (
                            <div className="text-white text-center flex flex-col items-center">
                                <h1 className="text-7xl font-black mb-4 italic text-red-500 transform -rotate-3 drop-shadow-lg">GAME OVER</h1>
                                <p className="text-4xl mb-10 font-bold">Distance: {score}m</p>
                                <div className="flex flex-col gap-4 items-center w-80">
                                    <button onClick={() => startGame()} className="w-full text-xl bg-white text-black px-8 py-4 rounded font-bold hover:bg-gray-200 cursor-pointer shadow-lg">RESTART (R)</button>
                                    <button onClick={() => setShowShop(true)} className="w-full text-xl bg-yellow-500 text-black px-8 py-4 rounded font-bold hover:bg-yellow-400 cursor-pointer shadow-lg">SHOP 🛒</button>
                                    <button onClick={() => setShowLeaderboard(true)} className="w-full text-xl bg-blue-600 text-white px-8 py-4 rounded font-bold hover:bg-blue-500 cursor-pointer shadow-lg">LEADERBOARD 🏆</button>
                                </div>
                            </div>
                        )}

                        {/* NEW HIGH SCORE INPUT */}
                        {newHighScore && (
                            <div className="bg-slate-800 p-8 rounded-xl border-4 border-yellow-400 animate-bounce-in shadow-2xl pointer-events-auto z-50">
                                <h2 className="text-4xl font-black mb-4 text-yellow-400 text-center">NEW HIGH SCORE!</h2>
                                <p className="text-2xl mb-6 text-center text-white">You ran {score}m!</p>
                                <input
                                    autoFocus
                                    type="text"
                                    placeholder="ENTER NAME"
                                    maxLength={10}
                                    className="w-full bg-black text-white text-center text-3xl font-mono p-4 rounded border-2 border-slate-600 focus:border-white outline-none mb-4 uppercase"
                                    value={playerName}
                                    onChange={e => setPlayerName(e.target.value)}
                                    onKeyDown={e => e.key === 'Enter' && submitHighScore()}
                                />
                                <button onClick={submitHighScore} className="w-full px-8 py-3 bg-green-500 text-white font-bold text-xl rounded hover:bg-green-400 cursor-pointer shadow-lg">SUBMIT</button>
                            </div>
                        )}



                        {/* GLOBAL MODALS */}
                        {showShop && renderShop()}
                        {showLeaderboard && renderLeaderboard()}

                    </div>
                </div>
            )}
        </>
    )
}

function drawStickman(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, time: number, dashing: boolean, wallSliding: boolean, color: string, skinId: string) {
    let drawColor = color
    let offX = 0; let offY = 0
    if (skinId === 'rainbow') { drawColor = `hsl(${(time / 5) % 360}, 100%, 50%)`; ctx.shadowColor = drawColor; ctx.shadowBlur = 10 }
    if (skinId === 'glitch') { drawColor = Math.random() > 0.9 ? 'white' : 'lime'; offX = (Math.random() - 0.5) * 5; offY = (Math.random() - 0.5) * 5; ctx.shadowColor = 'lime'; ctx.shadowBlur = 5 }
    if (skinId === 'ghost') { ctx.globalAlpha = 0.5; ctx.shadowColor = 'white'; ctx.shadowBlur = 15 }
    if (skinId === 'fire') { drawColor = `hsl(${10 + Math.random() * 40}, 100%, 50%)`; ctx.shadowColor = 'red'; ctx.shadowBlur = 20 }

    const centerX = x + offX + w / 2; const startY = y + offY
    ctx.strokeStyle = dashing ? 'white' : drawColor; ctx.lineWidth = 4; ctx.lineCap = 'round'
    if (dashing && skinId !== 'ghost' && skinId !== 'rainbow') { ctx.shadowColor = drawColor; ctx.shadowBlur = 20 }

    ctx.beginPath(); ctx.arc(centerX, startY + 10, 8, 0, Math.PI * 2); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(centerX, startY + 18); ctx.lineTo(centerX, startY + 35); ctx.stroke()
    if (wallSliding) { ctx.beginPath(); ctx.moveTo(centerX, startY + 35); ctx.lineTo(centerX + 10, startY + 45); ctx.stroke() }
    else { const run = Math.sin(time / 40) * 10; ctx.beginPath(); ctx.moveTo(centerX, startY + 35); ctx.lineTo(centerX - 10 + run, startY + 50); ctx.moveTo(centerX, startY + 35); ctx.lineTo(centerX + 10 - run, startY + 50); ctx.stroke() }
    const arm = Math.cos(time / 40) * 10
    ctx.beginPath(); ctx.moveTo(centerX, startY + 22); ctx.lineTo(centerX - 10 - arm, startY + 30); ctx.moveTo(centerX, startY + 22); ctx.lineTo(centerX + 10 + arm, startY + 30); ctx.stroke()
    ctx.shadowBlur = 0; ctx.globalAlpha = 1
}

function TitleWithTilt() {
    const ref = useRef<HTMLHeadingElement>(null)

    useEffect(() => {
        const handleMove = (e: MouseEvent) => {
            if (!ref.current) return
            const { clientX, clientY } = e
            const { innerWidth, innerHeight } = window
            const x = (clientX - innerWidth / 2) / 25
            const y = (clientY - innerHeight / 2) / 25
            ref.current.style.transform = `perspective(1000px) rotateX(${-y}deg) rotateY(${x}deg) rotateZ(-2deg)`
        }
        window.addEventListener('mousemove', handleMove)
        return () => window.removeEventListener('mousemove', handleMove)
    }, [])

    return (
        <h1 ref={ref} className="text-9xl font-black mb-6 italic text-transparent bg-clip-text bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-500 drop-shadow-2xl filter transition-transform duration-75 ease-out will-change-transform" style={{ textShadow: '0 0 50px rgba(255,0,255,0.5)', transform: 'perspective(1000px) rotateZ(-2deg)' }}>
            JUMPEE
        </h1>
    )
}
