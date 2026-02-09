
import * as THREE from 'three'

// Generators

// Dirt: Brown with noise
const generateDirt = () => {
    const canvas = document.createElement('canvas')
    canvas.width = 16; canvas.height = 16
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#795548' // Base brown
    ctx.fillRect(0, 0, 16, 16)

    // Add noise
    for (let i = 0; i < 60; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? '#5D4037' : '#8D6E63'
        ctx.fillRect(Math.floor(Math.random() * 16), Math.floor(Math.random() * 16), 1, 1)
    }
    return new THREE.CanvasTexture(canvas)
}

// Grass Top: Green with variations
const generateGrassTop = () => {
    const canvas = document.createElement('canvas')
    canvas.width = 16; canvas.height = 16
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#567d46' // Base green
    ctx.fillRect(0, 0, 16, 16)

    // Add noise
    for (let i = 0; i < 80; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? '#456638' : '#699656'
        ctx.fillRect(Math.floor(Math.random() * 16), Math.floor(Math.random() * 16), 1, 1)
    }
    return new THREE.CanvasTexture(canvas)
}

// Grass Side: Dirt bottom, Green top with "drips"
const generateGrassSide = () => {
    const canvas = document.createElement('canvas')
    canvas.width = 16; canvas.height = 16
    const ctx = canvas.getContext('2d')!

    // 1. Dirt Background
    ctx.fillStyle = '#795548'
    ctx.fillRect(0, 0, 16, 16)
    for (let i = 0; i < 60; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? '#5D4037' : '#8D6E63'
        ctx.fillRect(Math.floor(Math.random() * 16), Math.floor(Math.random() * 16), 1, 1)
    }

    // 2. Grass Top Overlay (Top 3-4 pixels)
    ctx.fillStyle = '#567d46'
    ctx.fillRect(0, 0, 16, 3)

    // 3. Drips
    for (let x = 0; x < 16; x++) {
        if (Math.random() > 0.5) {
            const dripLen = Math.floor(Math.random() * 3) + 1
            ctx.fillStyle = Math.random() > 0.5 ? '#567d46' : '#456638'
            ctx.fillRect(x, 3, 1, dripLen)
        }
    }

    return new THREE.CanvasTexture(canvas)
}

// Stone: Grey with noise
const generateStone = () => {
    const canvas = document.createElement('canvas')
    canvas.width = 16; canvas.height = 16
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#757575'
    ctx.fillRect(0, 0, 16, 16)

    for (let i = 0; i < 60; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? '#616161' : '#9E9E9E'
        ctx.fillRect(Math.floor(Math.random() * 16), Math.floor(Math.random() * 16), 1, 1)
    }
    return new THREE.CanvasTexture(canvas)
}

// Wood: Vertical stripes
const generateWood = () => {
    const canvas = document.createElement('canvas')
    canvas.width = 16; canvas.height = 16
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#8D6E63'
    ctx.fillRect(0, 0, 16, 16)

    // Stripes
    for (let x = 0; x < 16; x += 2) {
        ctx.fillStyle = '#6D4C41'
        ctx.fillRect(x, 0, 1, 16)
        // Noise inside stripes
        if (Math.random() > 0.5) ctx.fillRect(x + 1, Math.floor(Math.random() * 16), 1, 2)
    }
    return new THREE.CanvasTexture(canvas)
}

// Gold: Yellow/Orange
const generateGold = () => {
    const canvas = document.createElement('canvas')
    canvas.width = 16; canvas.height = 16
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#FFD700'
    ctx.fillRect(0, 0, 16, 16)

    // Sparkles
    for (let i = 0; i < 20; i++) {
        ctx.fillStyle = '#FFF176'
        const x = Math.floor(Math.random() * 16)
        const y = Math.floor(Math.random() * 16)
        ctx.fillRect(x, y, 1, 1)
        ctx.fillStyle = '#FBC02D'
        ctx.fillRect(x + 1, y + 1, 1, 1)
    }
    // Border?
    ctx.strokeStyle = '#F57F17'
    ctx.lineWidth = 1
    ctx.strokeRect(0.5, 0.5, 15, 15)

    return new THREE.CanvasTexture(canvas)
}

// Generate once
const tDirt = generateDirt()
tDirt.magFilter = THREE.NearestFilter; tDirt.minFilter = THREE.NearestFilter

const tGrassTop = generateGrassTop()
tGrassTop.magFilter = THREE.NearestFilter; tGrassTop.minFilter = THREE.NearestFilter

const tGrassSide = generateGrassSide()
tGrassSide.magFilter = THREE.NearestFilter; tGrassSide.minFilter = THREE.NearestFilter

const tStone = generateStone()
tStone.magFilter = THREE.NearestFilter; tStone.minFilter = THREE.NearestFilter

const tWood = generateWood()
tWood.magFilter = THREE.NearestFilter; tWood.minFilter = THREE.NearestFilter

const tGold = generateGold()
tGold.magFilter = THREE.NearestFilter; tGold.minFilter = THREE.NearestFilter


export const TEXTURES = {
    dirt: tDirt,
    grassTop: tGrassTop,
    grassSide: tGrassSide,
    stone: tStone,
    wood: tWood,
    gold: tGold
}
