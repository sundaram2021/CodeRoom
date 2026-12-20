import { beacon } from '../models/boutique'
import { courier } from './courier'
import { neighborhood } from './neighborhood'
import { makeLens } from './lens'
import { projectLabels } from './labels'
import * as T from 'three'
import { layout } from '../graph/layout'
import { colors } from '../data/palette'
import { build } from '../models/build'
import { lights, grid, gradient, pool, dispose } from './surfaces'
import { packets } from './packets'
import { connections } from './connections'
import { floorPoint, makeView, type Movement } from './view'
import type { Room } from '../graph/types'
import { gestures } from './gesture'
import type { Visual } from './visual'

export function renderRoom(
  host: HTMLElement,
  room: Room,
  portrait: boolean,
  choose: (id: string) => void,
  onZoom: (n: number) => void,
) {
  const canvas = document.createElement('canvas')
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'default' })
  host.prepend(canvas)
  const scene = new T.Scene()
  const positions = layout(room, portrait)
  const view = makeView(positions, !!room.stage)
  lights(scene)
  scene.add(grid())
  const glow = gradient()
  const centers = Object.fromEntries(room.nodes.map(p => [p.id, floorPoint(positions[p.id])]))
  const actor = room.stage === 'order' ? courier(scene, centers) : undefined
  const meshes: T.Mesh[] = []
  const parts = room.nodes.map((p, index) => {
    const obj = build(p, index, room)
    obj.position.copy(centers[p.id])
    const h = colors[p.shape]
    const aura = pool(glow, h, 4.65, 0.24)
    const shadow = pool(glow, 'black', 4.4, 0.95)
    shadow.position.y = -0.49
    aura.position.y = -0.39
    const band = new T.Mesh(
      new T.RingGeometry(1.69, 1.74, 72),
      new T.MeshBasicMaterial({ color: h, transparent: true, opacity: 0.91 }),
    )
    band.scale.setScalar((1 / obj.scale.x) * 0.98)
    band.rotation.x = -Math.PI / 2
    band.position.y = 0.02
    const label = host.querySelector<HTMLElement>('[data-node="' + p.id + '"]')!
    const surfaces = obj.children as T.Mesh<T.BufferGeometry, T.MeshPhongMaterial>[]
    const solids = surfaces.slice()
    solids.forEach(m => {
      meshes.push(m)
      m.userData.id = p.id
    })
    const crown = room.stage === 'raft' ? beacon() : undefined
    if (crown) obj.add(crown)
    obj.add(shadow, aura, band)
    scene.add(obj)
    return { obj, label, crown, id: p.id, h, band, aura, solids }
  })
  const flow = connections(scene, room.edges, centers)
  const neighbors = neighborhood(parts, centers, positions, portrait, view, flow.rebuild)
  const lens = makeLens(host, flow.routes, view)
  let isolated = false
  const traffic = packets(host, flow.routes, view)
  const ray = new T.Raycaster(),
    mouse = new T.Vector2()
  function hit(x: number, y: number) {
    const rect = canvas.getBoundingClientRect()
    mouse.set(((x - rect.left) / rect.width) * 2 - 1, 1 - ((y - rect.top) / rect.height) * 2)
    ray.setFromCamera(mouse, view.camera)
    return ray.intersectObjects(meshes, false).find(hit => hit.object.parent?.visible)?.object.userData.id ?? ''
  }
  let dirty = true,
    animating = true,
    frame = 0,
    prev = 0,
    clock = 0
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  function invalidate() {
    dirty = true
    if (!frame) frame = requestAnimationFrame(draw)
  }
  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight
    if (!w || !h) return
    const dpr = Math.min(devicePixelRatio, 1.8, Math.sqrt(2600000 / (w * h)))
    renderer.setPixelRatio(dpr)
    renderer.setSize(w, h, false)
    view.resize(w, h)
    traffic.resize(w, h)
    invalidate()
  }
  function draw(now: number) {
    frame = 0
    const elapsed = now - prev
    const move = room.edges.length > 0 && animating && !motion.matches && !document.hidden
    if (actor?.travel(now)) dirty = true
    if (view.travel(now)) dirty = true
    if (dirty || elapsed >= 14) {
      if (move) clock += Math.min(100, elapsed) * 0.001
      prev = now
      if (dirty) {
        projectLabels(parts, view)
        onZoom(Math.round(view.zoom * 100))
        traffic.project()
        if (isolated) lens.project()
        renderer.render(scene, view.camera)
        dirty = false
      }
      traffic.animate(clock)
    }
    if (move || view.flying || actor?.flying) frame = requestAnimationFrame(draw)
  }
  const sizing = new ResizeObserver(resize)
  sizing.observe(host)
  resize()
  function drag(id: string, x: number, y: number) {
    const point = centers[id].clone().sub(view.delta(x, y))
    if (
      Object.entries(centers).some(
        ([key, p]) => key !== id && neighbors.visible(key) && p.distanceTo(point) < 2.88,
      )
    )
      return
    centers[id].copy(point)
    actor?.move(id)
    parts.find(p => p.id === id)!.obj.position.copy(point)
    flow.rebuild(id, new Set(parts.filter(p => p.obj.visible).map(p => p.id)))
  }
  const release = gestures(canvas, view, hit, choose, invalidate, drag)
  document.addEventListener('visibilitychange', invalidate)
  motion.addEventListener('change', invalidate)
  return {
    update(v: Visual, moving: boolean, isolate = false) {
      isolated = isolate
      neighbors.change(v, isolated)
      animating = moving
      actor?.update(v, motion.matches || !moving)
      parts.forEach(({ solids, band, h, aura, id, obj, crown }) => {
        const leader = id === v.leader
        if (crown) crown.visible = leader
        obj.visible = !isolated || v.focus.has(id)
        const active = leader || v.selected === id || v.failed.has(id) || v.weakest === id
        const dim = v.emphasis && !v.focus.has(id)
        const hue = leader ? v.color : v.failed.has(id) ? '#ff375f' : v.weakest === id ? '#ff7844' : h
        const brightness = dim ? 0.24 : v.failed.has(id) ? 0.47 : 1
        solids.forEach(m => m.material.color.setScalar(brightness))
        band.visible = active
        band.material.color.set(hue)
        aura.material.color.set(hue)
        aura.material.opacity = active ? 0.53 : dim ? 0.013 : 0.136
      })
      flow.update(v, isolated)
      invalidate()
    },
    control(cmd: Movement, id?: string) {
      if (cmd === 'reset') {
        neighbors.reset()
        for (const p of parts) actor?.move(p.id)
      }
      view.control(cmd, id ? centers[id] : undefined, motion.matches || !animating)
      invalidate()
    },
    destroy() {
      release()
      cancelAnimationFrame(frame)
      sizing.disconnect()
      document.removeEventListener('visibilitychange', invalidate)
      motion.removeEventListener('change', invalidate)
      traffic.destroy()
      dispose(scene)
      glow.dispose()
      renderer.dispose()
      canvas.remove()
      renderer.forceContextLoss()
    },
  }
}
