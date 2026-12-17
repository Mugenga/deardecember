import {useRef,useState,useEffect,ReactNode} from "react"
import {colors,Theme,Parcel} from "./domain"
import type {render} from "./renderer"
const paths:Record<string,string>={
 user:"M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2",
 arrow:"M4 12h16m-6-6 6 6-6 6",back:"M20 12H4m6 6-6-6 6-6",close:"M5 5l14 14M19 5 5 19",check:"M4 12l5 5L20 6",
 gift:"M3 9h18v4H3z M5 13v8h14v-8 M12 9v12 M12 9C3 10 3 2 7 3c3 0 5 6 5 6s2-6 5-6c4-1 4 7-5 6Z",
 tree:"M12 2 6 10h3l-5 7h16l-5-7h3L12 2zM12 17v5",
 play:"M7 4v16l12-8Z",pause:"M8 5v14m8-14v14",minus:"M5 12h14",plus:"M5 12h14M12 5v14",low:"M3 5h18v14H3zM4 18l6-7 4 4 3-3 4 5M16 9h1",
 cube:"M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10",tall:"M6 5l6-3 6 3v14l-6 3-6-3zM6 5l6 3 6-3M12 8v14",
 flat:"M2 10l10-5 10 5v5l-10 5-10-5zM2 10l10 5 10-5M12 15v5",round:"M3 7a9 4 0 1 1 18 0 9 4 0 1 1-18 0v10a9 4 0 0 0 18 0V7",
 star:"M12 2l3 7 7 .5-5.5 5 2 7-6.5-4-6.5 4 2-7-5.5-5L9 9z",heart:"M12 21C-8 8 7-2 12 7c5-9 20 1 0 14Z",
 bow:"M12 10C-1-4-1 19 12 10c13 9 13-14 0 0ZM12 10 7 21m5-11 5 11",snowflake:"M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3",
 bell:"M5 16c4-5-1-11 7-12 8 1 3 7 7 12v1H5zM10 20q2 2 4 0M12 2v2",bauble:"M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0M10 6V3h4v3M8 13l2-3",
 cane:"M5 21 13 5c3-5 11 0 7 5l-2 2-3-2 2-3q0-2-1 0L8 22zM9 14l3 2m-1-6 3 2",
 upload:"M12 16V3M6 9l6-6 6 6M4 15v6h16v-6",copy:"M8 8h12v13H8zM4 16V3h12",
 lock:"M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3"
}
export function Icon({name,size=20}:{name:string,size?:number}){
  return <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>
}
export function Holly(){return <svg aria-hidden viewBox="0 0 50 48" width="42" height="40"><path fill="#296448" d="M25 31Q8 35 3 13Q13 17 13 8Q31 17 25 31M26 30Q22 8 41 3Q38 14 48 13Q43 31 26 30"/><path stroke="#f4d680" fill="none" d="M26 34 13 19m13 14 12-18"/><g fill="#bf3d3b" stroke="#fff5dc"><circle cx="19" cy="30" r="6.5"/><circle cx="32" cy="29" r="6.5"/><circle cx="26" cy="38" r="7"/></g></svg>}
type Props={theme:Theme,parcels?:Parcel[],seed?:string,opening?:string,pick?:(i:number)=>void,children?:ReactNode,pop?:boolean}
function Illustration({theme,parcels=[]}:Props){
  const n={ceramic:7,classic:4,pastel:6,snowy:5}[theme.style]
  return <svg className="illustration" viewBox="0 0 400 410" aria-label="Illustrated Christmas tree">
    <ellipse cx="200" cy="340" rx="174" ry="51" fill="#dfc7a5"/><ellipse cx="200" cy="334" rx="174" ry="49" fill="#fffaf0"/>
    <rect x="187" y="260" width="26" height="75" fill="#784732"/>
    {Array.from({length:n},(_,i)=>{
      const r=110-88*i/(n-1),y=295-i*218/n,h=218/n+18
      return <g key={i} transform={`translate(200 ${y})`}><path fill={colors[theme.color]} stroke={theme.style==="snowy"?"white":"#112a2240"} strokeWidth={theme.style==="snowy"?6:2} d={`M${-r} 0Q0 35 ${r} 0L${i===n-1?2:r-28} -${h}H${i===n-1?-2:28-r}Z`}/>
      {theme.lights!=="off"&&Array.from({length:11},(_,j)=><circle key={j} cx={(j-5)*r*.177} cy={7-(j-5)**2*.6} r="3" fill={theme.lights==="cool"?"#cffaff":theme.lights==="multi"?["pink","orange","cyan"][j%3]:"#ffdc80"}/>)}
      {theme.ornaments.length>0&&[-1,0,1].map((x,j)=><g key={j} transform={`translate(${x*r*.65} -16) scale(.72)`} color={[colors.berry,colors.ivory,colors.gold][(i+j)%3]}><Icon name={theme.ornaments[(i+j)%theme.ornaments.length]}/></g>)}</g>
    })}
    <g color="#c98b2c" transform="translate(175 13)"><Icon name={theme.topper} size={50}/></g>
    {parcels.slice(0,6).map(({appearance:a},i)=><g key={i} transform={`translate(${45+i*52} ${315+i%2*15})`}><rect width="46" height="45" rx={a.shape==="round"?17:5} fill={colors[a.color]}/><path d="M23 0v45M0 15h46" stroke={colors[a.ribbon]} strokeWidth="6"/></g>)}
  </svg>
}
export function Stage({theme,parcels=[],opening,pick,seed="winter",children,pop}:Props){
  const canvas=useRef<HTMLCanvasElement>(null),renderer=useRef<ReturnType<typeof render>>()
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches
  const [paused,pause]=useState(reduced),[low,quality]=useState(false),[status,set]=useState("loading")
  const state=useRef({angle:.12,zoom:1,target:1,held:false,x:0,at:0,time:0,changed:true,begin:0,entry:0})
  const s=state.current
  const selected=opening?parcels.findIndex(x=>x.key===opening):-1
  useEffect(()=>{
    let active=true
    const el=canvas.current!
    const lost=()=>set("fallback")
    el.addEventListener("webglcontextlost",lost)
    import("./renderer").then(({render})=>{if(active){renderer.current=render(el);set("ready")}}).catch(lost)
    return ()=>{active=false;el.removeEventListener("webglcontextlost",lost);renderer.current?.dispose()}
  },[])
  const data=JSON.stringify([theme,parcels,seed])
  useEffect(()=>{
    if(status!=="ready")return
    try{renderer.current?.load(theme,parcels,seed,low);s.changed=true;if(pop&&!reduced)s.entry=performance.now()}catch{set("fallback")}
  },[status,data,low])
  useEffect(()=>{s.begin=performance.now();s.changed=true},[opening])
  useEffect(()=>{
    if(status!=="ready")return
    let raf=0,last=0,slow=0
    const tick=(t:number)=>{
      raf=requestAnimationFrame(tick)
      const elapsed=t-last
      if(document.hidden||elapsed<(low?31:15))return
      const d=Math.min(elapsed,70)/1000;last=t
      const animate=!paused&&!s.held&&!opening&&!document.activeElement?.matches("textarea,input")
      const reveal=opening&&!reduced?Math.min(1,(t-s.begin)/1450):0
      const fall=pop&&!reduced?Math.max(0,1-(t-s.entry)/750):0
      if(!animate&&!s.changed&&!fall&&Math.abs(s.zoom-s.target)<.001&&(!opening||reveal===1||reduced))return
      if(animate){s.angle+=d*.19;s.time+=d}
      s.zoom+=reduced?s.target-s.zoom:(s.target-s.zoom)*.18
      if(!low&&animate&&elapsed>40&&++slow>=28)quality(true)
      renderer.current?.frame(s.angle,s.zoom,s.time,low,selected,reveal,fall*fall*.86)
      s.changed=false
    }
    const resize=new ResizeObserver(()=>s.changed=true);resize.observe(canvas.current!)
    raf=requestAnimationFrame(tick)
    return ()=>{cancelAnimationFrame(raf);resize.disconnect()}
  },[status,paused,opening,selected,low,pop])
  function zoom(v:number){s.target=Math.min(1.55,Math.max(.8,s.target+v));s.changed=true}
  return <div className={"stage "+(paused?"paused":"")}>
    <div className="shadow"/>
    {theme.style==="snowy"&&!low&&!paused&&<div className="snow">{Array.from({length:28},(_,i)=><i key={i} style={{left:(i*43%100)+"%",animationDelay:-i*.73+"s"}}/>)}</div>}
    {status!=="ready"&&<Illustration theme={theme} parcels={parcels}/>}
    <canvas ref={canvas} aria-label="Christmas tree. Drag to turn, or use left and right arrows." tabIndex={status==="ready"?0:-1}
      onKeyDown={e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){s.angle+=e.key==="ArrowLeft"?-.2:.2;s.changed=true}}}
      onPointerDown={e=>{if(opening)return;s.held=true;s.at=s.x=e.clientX;e.currentTarget.setPointerCapture(e.pointerId)}}
      onPointerMove={e=>{if(s.held){s.angle+=(e.clientX-s.x)*.014;s.x=e.clientX;s.changed=true}}}
      onPointerCancel={()=>s.held=false}
      onPointerUp={e=>{s.held=false;if(Math.abs(s.at-e.clientX)<6&&pick){const i=renderer.current?.pick(e.nativeEvent.offsetX,e.nativeEvent.offsetY);if(i!==undefined&&i>=0)pick(i)}}}/>
    {status==="ready"&&<div className="tools">
      <button aria-label={paused?"Resume rotation":"Pause rotation"} onClick={()=>pause(!paused)}><Icon name={paused?"play":"pause"} size={17}/></button>
      <button aria-label="Zoom out" onClick={()=>zoom(-.15)}><Icon name="minus" size={17}/></button>
      <button aria-label="Zoom in" onClick={()=>zoom(.15)}><Icon name="plus" size={17}/></button>
      <button aria-label="Low graphics" aria-pressed={low} onClick={()=>quality(!low)}><Icon name="low" size={17}/></button>
    </div>}
    {children}
  </div>
}
