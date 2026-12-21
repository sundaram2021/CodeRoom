import { ChevronsLeftRight, MoveHorizontal } from 'lucide-react'
import { useState } from 'react'

export function Preview() {
  const [split, move] = useState(53)
  const [ready, set] = useState(false)
  return (
    <figure>
      <div className={'example' + (ready ? ' revealed' : '')}>
        <img src="/studio.jpg" alt="Sunlit living room with a sofa, plants and a coffee table" />
        <img
          alt="3D surface estimate of the sample room"
          src="/studio-mesh.webp"
          onLoad={() => set(true)}
          style={{ clipPath: 'inset(0 0 0 ' + split + '%)' }}
        />
        <div className="frame-labels">
          <span>Camera</span>
          {ready && <span>3D mesh</span>}
        </div>
        {ready && (
          <>
            <div className="seam" style={{ left: split + '%' }}>
              <i>
                <ChevronsLeftRight />
              </i>
            </div>
            <input
              type="range"
              min="4"
              max="96"
              aria-label="Compare the photo with its estimated depth mesh"
              value={split}
              onChange={e => move(e.currentTarget.valueAsNumber)}
            />
          </>
        )}
      </div>
      <figcaption>
        <span>Sample scene</span>
        {ready && (
          <span>
            <MoveHorizontal /> Slide to compare
          </span>
        )}
      </figcaption>
    </figure>
  )
}
