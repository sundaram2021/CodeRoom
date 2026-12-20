import * as T from 'three'
export function lights(scene: T.Scene) {
  const key = new T.DirectionalLight(0xffe8bf, 2.04)
  key.position.set(-4, 8, 4)
  const fill = new T.DirectionalLight(0x9ce1ef, 1.18)
  fill.position.set(6, 4, 1)
  const rim = new T.DirectionalLight(0x7affec, 1.83)
  rim.position.set(-3, 4, -6)
  scene.add(new T.HemisphereLight(0xdaf3ff, 0x48676c, 1.19), key, fill, rim)
}
export function grid() {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
    varying vec2 world;
    void main() {
      vec4 p=modelMatrix*vec4(position,1.);
      world=p.xz;gl_Position=projectionMatrix*viewMatrix*p;
    }`,
    fragmentShader: `
    varying vec2 world;
    void main(){
      vec2 p=world*1.68;
      vec2 dx=max(vec2(.001),fwidth(p));
      vec2 q=abs(fract(p+.5)-.5)/dx;
      vec2 l=abs(fract(p/4.+.5)-.5)*4./dx;
      float d=(1.-smoothstep(.24,1.12,length(q)))*.28;
      float line=(1.-smoothstep(0.,.85,min(l.x,l.y)))*.078;
      float fade=1.-smoothstep(7.,31.,length(world));
      gl_FragColor=vec4(.33,.62,.64,(d+line)*fade);
    }`,
  })
  const plane = new T.Mesh(new T.PlaneGeometry(180, 180), mat)
  plane.rotation.x = -Math.PI / 2
  plane.position.y = -0.52
  return plane
}
export function gradient() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [pct, opacity] of [
    [0, 1],
    [0.25, 0.82],
    [0.46, 0.45],
    [0.75, 0.09],
    [1, 0],
  ]) {
    g.addColorStop(pct, 'rgba(255,255,255,' + opacity + ')')
  }
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(c)
}
export function pool(texture: T.Texture, color: string, size: number, opacity: number) {
  const mat = new T.MeshBasicMaterial({
    color,
    map: texture,
    transparent: true,
    depthWrite: false,
    opacity,
    blending: color === 'black' ? T.NormalBlending : T.AdditiveBlending,
  })
  const plane = new T.Mesh(new T.PlaneGeometry(size, size), mat)
  plane.rotation.x = -Math.PI / 2
  plane.position.y = -0.065
  return plane
}
export function dispose(root: T.Object3D) {
  root.traverse(obj => {
    if (obj instanceof T.Mesh || obj instanceof T.Points || obj instanceof T.Line) {
      obj.geometry.dispose()
      for (const mat of [obj.material].flat()) mat.dispose()
    }
  })
}
