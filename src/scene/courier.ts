import * as T from 'three'
import { Kit, dark, white, steel } from '../models/kit'
import { gold, mint } from '../data/palette'
import type { Visual } from './visual'

// A single batched courier follows the currently selected stage. It sleeps at rest.
export function courier(scene: T.Scene, centers: Record<string, T.Vector3>) {
  const k = new Kit(mint)
  k.box(gold, 0, -0.15, 0, 0.31, 0.28, 0.32, 0.031)
  k.box(white, 0, -0.145, 0.158, 0.104, 0.27, 0.023)
  k.box(white, 0, 0.127, 0, 0.53, 0.22, 0.43, 0.068)
  k.box(dark, 0, 0.123, 0.206, 0.39, 0.134, 0.067, 0.034)
  for (const x of [-1, 1]) {
    k.box(mint, 0.107 * x, 0.133, 0.24, 0.076, 0.037, 0.012, 0, true)
    for (const z of [-1, 1]) {
      k.tube(steel, [0, 0.13, 0], [0.362 * x, 0.209, 0.303 * z], 0.037)
      k.cyl(dark, 0.362 * x, 0.21, 0.303 * z, 0.122, 0.091)
      k.ring(mint, 0.362 * x, 0.266, 0.303 * z, 0.158, 0.017)
    }
  }
  const drone = k.assemble()
  const ring = new T.Mesh(
    new T.RingGeometry(0.285, 0.332, 32),
    new T.MeshBasicMaterial({ color: mint, transparent: true, opacity: 0.85 }),
  )
  ring.rotation.x = -Math.PI / 2
  scene.add(drone, ring)
  const origin = new T.Vector3(),
    dest = new T.Vector3()
  let current = '',
    time = -1
  function update(v: Visual, instant: boolean) {
    const center = centers[v.selected]
    ring.visible = drone.visible = Boolean(center)
    if (!center) return
    dest.copy(center).add(new T.Vector3(1.33, 2.02, 0.19))
    ring.position.copy(center).add(new T.Vector3(1.33, 0.32, 0.19))
    ring.material.color.set(v.failed.has(v.selected) ? '#ff657d' : mint)
    if (!current || instant) {
      drone.position.copy(dest)
      time = -1
    } else if (current !== v.selected) {
      origin.copy(drone.position)
      time = performance.now()
    }
    current = v.selected
  }
  function travel(now: number) {
    if (time < 0) return false
    const t = Math.min(1, Math.max(0, (now - time) / 860)),
      ease = t * t * (3 - 2 * t)
    drone.position.lerpVectors(origin, dest, ease)
    drone.position.y += Math.sin(ease * Math.PI) * 1.29
    drone.rotation.y = ease * Math.PI * 2
    drone.rotation.z = 0.22 * Math.sin(t * Math.PI * 2)
    ring.material.opacity = 0.41 + 0.5 * t
    if (t >= 1) time = -1
    return true
  }
  function move(id: string) {
    if (id !== current) return
    drone.position.copy(centers[id]).add(new T.Vector3(1.33, 2.02, 0.19))
    ring.position.copy(centers[id]).add(new T.Vector3(1.33, 0.32, 0.19))
    time = -1
  }
  return {
    update,
    travel,
    move,
    get flying() {
      return time >= 0
    },
  }
}
