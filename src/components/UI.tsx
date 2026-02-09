export function UI() {
    return (
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none flex flex-col justify-between p-4">
            <div className="text-white/50 font-mono select-none">
                <h1 className="text-xl font-bold">PARKOUR PROTOTYPE</h1>
                <p className="text-sm">WASD to move | SPACE to jump | Click to look</p>
            </div>

            {/* Crosshair */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                <div className="w-2 h-2 bg-white rounded-full opacity-50" />
            </div>

            <div className="text-right text-white/30 text-xs">
                v0.1.0
            </div>
        </div>
    )
}
