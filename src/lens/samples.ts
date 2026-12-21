import { BoxGeometry, BufferAttribute, BufferGeometry, InstancedBufferGeometry } from 'three'
import { lensUniforms, projection } from './displacement'

// One instanced box per sampled camera ray, no per-frame matrix uploads.
export function boxes() {
  const cube = new BoxGeometry()
  const tiles = new InstancedBufferGeometry()
  tiles.setIndex(cube.index)
  tiles.setAttribute('position', cube.attributes.position)
  tiles.setAttribute('normal', cube.attributes.normal)
  return tiles
}
export const maxSamples = 490
export function dots() {
  // Vertex IDs directly address the sensor lattice in the shader.
  const points = new BufferGeometry()
  points.setAttribute('position', new BufferAttribute(new Float32Array(maxSamples * maxSamples), 1))
  return points
}
const sampling =
  lensUniforms +
  projection +
  /* glsl */ `
  varying vec3 pigment;
  vec2 cellCenter(int index) {
    float i = float(index);
    return (vec2(mod(i,cells.x),floor(i/cells.x))+.5)/cells;
  }
  vec4 sampleCell(vec2 p) {
    vec2 q = sensor(p);
    vec2 map = texture2D(depthImage,q).rg;
    float d = mix(.5,map.r,confidence(q,map.g)*relief);
    float lod = max(0.,log2(frameSize.y*cover.y/cells.y) - .4);
    return vec4(textureLod(cameraImage,q,lod).rgb,d);
  }
`
export const boxVertex =
  sampling +
  /* glsl */ `
  varying vec2 faceUV;
  vec3 rotateBlock(vec3 v) {
    vec3 p = vec3(.89*v.x+.455*v.z,v.y,-.455*v.x+.89*v.z);
    return vec3(p.x,.93*p.y-.368*p.z,.368*p.y+.93*p.z);
  }
  void main(){
    vec2 p = cellCenter(gl_InstanceID);
    vec4 cell = sampleCell(p);
    float d = floor(cell.a*21.+.5)/21.;
    vec3 front = cameraPoint(p,d);
    vec2 unit = halfView()*(-2.*front.z)/cells;
    vec3 vertex = front + rotateBlock(position)*vec3(unit,unit.y)*.91;
    gl_Position = projectionMatrix * vec4(vertex,1.);
    vec3 lamp = normalize(vec3((light-.5)*2.,.55,.96));
    float diffuse = .68+.55*dot(rotateBlock(normal),lamp);
    vec3 paint = floor(cell.rgb*13.+.5)/13.;
    paint = mix(vec3(dot(paint,Y)),paint,1.16);
    pigment = grade(paint*diffuse*(.83+.31*d)+.021);
    faceUV = position.xy;
  }
`
export const boxFragment = /* glsl */ `
  varying vec3 pigment;
  varying vec2 faceUV;
  void main(){
    float lip = smoothstep(.32,.50,faceUV.y);
    gl_FragColor = vec4(pigment + lip*.052,1.);
  }
`
export const pointVertex =
  sampling +
  /* glsl */ `
  void main(){
    vec2 p = cellCenter(gl_VertexID);
    vec4 cell = sampleCell(p);
    float d = cell.a;
    vec3 pos = cameraPoint(p,d);
    // Offset the optical center slightly to expose gaps at depth edges.
    pos.x += .037 * halfView().x * relief;
    gl_Position = projectionMatrix * vec4(pos,1.);
    gl_Position.x -= .025 * relief * gl_Position.w;
    gl_PointSize = max(1.5,resolution.x/cells.x * (.85+.57*d));
    vec3 tint = mix(vec3(.18,.22,.47),vec3(.17,.94,.93),d);
    float y = dot(cell.rgb,Y);
    pigment = grade(cell.rgb*(1.05+.36*d)+tint*(.41-.27*y));
  }
`
export const pointFragment = /* glsl */ `
  varying vec3 pigment;
  void main() {
    vec2 p = 2.*gl_PointCoord-1.;
    float r = dot(p,p);
    if (r>1.) discard;
    float core = 1.-smoothstep(.19,.89,r);
    gl_FragColor = vec4(pigment*(.84+.31*core),core + .08*(1.-r));
  }
`
