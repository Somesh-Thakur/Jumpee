
// Linear Congruential Generator (LCG) for deterministic results
let seed = Date.now()

export const setSeed = (s: number) => {
    seed = s % 2147483647
    if (seed <= 0) seed += 2147483646
}

export const getSeed = () => seed

export const random = () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
}

// Helper to get random ranges that respects the seed
export const randomRange = (min: number, max: number) => {
    return min + random() * (max - min)
}

// Convert string code to number seed
export const codeToSeed = (code: string): number => {
    let h = 0x811c9dc5
    for (let i = 0; i < code.length; i++) {
        h ^= code.charCodeAt(i)
        h = Math.imul(h, 0x01000193)
    }
    return h >>> 0
}
