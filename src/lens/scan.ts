import { Mesh, PlaneGeometry, ShaderMaterial } from 'three'
import type { IUniform } from 'three'
import { lensUniforms, surfaceVertex } from './displacement'

// Project a regular grid onto the actual reconstructed camera-space
// surface. Foreshortening follows the measured slopes and depth edges.
const scanFragment =
  lensUniforms +
  /* glsl */ `
  varying vec3 depthInfo, surfaceNormal, cameraSpace;
  float wire(float p) {
    float step = max(fwidth(p),.0001);
    float edge = abs(fract(p+.5)-.5);
    float coverage = 1.-smoothstep(.28,.99,edge/step);
    return coverage * (1.-smoothstep(.23,.8,step));
  }
  void main(){
    vec2 screen = gl_FragCoord.xy / resolution;
    vec3 rgb = texture2D(cameraImage,sensor(screen)).rgb;
    vec3 n = normalize(surfaceNormal);
    float near = depthInfo.x;
    float trust = depthInfo.y;
    // Fixed spacing in the virtual camera's relative coordinates.
    vec3 g = cameraSpace * 15.;
    float grid = max(wire(g.x),wire(g.y));
    float d = dot(n, normalize(vec3((light-.5)*2.5,.65,1.)));
    float detail = dot(rgb,Y);
    vec3 ink = vec3(.006,.046,.081);
    vec3 cyan = mix(vec3(.09,.66,.94),vec3(.35,1.,.77),near);
    vec3 base = ink + cyan*(.16 + .135*d + .18*near + .29*detail - .12*depthInfo.z);
    vec3 shade = base + cyan*(grid*(.45+.23*near) + wire(g.z*.38)*.18);
    gl_FragColor = vec4(mix(ink+detail*.21*cyan,shade,trust),1.);
  }
`

export function scanLayer(uniforms: Record<string, IUniform>, grid: number) {
  const geometry = new PlaneGeometry(2, 2, grid / 2, grid)
  const uv = geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setX(i, 0.5 + 0.5 * uv.getX(i))
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: surfaceVertex,
    fragmentShader: scanFragment,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  })
  const layer = new Mesh(geometry, material)
  layer.renderOrder = 1
  return layer
}
