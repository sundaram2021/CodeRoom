import * as T from 'three'
import type {Position} from '../graph/types'
import {bounds} from '../graph/layout'
const pitch=.635, angle=.698
export function floorPoint([x,y]:Position){
  const d=y/Math.sin(pitch)
  return new T.Vector3(x*Math.cos(angle)+d*Math.sin(angle),0,d*Math.cos(angle)-x*Math.sin(angle))
}
export type Movement='in'|'out'|'reset'|'left'|'right'|'overhead'|'focus'|'fit'
export function makeView(positions:Record<string,Position>){
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,300)
  const space=bounds(positions)
  const home=floorPoint([space.x,space.y])
  let width=1,height=1,zoom=1,yaw=angle,tilt=pitch
  const target=home.clone()
  function apply(){
    camera.position.setFromSphericalCoords(70,Math.PI/2-tilt,yaw).add(target)
    camera.lookAt(target)
    camera.zoom=zoom
    camera.updateMatrixWorld()
    camera.updateProjectionMatrix()
  }
  function resize(w:number,h:number){
    width=w;height=h
    const scale=Math.max(space.width/w,space.height/h)
    camera.right=w*scale/2; camera.left=-camera.right
    camera.top=h*scale/2;camera.bottom=-camera.top
    apply()
  }
  function magnify(n:number){zoom=T.MathUtils.clamp(zoom*n,.38,4);apply()}
  function orbit(x:number,y:number){
    yaw-=x*.006;tilt=T.MathUtils.clamp(tilt+y*.005,.25,1.49)
    apply()
  }
  function pan(x:number,y:number){
    const s=camera.right*2/(width*zoom)
    const move=new T.Vector3(-x*s,0,-y*s/Math.sin(tilt)).applyAxisAngle(new T.Vector3(0,1,0),yaw)
    target.add(move);target.clampLength(0,50);apply()
  }
  function control(cmd:Movement,id?:string){
    if(cmd==='in'||cmd==='out')return magnify(cmd==='in'?1.2:1/1.2)
    if(cmd==='focus'&&id&&positions[id]){target.copy(floorPoint(positions[id]));target.y=.7;zoom=1.65}
    if(cmd==='reset'||cmd==='fit'){target.copy(home);zoom=1;yaw=angle;tilt=pitch}
    if(cmd==='left'||cmd==='right')yaw+=cmd==='left'?.32:-.32
    if(cmd==='overhead'){tilt=tilt>1?pitch:1.48}
    apply()
  }
  const tmp=new T.Vector3()
  function project(v:T.Vector3){
    tmp.copy(v).project(camera)
    return [(tmp.x+1)*width*.5,(1-tmp.y)*height*.5]
  }
  return {camera,control,orbit,pan,magnify,resize,project,get zoom(){return zoom},get angle(){return yaw}}
}
export type View=ReturnType<typeof makeView>
