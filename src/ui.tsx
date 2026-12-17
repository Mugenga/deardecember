import {ReactNode,createContext,useContext,useState,useEffect,useRef} from "react"
import {Account,Config,request,describe,ApiError,Theme,colors,keys,Color,styles,ornaments,toppers,lights,nice,Tree,rw} from "./domain"
import {Icon,Stage} from "./Stage"
export type App={config:Config,user:Account|null,go:(url:string,replace?:boolean)=>void,refresh:()=>Promise<Account|null>,auth:(cb:(user:Account)=>void)=>void,toast:(msg:string)=>void}
export const AppContext=createContext<App>(null!)
export const useApp=()=>useContext(AppContext)
export function useAction(){
  const [busy,set]=useState(false),[error,fail]=useState(""),lock=useRef(false)
  async function run(fn:()=>Promise<unknown>){
    if(lock.current)return
    set(true);lock.current=true;fail("")
    try{await fn()}catch(e){fail(describe(e))}finally{lock.current=false;set(false)}
  }
  return {busy,run,error,fail}
}
export function useData<T>(url:string,optional=false){
  const [data,set]=useState<T|null>(),[version,reload]=useState(0),[error,fail]=useState("")
  useEffect(()=>{
    let alive=true
    fail("");request<T>(url).then(t=>{if(alive)set(t)}).catch(e=>{
      if(!alive)return
      if(optional&&e instanceof ApiError&&e.status===404)set(null)
      else fail(describe(e))
    });return ()=>{alive=false}
  },[url,version])
  return {data,set,retry:()=>reload(x=>x+1),waiting:<Loading error={error} retry={()=>reload(x=>x+1)}/>}
}
export const Loading=({error,retry}:{error?:string,retry?:()=>void})=><div className="center" role="status">{error?<><p>{error}</p><button className="primary" onClick={retry}>Try again</button></>:<span className="spin" aria-label="Loading"/>}</div>
export function Panel({children,stage,title,footer,error,back}:{children:ReactNode,stage:ReactNode,title:string,footer?:ReactNode,error?:string,back?:()=>void}){
  const {go}=useApp()
  return <main className="split">{stage}<section className="panel">
    <div className="panelhead">{back&&<button aria-label="Back" onClick={back}><Icon name="back"/></button>}
    <h1>{title}</h1><button aria-label="Close" onClick={()=>go("/")}><Icon name="close"/></button></div>
    <div className="scroll">{children}</div>
    {(footer||error)&&<footer>{error&&<p className="error" role="alert">{error}</p>}{footer}</footer>}
  </section></main>
}
export function Options<T extends string>({label,values,value,change,art}:{label:string,values:readonly T[],value:T|T[],change:(x:T)=>void,art?:(x:T)=>ReactNode}){
  return <fieldset><legend>{label}</legend><div className="options" style={{gridTemplateColumns:"repeat("+ (values.length===6?3:values.length)+",minmax(0,1fr))"}}>
    {values.map(x=><button type="button" key={x} aria-pressed={Array.isArray(value)?value.includes(x):x===value} onClick={()=>change(x)}>{art&&art(x)}{nice(x)}</button>)}
  </div></fieldset>
}
export function Palette({label,value,change}:{label:string,value:Color,change:(v:Color)=>void}){
  return <fieldset><legend>{label} <small>{nice(value)}</small></legend><div className="swatches">{keys.map(x=><button type="button" key={x} aria-label={label+" "+x} aria-pressed={value===x} onClick={()=>change(x)}><i style={{background:colors[x]}}/></button>)}</div></fieldset>
}
export function TreeForm({theme:t,set}:{theme:Theme,set:(t:Theme)=>void}){
  const icon=(x:string)=><Icon name={x} size={24}/>
  return <>
    <Options label="Tree" values={styles} value={t.style} change={style=>set({...t,style,color:style==="pastel"?"lilac":style==="snowy"?"sage":"pine"})} art={style=><svg viewBox="0 0 48 44" width="46" height="40">
      {Array.from({length:style==="classic"?3:5},(_,i)=><path key={i} fill={style==="pastel"?colors.lilac:style==="snowy"?colors.sage:colors.pine} stroke={style==="snowy"?"#fff":"#ffffff88"} strokeWidth={style==="snowy"?3:1} d={`M${5+i*3} ${39-i*7}q18 6 ${38-i*6} 0L${style==="classic"?24:35-i*3} ${style==="classic"?10-i*4:30-i*7}H${style==="classic"?24:13+i*3}Z`}/>)}</svg>}/>
    <Palette label="Tree colour" value={t.color} change={color=>set({...t,color})}/>
    <Options label="Topper" art={icon} values={toppers} value={t.topper} change={topper=>set({...t,topper})}/>
    <Options label="Lights" values={lights} value={t.lights} change={lights=>set({...t,lights})}/>
    <Options label="Ornaments" art={icon} values={ornaments} value={t.ornaments} change={x=>set({...t,ornaments:t.ornaments.includes(x)?t.ornaments.filter(i=>i!==x):[...t.ornaments,x]})}/>
  </>
}
export function Phone({value,set}:{value:string,set:(s:string)=>void}){
  return <label>Phone number<span className="phone"><span>+250</span><input type="tel" inputMode="tel" autoComplete="tel" required placeholder="78 123 4567" value={value} onChange={e=>set(rw(e.target.value))}/></span></label>
}
export function Count({tree}:{tree:Tree}){
  const {config}=useApp()
  const [remaining,set]=useState(0)
  useEffect(()=>{
    const at=performance.now(),start=Date.parse(config.unlockAt)-Date.parse(config.serverTime)
    const tick=()=>set(Math.max(0,Math.ceil((start-performance.now()+at)/1000)))
    tick();const id=setInterval(tick,1000);return ()=>clearInterval(id)
  },[config])
  const unit=(n:number)=>String(n).padStart(2,"0")
  return <div className="count"><strong>{tree.count} {tree.count===1?"gift":"gifts"} under the tree</strong>
    {!tree.released&&<><span><Icon name="lock" size={15}/> Opens December 25 at midnight · Kigali</span>
    <span className="digits">{Math.floor(remaining/86400)}d {unit(Math.floor(remaining/3600)%24)}h {unit(Math.floor(remaining/60)%60)}m {unit(remaining%60)}s</span></>}</div>
}
export function Share({tree}:{tree:Tree}){
  const {toast}=useApp()
  const url=location.origin+"/t/"+tree.shareToken
  const text="Leave a gift under my Christmas tree"
  return <div className="share"><label>Your invitation<input value={url} readOnly onFocus={e=>e.target.select()}/></label>
  <button className="primary" onClick={()=>navigator.clipboard.writeText(url).then(()=>toast("Link copied")).catch(()=>toast("Select the link to copy it"))}><Icon name="copy"/>Copy link</button>
  {navigator.share!==undefined&&<button className="link" onClick={()=>navigator.share({text,url}).catch(()=>{})}>Share</button>}
  <a className="link" target="_blank" rel="noreferrer" href={"https://wa.me/?text="+encodeURIComponent(text+" "+url)}>WhatsApp</a></div>
}
export function TreeStage({tree}:{tree:Tree}){return <Stage theme={tree.theme} parcels={tree.packages} seed={tree.seed}/>}
