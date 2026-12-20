import {Kit,dark,steel,light,black,white} from './kit'
export function stack(k:Kit,count=3){
  for(let i=0;i<count;i++){
    const y=.49+i*.35
    k.box(dark,0,y-.14,0,1.32,.15,1.12,.05)
    k.box(i===count-1?light:steel,0,y,0,1.46,.316,1.2,.063)
    k.box(black,0,y,.599,1.29,.22,.04,.02)
    k.box(k.hue,-.32,y,.63,.49,.062,.03,0,true)
    k.dots(.25,y,.635,4)
    for(let t=0;t<6;t++)k.box(dark,.73,y,-.38+t*.1,.018,.17,.053)
    k.box(k.hue,.735,y,.38,.017,.144,.053,0,true)
  }
  k.vents(-.32,.31+count*.35,-.3,9,.44)
  k.vents(.32,.31+count*.35,-.3,9,.44)
}
export function core(k:Kit){
  k.box(steel,0,.416,0,1.49,.24,1.42,.08)
  k.box(k.hue,0,.56,0,1.38,.082,1.32,.025,true)
  k.box(dark,0,1.06,0,1.4,.96,1.34,.135)
  for(const i of [-1,1]){
    k.box(light,.62*i,1.06,0,.19,.87,1.38,.068)
    k.box(k.hue,.63*i,1.048,.696,.075,.58,.044,.02,true)
    for(let z=-3;z<=3;z++)k.box(black,.718*i,1.06,z*.124,.03,.62,.062)
  }
  k.box(black,0,1.075,.661,.91,.67,.06,.03)
  k.box('#4d368c',0,1.075,.704,.54,.54,.032,.012,true,0,.785)
  k.box(k.hue,0,1.075,.729,.35,.35,.02,0,true,0,.785)
  k.box(white,0,1.075,.745,.165,.165,.021,0,true,0,.785)
  k.cyl(steel,0,1.526,0,.56,.07)
  for(const d of [.22,.42])k.ring(k.hue,0,1.575,0,d,.031)
  k.cyl(white,0,1.574,0,.13,.029,true)
}
export function cache(k:Kit){
  for(let i=0;i<3;i++){
    const y=.515+i*.408
    k.cyl(black,0,y-.14,0,.62,.17)
    k.cyl(k.hue,0,y-.101,0,.727,.09,true)
    k.cyl(i===2?'#c2cde0':steel,0,y+.064,0,.747,.255)
    k.cyl(dark,0,y+.045,0,.752,.151)
    k.dots(-.09,y+.049,.77,3)
  }
  k.cyl(dark,0,1.535,0,.576,.055)
  k.ring(k.hue,0,1.57,0,.442,.041)
  for (let j=0;j<3;j++)k.box(k.hue,0,1.58,(j-1)*.134,j===1?.43:.26,.028,.07,0,true)
}
export function vault(k:Kit){
  k.box(light,0,.98,0,1.4,1.36,1.2,.12)
  k.box(steel,0,.98,.59,1.25,1.18,.09,.045)
  k.box(dark,0,.98,.66,1.07,1.02,.1,.05)
  k.cyl(black,0,1,.73,.406,.1,false,1.571)
  k.ring(k.hue,0,1,.795,.36,.031,true,0)
  k.cyl(steel,0,1,.81,.247,.112,false,1.571)
  for(let i=0;i<3;i++)k.box(white,0,1,.878,.5,.062,.063,.014,false,0,i*1.047)
  k.cyl(k.hue,0,1,.93,.105,.073,true,1.571)
  k.vents(.32,1.665,-.32,9)
  k.box(dark,.704,.98,0,.03,.77,.59)
  k.box(k.hue,.727,.98,0,.02,.09,.34,0,true)
}
export function chip(k:Kit){
  for(let i=-3;i<=3;i++)for(const s of [-1,1]){
    k.box('#ebad55',s*.697,.421,i*.171,.235,.14,.074)
    k.box('#ebad55',i*.171,.421,s*.697,.074,.14,.235)
  }
  k.box(black,0,.54,0,1.32,.39,1.32,.078)
  k.box(k.hue,0,.77,0,1.13,.086,1.13,.038,true)
  k.box(steel,0,.92,0,1.21,.26,1.21,.066)
  k.box(dark,0,1.074,0,.91,.106,.91,.044)
  k.ring(k.hue,0,1.14,0,.339,.041)
  k.box(k.hue,0,1.14,0,.088,.048,.453,0,true,.38)
}
