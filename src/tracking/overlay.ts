import type { Detection, Mesh, Network, Point } from './protocol'

const mint = '#a0ffe2'
type Context = CanvasRenderingContext2D
type Pinch = (points: Point[], w: number, h: number, t: number) => boolean

function stroke(ctx: Context, path: Path2D, width: number, color: string, alpha: number) {
  ctx.lineWidth = width
  ctx.strokeStyle = color
  ctx.globalAlpha = alpha
  ctx.stroke(path)
}

function path(points: Point[], connections: Network) {
  const lines = new Path2D()
  for (const [start, end] of connections) {
    const a = points[start]
    const b = points[end]
    if (!a || !b) continue
    lines.moveTo(a.x, a.y)
    lines.lineTo(b.x, b.y)
  }
  return lines
}

function drawFace(ctx: Context, points: Point[], mesh: Mesh) {
  const ranges = [new Path2D(), new Path2D(), new Path2D()]
  const depths = points.map(p => p.z)
  const near = Math.min(...depths)
  const span = Math.max(...depths) - near || 1
  for (const [start, end] of mesh.triangles) {
    const a = points[start]
    const b = points[end]
    const z = ((a.z + b.z) * 0.5 - near) / span
    const lines = ranges[Math.min(2, Math.floor(z * 3))]
    lines.moveTo(a.x, a.y)
    lines.lineTo(b.x, b.y)
  }
  const width = Math.min(1, Math.max(0.45, span / 130))
  ranges.forEach((lines, i) => stroke(ctx, lines, width, mint, 0.44 - 0.13 * i))
  stroke(ctx, path(points, mesh.edges), 1, '#fff', 0.67)
  stroke(ctx, path(points, mesh.iris), 1.6, mint, 1)
}

function drawHand(ctx: Context, points: Point[], mesh: Mesh, pinched: boolean) {
  const joints = path(points, mesh.joints)
  stroke(ctx, joints, 3, '#112b21', 0.32)
  stroke(ctx, joints, 1.25, mint, 0.9)
  for (const [i, { x, y }] of points.entries()) {
    const tip = i === 4 || i === 8
    ctx.beginPath()
    ctx.arc(x, y, tip ? 4 : 2, 0, Math.PI * 2)
    ctx.fillStyle = tip ? mint : '#fff'
    ctx.fill()
  }
  const [a, b] = [points[4], points[8]]
  const ring = new Path2D()
  if (pinched) ring.arc((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, 17, 0, Math.PI * 2)
  else
    for (const p of [a, b]) {
      ring.moveTo(p.x + 8, p.y)
      ring.arc(p.x, p.y, 8, 0, Math.PI * 2)
    }
  stroke(ctx, ring, pinched ? 2.25 : 1, mint, pinched ? 1 : 0.7)
}

export function drawTracking(ctx: Context, mesh: Mesh, frame: Detection, mirror: boolean, pinch: Pinch) {
  const { canvas } = ctx
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  const ratio = Math.min(2, window.devicePixelRatio || 1)
  if (!w || !h) return
  if (canvas.width !== Math.round(w * ratio)) canvas.width = Math.round(w * ratio)
  if (canvas.height !== Math.round(h * ratio)) canvas.height = Math.round(h * ratio)
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  ctx.clearRect(0, 0, w, h)
  const scale = Math.max(w / frame.width, h / frame.height)
  const project = (p: Point) => ({
    x: w * 0.5 + (p.x - 0.5) * frame.width * scale * (mirror ? -1 : 1),
    y: h * 0.5 + (p.y - 0.5) * frame.height * scale,
    z: p.z * frame.width * scale,
  })
  const hand = frame.hand.map(project)
  const closed = pinch(hand, w, h, frame.time)
  if (frame.face.length >= 468) drawFace(ctx, frame.face.map(project), mesh)
  if (hand.length >= 21) drawHand(ctx, hand, mesh, closed)
}
