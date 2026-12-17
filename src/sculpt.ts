import {colors as C,Theme,Parcel,Decoration} from "./domain"
type V=[number,number,number]
const {cos,sin,PI,sqrt,max,min}=Math, TAU=2*PI
const unit=([x,y,z]:V):V=>{const l=Math.hypot(x,y,z)||1;return [x/l,y/l,z/l]}
const cross=([a,b,c]:V,[x,y,z]:V):V=>[b*z-c*y,c*x-a*z,a*y-b*x]
const add=(a:V,b:V):V=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
const sub=(a:V,b:V):V=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const mul=(a:V,k:number):V=>[a[0]*k,a[1]*k,a[2]*k]
const taper=(x:number)=>max(0,min(1,x))
const gold="#efb346",cream="#fff6df",snow="#fffdf6"
const lightColors=["#ff6744","#ffcf55","#92e9ff","#fb8da6","#c0ffaa"]
const hash=(s:string)=>Array.from(s).reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,1)
export function sculpt(theme:Theme,parcels:Parcel[],seed:string,low:boolean){
  const vertices:number[]=[],indices:number[]=[],targets:V[]=[]
  let origin:V=[0,0,0],yaw=0,material=0.5,rgb:V=[0,0,0],item=0,part=0
  function paint(hex:string,shininess=.55){
    const v=parseInt(hex.slice(1),16)
    rgb=[(v>>16)/255,((v>>8)&255)/255,(v&255)/255];material=shininess
  }
  const rotate=([x,y,z]:V):V=>[cos(yaw)*x+sin(yaw)*z,y,-sin(yaw)*x+cos(yaw)*z]
  function vertex(p:V,n:V){
    vertices.push(...add(rotate(p),origin),...rotate(n),...rgb,material,item,part)
  }
  function grid(rows:number,cols:number,fn:(i:number,j:number)=>void){
    for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
      const k=vertices.length/12;fn(i,j)
      if(i&&j)indices.push(k-cols-2,k-cols-1,k,k,k-1,k-cols-2)
    }
  }
  function lathe(y:number,profile:number[][],n=low?36:72,ripple=0){
    grid(profile.length-1,n,(i,j)=>{
      const [r,h]=profile[i],a=TAU*j/n,m=profile[max(0,i-1)],p=profile[min(profile.length-1,i+1)]
      const radial=r*(1+ripple*cos(a*12))
      const dy=p[1]-m[1]
      vertex([radial*sin(a),y+h,radial*cos(a)],unit([dy*sin(a),m[0]-p[0],dy*cos(a)]))
    })
  }
  function orb(p:V,r:number,height=r,w=1,n=low?7:12){
    const m=Math.ceil(n*.68)
    grid(m,n,(i,j)=>{
      const a=i*PI/m,b=j*TAU/n,d:V=[sin(a)*sin(b),cos(a),sin(a)*cos(b)]
      vertex(add(p,[d[0]*r*w,d[1]*height,d[2]*r]),d)
    })
  }
  function tube(points:V[],r:number,segments=6){
    let side:V=[0,0,1]
    const axes=points.map((p,i)=>{
      const dir=unit(sub(points[min(points.length-1,i+1)],points[max(0,i-1)]))
      if(Math.abs(dir[0]*side[0]+dir[1]*side[1]+dir[2]*side[2])>.99)side=[0,1,0]
      const a=unit(cross(dir,side));side=unit(cross(a,dir))
      return [a,side]
    })
    grid(points.length-1,segments,(i,j)=>{
      const a=TAU*j/segments,normal=add(mul(axes[i][0],cos(a)),mul(axes[i][1],sin(a)))
      vertex(add(points[i],mul(normal,r)),normal)
    })
  }
  function box(p:V,size:V,corner=.025){
    const d=mul(size,.5),r=min(corner,...d)
    for(let k=0;k<3;k++)for(const sign of [-1,1]){
      const f=(k+1)%3,g=(k+2)%3
      grid(3,3,(i,j)=>{
        const a:V=[0,0,0]
        a[k]=sign*d[k];a[f]=[-d[f],r-d[f],d[f]-r,d[f]][i];a[g]=[-d[g],r-d[g],d[g]-r,d[g]][j]
        const inner=a.map((v,l)=>max(-d[l]+r,min(d[l]-r,v))) as V
        const normal=unit(sub(a,inner))
        vertex(add(p,add(inner,mul(normal,r))),normal)
      })
    }
  }
  function badge(heart:boolean,r:number){
    const n=heart?40:10
    for(const sign of [-1,1])grid(3,n,(i,j)=>{
      const a=j*TAU/n,k=r*[.001,.87,1,1][i]*(heart||j%2===0?1:.51)
      const x=heart?sin(a)**3:sin(a),y=heart?(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))/16:cos(a)
      vertex([k*x,k*y,sign*r*[.32,.19,.11,0][i]],unit([x*(i?1:.1),y*(i?1:.1),sign*[1,2,.55,0][i]]))
    })
  }
  function bow(y:number,s:number){
    for(const sign of [-1,1]){
      tube(Array.from({length:19},(_,i)=>{
        const a=i*TAU/18
        return [sign*s*.48*(1-cos(a)),y+s*(.27*(1-cos(a))+.31*sin(a)),s*.16*sin(a)] as V
      }),s*.125,8)
      tube([[0,y,0],[sign*s*.32,y+.02,s*.44],[sign*s*.62,y-.02,s*.78]],s*.11)
    }
    orb([0,y+.015,0],s*.22)
  }
  function charm(type:Decoration|"bow",s:number,color:string){
    paint(color,.95)
    if(type==="star"||type==="heart")badge(type==="heart",s)
    if(type==="bow")bow(-s*.3,s)
    if(type==="bauble"){
      orb([0,0,0],s,s,1,low?10:18);paint(gold,1);lathe(s*.88,[[0,0],[s*.3,0],[s*.3,s*.3],[0,s*.32]],10)
    }
    if(type==="bell"){
      lathe(0,[[0,-s*.75],[s,-s*.75],[s,-s*.58],[s*.7,-s*.31],[s*.63,s*.46],[s*.36,s*.8],[0,s*.9]],16)
      paint("#a36528");orb([0,-s*.78,0],s*.25)
    }
    if(type==="snowflake")for(let i=0;i<6;i++){
      const a=i*PI/3,d:V=[sin(a)*s,cos(a)*s,0]
      tube([[0,0,0],d],s*.1)
      for(const k of [-1,1])tube([mul(d,.52),add(mul(d,.78),[k*d[1]*.22,-k*d[0]*.22,0])],s*.074)
    }
    if(type==="cane"){
      const points:V[]=Array.from({length:6},(_,i)=>[-s*.4,s*(-1+.28*i),0])
      for(let i=1;i<=8;i++)points.push([-s*.4*cos(i*PI/8),s*(.4+.48*sin(i*PI/8)),0])
      for(let i=1;i<points.length;i++){paint(i%2?C.berry:cream);tube([points[i-1],points[i]],.19*s)}
    }
  }
  paint("#eedcc0",.28)
  lathe(0,[[0,-.25],[2.68,-.25],[2.82,-.22],[2.88,-.15],[2.88,-.04],[2.77,0],[0,0]],96)
  paint(gold,1);lathe(0,[[2.88,-.165],[2.895,-.145],[2.88,-.121]],96)
  paint(snow,.12);part=7
  lathe(0,[[2.85,-.11],[2.905,-.075],[2.91,-.025],[2.88,.02],[2.78,.048],[2.55,.05],[0,.05]],96)
  part=0
  paint("#814021");lathe(0,[[.25,.05],[.21,1.15]])
  const classic=theme.style==="classic",icy=theme.style==="snowy",pastel=theme.style==="pastel"
  const tiers=classic?4:icy?5:pastel?6:7,h=3.62/tiers
  const palette=[C.berry,gold,cream,C.rose,C.berry,C.night,gold]
  const shift=(hash(seed)%37)/37
  const extras=parcels.filter(x=>x.appearance.ornament)
  let slotBase=0
  for(let i=0;i<tiers;i++){
    const u=i/(tiers-1),r=1.68-u*(classic?1.08:1.30),y=.84+i*h
    const offset=pastel?u*u*.33:0
    origin=[offset,y,0];yaw=0
    paint(C[theme.color],classic?.28:.69)
    const apex=i===tiers-1,top=apex?.054:r-(classic?.62:icy?.46:.205)
    const profile=classic||icy?[[0,0],[r-.08,0],[r,.05],[r-.025,.12],[r*.76,h*.43],[top,h+.19],[0,h+.21]]:
      [[0,0],[r-.15,0],[r-.045,.026],[r,.1],[r,.17],[r-.042,.25],[top+.045,h-.015],[top,h+.032],[0,h+.04]]
    if(pastel)profile.splice(1,profile.length-2,[r*.83,0],[r,.11],[r+.025,.25],[r-.03,.42],[top,h+.05])
    lathe(0,profile,low?48:96,icy?.045:pastel?.024:0)
    if(icy){paint(snow,.24);lathe(0,[[r+.01,.07],[r+.01,.13],[r-.09,.23],[r-.19,.31]],96,.045)}
    if(theme.lights!=="off"){
      const count=Math.round(r*17+4)
      const point=(a:number):V=>[(r+.045)*sin(a),.17+.083*sin(3*a+i*.95),(r+.045)*cos(a)]
      paint("#ae803e",.78);tube(Array.from({length:65},(_,j)=>point(TAU*j/64)),.012,4)
      for(let j=0;j<count;j++){
        paint(theme.lights==="warm"?"#ffdf86":theme.lights==="multi"?lightColors[(i+j)%5]:"#b8ecff",2)
        orb(point(TAU*j/count),.047,.053,1,7)
      }
    }
    const n=Math.round(r*4.5+1)
    for(let j=0;j<n;j++){
      const a=TAU*(j+.5*(i%2)+shift+i*.17)/n
      const k=j+slotBase,addon=extras[k]
      const type=addon?.appearance.ornament||theme.ornaments[(j+i*3)%theme.ornaments.length]
      if(!type)continue
      const rr=r+(i===0?.07:classic?.29:icy?.245:.198)
      origin=[offset+rr*sin(a),y+.083,rr*cos(a)];yaw=a
      paint(gold,.9)
      const drop=.095+(.5+.5*sin(j*8+i))*.079
      tube([[0,.04,r-rr],[0,-drop+.03,0]],.012)
      origin[1]-=drop+.075;part=5
      charm(type,apex?.09:.137,addon?C[addon.appearance.color]:type==="star"||type==="bell"?gold:type==="heart"?C.berry:palette[(j*3+i*5)%7])
      part=0
    }
    slotBase+=n
  }
  origin=[pastel?.33:0,4.43,0];yaw=0;paint(gold,1)
  lathe(0,[[.038,0],[.038,.34]],12);origin[1]=4.98
  charm(theme.topper,.47,theme.topper==="heart"||theme.topper==="bow"?C.berry:theme.topper==="snowflake"?cream:gold)
  const many=parcels.length>14,cap=many?18:14
  parcels.slice(0,many?32:14).forEach(({appearance:b,key},i)=>{
    const ring=i>=cap,slot=ring?i-cap:i
    const angle=(slot===0?0:Math.ceil(slot/2)*(slot%2?1:-1))*TAU/cap
    const a=angle+(ring?.15:0),rad=ring?1.53:many?2.30:2.15
    const scale=many?(ring?.52:.74):.965
    origin=[rad*sin(a),.054,rad*cos(a)];targets.push(origin);yaw=a+((hash(key)%21)-10)*.023
    item=i+1
    const flat=b.shape==="flat",round=b.shape==="round",tall=b.shape==="tall"
    const h=scale*(flat?.33:tall?.89:round?.54:.61),w=scale*(flat?.8:tall?.5:.66),d=flat?w*.76:w
    const gloss={matte:.1,glossy:.76,metallic:1,patterned:.4}[b.finish]
    paint(C[b.color],gloss)
    if(round)lathe(0,[[0,0],[w*.48,0],[w*.5,.02],[w*.5,h],[w*.44,h],[w*.43,h-.04],[w*.43,.04],[0,.04]],32)
    else {
      const t=.037*scale
      box([0,t/2,0],[w,t,d],.008)
      for(const sign of [-1,1]){
        box([0,h/2,(d-t)*sign/2],[w,h,t],.009)
        box([(w-t)*sign/2,h/2,0],[t,h,d-t],.009)
      }
    }
    paint("#622631",.1)
    if(round)lathe(.05,[[0,0],[w*.43,0]],24)
    else box([0,.045,0],[w-.07,.012,d-.07])
    if(b.finish==="patterned"){
      paint(cream,.35)
      for(let j=0;j<4;j++)for(let k=0;k<4;k++)for(const sign of [-1,1]){
        const v=(j-1.5)*w*.24,dy=(k+.5)*h*.21
        if(!round){orb([v,dy,d*.5*sign],.017);orb([w*.5*sign,dy,v*d/w],.017)}
        else orb([w*.5*sin(j*1.57+k*.75),dy,w*.5*cos(j*1.57+k*.75)],.02)
      }
    }
    paint(C[b.ribbon],.95);part=1
    for(const sign of [-1,1]){
      box([0,h/2,d*.502*sign],[w*.17,h,.016]);box([w*.502*sign,h/2,0],[.016,h,w*.17])
    }
    part=2;paint(C[b.color],gloss)
    if(round)lathe(h,[[0,-.12],[w*.54,-.12],[w*.54,.02],[w*.5,.04],[0,.04]],32)
    else box([0,h-.04,0],[w*1.07,.15,d*1.07])
    paint(C[b.ribbon],.94);part=3
    box([0,h+.04,0],[w*1.08,.023,w*.17]);box([0,h+.042,0],[w*.17,.023,d*1.08])
    for(const sign of [-1,1]){
      box([0,h-.04,d*.54*sign],[w*.17,.16,.016]);box([w*.54*sign,h-.04,0],[.016,.16,w*.17])
    }
    bow(h+.07,w*.38);part=0
  })
  return {vertices:new Float32Array(vertices),indices:new Uint32Array(indices),targets}
}
