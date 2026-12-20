import { useState, useEffect } from 'react'
export function usePlayback(path: string[], guided: boolean) {
  const [step, seek] = useState(0)
  const [playing, play] = useState(false)
  useEffect(() => {
    if (!playing) return
    if (step >= path.length - 1) {
      play(false)
      return
    }
    const id = setTimeout(() => seek(step + 1), guided ? 5300 : 1450)
    return () => clearTimeout(id)
  }, [playing, step, path, guided])
  return { step, seek, playing, play }
}
