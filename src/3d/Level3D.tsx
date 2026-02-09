import { Block } from './Block'

export function Level3D({ blocks }: { blocks: any[] }) {
    return (
        <>
            {blocks.map((b, i) => (
                <Block key={i} position={b.position} type={b.type} />
            ))}
        </>
    )
}
