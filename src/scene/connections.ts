import * as T from 'three'
import type {Link} from '../graph/types'
import {linkId} from '../graph/paths'
import type {Visual} from './visual'
type Centers=Record<string,T.Vector3>
function cable(edge:Link,centers:Centers){
  const a=centers[edge.from],b=centers[edge.to]
  const d=a.distanceTo(b)
  function bend(t:number){
    const m=a.clone().lerp(b,.5)
    m.x+=(b.z-a.z)*t
    m.z-=(b.x-a.x)*t
    const curve=new T.QuadraticBezierCurve3(a,m,b)
    const pts=curve.getPoints(Math.ceil(d*2))
    const collisions=Object.values(centers).filter(p=>p!==a&&p!==b&&pts.some(x=>x.distanceTo(p)<1.17))
    return {curve,score:collisions.length+Math.abs(t)}
  }
  return [0,.27,-.27,.51,-.51].map(bend).sort((a,b)=>a.score-b.score)[0].curve
}
export function connections(scene:T.Scene,edges:Link[],centers:Centers,glow:T.Texture){
  const routes=edges.map((edge,i)=>{
    const curve=cable(edge,centers)
    const length=curve.getLength()
    const line=new T.Mesh(new T.TubeGeometry(curve,32,.027,5),new T.MeshBasicMaterial({transparent:true}))
    line.position.y=.038
    scene.add(line)
    const dot=new T.Mesh(new T.SphereGeometry(.06,8,6),new T.MeshBasicMaterial())
    const sprite=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
    sprite.scale.set(.58,.58,1)
    dot.add(sprite);scene.add(dot)
    const halo=new T.Mesh(new T.TubeGeometry(curve,32,.087,5),
      new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
    halo.position.y=.036;scene.add(halo)
    return {curve,line,dot,sprite,halo,edge,i,length,active:false,blocked:false}
  })
  function update(v:Visual){
    for (const r of routes){
      const key=linkId(r.edge)
      r.active=v.hot.has(key);r.blocked=v.failed.has(r.edge.to)||v.failed.has(r.edge.from)
      const color=r.blocked?'#ff526c':r.active?v.color:'#9981fa'
      const alpha=v.emphasis&&!r.active&&!r.blocked?.15:1
      r.line.material.color.set(color)
      r.line.material.opacity=(r.active||r.blocked?1:.68)*alpha
      r.dot.material.color.set(r.active?'#ffffff':'#ddd5ff')
      r.dot.visible=alpha===1&&!r.blocked
      r.halo.material.color.set(color);r.halo.material.opacity=(r.active?.29:.085)*alpha
      r.sprite.material.color.set(color)
      r.dot.scale.setScalar(r.active?1.52:1)
    }
  }
  function animate(t:number){
    for (const r of routes)if(r.dot.visible){
      const progress=(t*(r.active?3:1.35)/r.length+r.i*.373)%1
      r.curve.getPoint(progress,r.dot.position)
      r.dot.position.y+=.071
    }
  }
  return {update,animate,dispose:()=>routes.forEach(r=>r.sprite.material.dispose())}
}
