import {Kit,dark,steel,light,black,white} from './kit'

export function terminal(k:Kit){
  k.box(steel,0,.369,-.1,1.28,.153,.78,.072)
  k.box(light,0,.61,-.2,.312,.42,.22,.05)
  k.box(white,0,1.249,-.182,1.72,1.25,.676,.128)
  k.box(steel,0,1.249,-.556,1.34,.937,.26,.102)
  k.box(black,0,1.28,.14,1.53,1.017,.132,.061)
  k.box('#133642',0,1.28,.21,1.393,.892,.026,.012,true)
  for(const sign of [1,-1]){
    const x=sign*.33
    for(const dy of [-1,1])k.box(k.hue,x,1.28+dy*.094,.235,.266,.071,.022,0,true,0,-sign*dy*.77)
  }
  k.box(white,0,1.284,.235,.071,.521,.022,0,true,0,-.336)
  k.vents(.47,1.879,-.341,5)
  k.box(black,0,.346,.571,1.32,.096,.417,.04)
  for(let j=0;j<4;j++)for(let i=0;i<10;i++){
    k.box(i===9?k.hue:light,-.532+i*.119,.405,.433+j*.085,.099,.025,.058)
  }
}
export function antenna(k:Kit){
  k.cyl(steel,0,.434,0,.65,.275)
  k.cyl(k.hue,0,.572,0,.602,.072,true)
  k.cyl(dark,0,.712,0,.541,.21,false,0,.34)
  k.cyl(light,0,.892,0,.202,.355)
  k.cyl(steel,0,1.174,.03,.254,.39,false,.63,.819)
  k.cyl(dark,0,1.331,.145,.82,.071,false,.63)
  k.ring(white,0,1.37,.172,.819,.047,false,2.201)
  k.ring(k.hue,0,1.381,.188,.665,.026,true,2.201)
  k.cyl(light,0,1.63,.357,.046,.598,false,.63)
  k.cyl(k.hue,0,1.894,.55,.134,.207,true,.63)
}
export function box(k:Kit){
  k.box('#ffc584',0,.92,0,1.37,1.264,1.37,.051)
  for(const i of [-1,1]){
    k.box('#884c3b',i*.385,.924,0,.14,1.282,1.386)
    k.box(k.hue,i*.385,1.578,0,.056,.03,1.376,0,true)
  }
  k.box(white,-.02,1.07,.693,.437,.314,.035)
  for(let i=0;i<5;i++)k.box(dark,-.165+i*.066,1.072,.717,.023,.176,.019)
  k.box(dark,.694,.956,.202,.037,.352,.4)
  k.box(k.hue,.72,.956,.202,.021,.161,.218,0,true)
}
export function mail(k:Kit){
  k.box(steel,0,.415,0,1.342,.215,1.1,.06)
  k.box(dark,0,.88,-.169,1.48,.924,.886,.121)
  k.box(white,0,1.061,.306,1.604,1.09,.27,.106)
  k.box('#4669b1',0,1.061,.431,1.465,.921,.069,.032)
  for(const s of [1,-1]){
    k.box(k.hue,s*.325,1.228,.481,.87,.093,.034,0,true,0,.663*s)
    k.box(light,s*.469,.885,.47,.607,.056,.024,0,false,0,-.709*s)
  }
  k.vents(.25,1.35,-.41,6)
}
export function bot(k:Kit){
  k.cyl(steel,0,.481,0,.551,.38,false,0,.359)
  k.ring(k.hue,0,.54,0,.47,.046)
  k.box(white,0,1.089,0,1.514,.993,1.1,.234)
  k.box(black,0,1.094,.495,1.29,.787,.242,.113)
  for(const i of [-1,1]){
    k.box(k.hue,i*.284,1.106,.623,.121,.31,.055,.026,true)
    k.box(steel,i*.765,1.063,0,.206,.52,.475,.1)
  }
  k.cyl(steel,0,1.75,0,.035,.4)
  k.add(new SphereGeometry(.108,12,10),k.hue,0,1.953,0,true)
}
import {SphereGeometry} from 'three'
