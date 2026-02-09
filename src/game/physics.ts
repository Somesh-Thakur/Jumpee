export type Rect = {
    x: number
    y: number
    w: number
    h: number
    color?: string
    type?: 'normal' | 'spike' | 'disappear' | 'coin'
    state?: { timer: number; active: boolean }
    vx?: number
    vy?: number
    minX?: number; maxX?: number
    minY?: number; maxY?: number
}

export type Player = Rect & {
    vx: number
    vy: number
    grounded: boolean
    doubleJumped: boolean
    dead?: boolean
    wallSliding: boolean
    wallDir: -1 | 1 | 0
    dashing: boolean
    dashTimer: number
    canDash: boolean
    dashCooldown: number
    facing: 1 | -1
}

export const GRAVITY = 1500
export const JUMP_FORCE = -700
export const WALL_JUMP_FORCE = { x: 500, y: -600 }
export const SPEED = 400
export const WALL_SLIDE_SPEED = 100
export const DASH_SPEED = 1000
export const DASH_DURATION = 0.2

export function checkAABB(a: Rect, b: Rect) {
    if (b.state && !b.state.active) return false
    return (
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y
    )
}

// Now returns an object with events
export type PhysicsEvents = {
    collectedCoins: number
    didJump: boolean
    didDoubleJump: boolean
    didDash: boolean
    didDie: boolean
}

export function updatePhysics(player: Player, platforms: Rect[], dt: number, input: { jump: boolean, dash: boolean }, speedMultiplier: number = 1): PhysicsEvents {
    const events: PhysicsEvents = {
        collectedCoins: 0,
        didJump: false,
        didDoubleJump: false,
        didDash: false,
        didDie: false
    }

    if (player.dead) return events

    // --- DASH LOGIC ---
    if (player.dashCooldown > 0) player.dashCooldown -= dt

    if (input.dash && player.dashCooldown <= 0 && !player.dashing) {
        player.dashing = true
        player.dashTimer = DASH_DURATION
        player.dashCooldown = 10 // 10s Delay
        player.canDash = false
        player.canDash = false
        player.vx = player.facing * (DASH_SPEED * speedMultiplier)
        player.vy = 0
        events.didDash = true
    }

    if (player.dashing) {
        player.dashTimer -= dt
        player.x += player.vx * dt
        // Collect coins while dashing too!
        for (const plat of platforms) {
            if (plat.type === 'coin') {
                if (checkAABB(player, plat)) {
                    if (!plat.state) plat.state = { active: false, timer: 0 }
                    if (plat.state.active) {
                        plat.state.active = false
                        events.collectedCoins++
                    }
                }
            }
        }

        if (player.dashTimer <= 0) {
            player.dashing = false
            player.vx = 0
        } else {
            return events
        }
    }

    // --- NORMAL PHYSICS ---
    player.vy += GRAVITY * dt
    player.x += (SPEED * speedMultiplier) * dt
    player.y += player.vy * dt

    player.grounded = false
    player.wallSliding = false
    player.wallDir = 0

    // Update Obstacles
    for (const plat of platforms) {
        if (plat.type === 'disappear' && plat.state && plat.state.active) {
            if (plat.state.timer > 0) {
                plat.state.timer -= dt
                if (plat.state.timer <= 0) plat.state.active = false
            }
        }
    }

    // Collision
    for (const plat of platforms) {
        // COINS 
        if (plat.type === 'coin') {
            if (checkAABB(player, plat)) {
                if (!plat.state) plat.state = { active: false, timer: 0 }
                if (plat.state.active) {
                    plat.state.active = false
                    events.collectedCoins++
                }
            }
            continue
        }


        if (checkAABB(player, plat)) {
            if (plat.type === 'spike') {
                player.dead = true
                events.didDie = true
                return events
            }

            // --- SOLID COLLISION RESOLUTION ---
            const overlapX = Math.min(player.x + player.w, plat.x + plat.w) - Math.max(player.x, plat.x)
            const overlapY = Math.min(player.y + player.h, plat.y + plat.h) - Math.max(player.y, plat.y)

            if (overlapX > overlapY) {
                // Vertical fix
                if (player.vy > 0 && player.y < plat.y) {
                    // Landed on top
                    player.y = plat.y - player.h
                    player.vy = 0
                    player.grounded = true
                    player.doubleJumped = false
                    // Carry player
                    if (plat.vx) player.x += plat.vx * dt

                    if (plat.type === 'disappear' && plat.state && plat.state.timer === 0) {
                        plat.state.timer = 0.5
                    }
                } else if (player.vy < 0 && player.y > plat.y) {
                    // Hit head
                    player.y = plat.y + plat.h
                    player.vy = 0
                }
            } else {
                // Horizontal fix (Wall)
                if (player.x < plat.x) {
                    // Hit LEFT side of wall
                    player.x = plat.x - player.w
                    player.wallSliding = true
                    player.wallDir = 1

                    if (player.vy > 0) {
                        player.vy = Math.min(player.vy, WALL_SLIDE_SPEED)
                        player.doubleJumped = false
                        // player.canDash = true // Removed: Dash is now cooldown based
                    }
                }
            }
        }
    }

    // Update canDash based on cooldown
    player.canDash = player.dashCooldown <= 0

    if (player.y > 1000) {
        player.dead = true
        events.didDie = true
    }

    return events
}

export function updatePlatforms(platforms: Rect[], dt: number) {
    for (const p of platforms) {
        if (p.vx) {
            p.x += p.vx * dt
            if (p.minX !== undefined && p.maxX !== undefined) {
                if (p.x < p.minX) { p.x = p.minX; p.vx *= -1 }
                if (p.x > p.maxX) { p.x = p.maxX; p.vx *= -1 }
            }
        }
        if (p.vy) {
            p.y += p.vy * dt
            if (p.minY !== undefined && p.maxY !== undefined) {
                if (p.y < p.minY) { p.y = p.minY; p.vy *= -1 }
                if (p.y > p.maxY) { p.y = p.maxY; p.vy *= -1 }
            }
        }
    }
}

export function handleJump(player: Player): { didJump: boolean; didDoubleJump: boolean } {
    if (player.grounded) {
        player.vy = JUMP_FORCE
        return { didJump: true, didDoubleJump: false }
    } else if (player.wallSliding) {
        player.vy = WALL_JUMP_FORCE.y
        return { didJump: true, didDoubleJump: false }
    } else if (!player.doubleJumped) {
        player.vy = JUMP_FORCE * 0.8
        player.doubleJumped = true
        return { didJump: false, didDoubleJump: true }
    }
    return { didJump: false, didDoubleJump: false }
}
