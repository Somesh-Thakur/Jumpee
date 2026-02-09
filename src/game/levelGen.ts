import type { Rect } from './physics'
import { random } from './rng'

export function generateInitialLevel(): Rect[] {
    return [
        { x: 0, y: 500, w: 1000, h: 50, color: '#33ff33', type: 'normal' },
    ]
}

export function spawnPlatform(lastPlat: Rect): Rect[] {
    const newItems: Rect[] = []

    // Gaps and Pos logic
    const gap = 100 + random() * 150
    const yDiff = (random() - 0.5) * 200
    let y = lastPlat.y + yDiff
    y = Math.min(Math.max(y, 200), 700)
    const w = 200 + random() * 300

    // Platform
    const isDisappear = random() < 0.15
    const isMoving = !isDisappear && random() < 0.2 // 20% Chance if not ghost
    const type = isDisappear ? 'disappear' : 'normal'
    let color = isDisappear ? '#ffff00' : 'cyan'

    // params for moving
    let vx = 0; let minX; let maxX
    if (isMoving) {
        vx = 100 // Patrol Speed
        minX = lastPlat.x + lastPlat.w + gap
        maxX = minX + 300 // Patrol Range
        color = '#ff55ff' // Purple for moving
    }

    const platform: Rect = {
        x: lastPlat.x + lastPlat.w + gap,
        y: y,
        w: w,
        h: 40,
        color: color,
        type: type,
        state: isDisappear ? { timer: 0, active: true } : undefined,
        vx: vx,
        minX: minX,
        maxX: maxX
    }
    newItems.push(platform)

    // Spikes
    if (!isDisappear && random() < 0.2 && w > 100) {
        newItems.push({
            x: platform.x + (random() * (w - 60)) + 30,
            y: platform.y - 30,
            w: 30,
            h: 30,
            color: 'red',
            type: 'spike'
        })
    }

    // COINS (30% chance)
    if (random() < 0.3) {
        // Spawn a row of 3 coins
        for (let i = 0; i < 3; i++) {
            newItems.push({
                x: platform.x + w / 2 + (i * 40) - 40,
                y: platform.y - 80 - (Math.sin(i) * 20), // slight arc
                w: 20,
                h: 20,
                color: 'gold',
                type: 'coin',
                state: { active: true, timer: 0 }
            })
        }
    }

    return newItems
}
