export type Particle = {
    x: number
    y: number
    vx: number
    vy: number
    life: number
    maxLife: number
    color: string
    size: number
}

export function spawnParticles(x: number, y: number, count: number, color: string, list: Particle[]) {
    for (let i = 0; i < count; i++) {
        const speed = Math.random() * 100 + 50
        const angle = Math.random() * Math.PI * 2
        list.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 1.0,
            maxLife: 1.0,
            color,
            size: Math.random() * 4 + 2
        })
    }
}

export function updateParticles(particles: Particle[], dt: number) {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]
        p.life -= dt * 2 // Fade out speed
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.vy += 500 * dt // Gravity

        if (p.life <= 0) {
            particles.splice(i, 1) // Remove dead
        }
    }
}

export function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]) {
    for (const p of particles) {
        ctx.globalAlpha = p.life
        ctx.fillStyle = p.color
        ctx.fillRect(p.x, p.y, p.size, p.size)
    }
    ctx.globalAlpha = 1.0
}
