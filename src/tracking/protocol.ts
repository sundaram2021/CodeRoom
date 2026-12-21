export type Network = [number, number][]
export type Point = { x: number; y: number; z: number }

export type Mesh = {
  triangles: Network
  edges: Network
  iris: Network
  joints: Network
}

export type Detection = {
  face: Point[]
  hand: Point[]
  width: number
  height: number
  time: number
}

export type Signal = { mesh: Mesh } | { frame: Detection } | { error: true }
export type Request = { bitmap: ImageBitmap; time: number }
