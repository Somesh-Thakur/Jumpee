import { useState } from 'react'
import { GameCanvas } from './components/GameCanvas'
import { Game3D } from './3d/Game3D'
import InstallButton from './components/InstallButton'

export default function App() {
  const [mode, setMode] = useState<'menu' | '2d' | '3d'>('menu')

  return (
    <>
      <InstallButton />
      {mode === '2d' && (
        <div className="w-full h-screen overflow-hidden bg-slate-900 relative">
          <GameCanvas />
          <button
            onClick={() => setMode('menu')}
            className="absolute top-4 right-20 bg-slate-800/50 text-white px-4 py-2 rounded hover:bg-slate-700 z-50 text-xs"
          >
            MENU
          </button>
        </div>
      )}

      {mode === '3d' && <Game3D onBack={() => setMode('menu')} />}

      {mode === 'menu' && (
        <div className="w-full h-screen bg-slate-900 flex flex-col items-center justify-center text-white">
          <h1 className="text-8xl font-black mb-12 bg-gradient-to-r from-pink-500 to-cyan-500 text-transparent bg-clip-text">Jumpee</h1>

          <div className="flex gap-8">
            <button
              onClick={() => setMode('2d')}
              className="group relative w-64 h-80 bg-slate-800 rounded-2xl border-4 border-slate-700 hover:border-cyan-400 transition-all hover:scale-105 overflow-hidden flex flex-col items-center justify-center gap-4"
            >
              <div className="text-6xl">🏃</div>
              <div className="font-bold text-3xl">2D MODE</div>
              <div className="text-slate-400">The Classic Experience</div>
            </button>

            <button
              onClick={() => setMode('3d')}
              className="group relative w-64 h-80 bg-slate-800 rounded-2xl border-4 border-slate-700 hover:border-pink-500 transition-all hover:scale-105 overflow-hidden flex flex-col items-center justify-center gap-4"
            >
              <div className="text-6xl">🧊</div>
              <div className="font-bold text-3xl">3D MODE</div>
              <div className="text-slate-400">New Dimension</div>
            </button>
          </div>
        </div>
      )}
    </>
  )
}
