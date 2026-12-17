import {useState,useEffect,useRef,FormEvent} from "react"
import {createRoot} from "react-dom/client"
import {request,Config,Account,base,demo,Tree,ApiError,describe,Theme,money,Draft} from "./domain"
import {AppContext,useApp,Loading,Panel,useAction,useData,Options,Phone,TreeForm,Share,Count,TreeStage} from "./ui"
import {Stage,Holly,Icon} from "./Stage"
import {Gift,Success} from "./Gift"
import {Open} from "./Open"
import "./style.css"

function Login({success,cancel}:{success:(user:Account)=>void,cancel:()=>void}){
  const {refresh,user}=useApp()
  const [email,address]=useState(""),[challenge,issued]=useState(""),[code,enter]=useState(""),[name,ask]=useState(!!user&&!user.first)
  const [first,given]=useState(""),[last,family]=useState(""),[wait,count]=useState(0)
  const {run,busy,error,fail}=useAction()
  useEffect(()=>{if(!wait)return;const id=setTimeout(()=>count(wait-1),1000);return ()=>clearTimeout(id)},[wait])
  async function send(){
    const r=await request<{challenge:string}>("/auth/email/request-code",{contact:email})
    issued(r.challenge);enter("");count(60)
  }
  function submit(e:FormEvent){
    e.preventDefault()
    run(async()=>{
      if(name)await request("/auth/profile",{first,last},"PATCH")
      else if(!challenge)return send()
      else if((await request<{needsName:boolean}>("/auth/email/verify-code",{contact:email,challenge,code})).needsName){ask(true);return}
      const u=await refresh();if(u)success(u)
    })
  }
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{ref.current?.showModal()},[])
  return <dialog ref={ref} onCancel={cancel}><form onSubmit={submit}>
    <button type="button" className="close" aria-label="Cancel" onClick={cancel}><Icon name="close"/></button>
    <Holly/><h1>{name?"What’s your name?":challenge?"Check your inbox":"Sign in"}</h1>
    {name?<><label>First name<input required maxLength={50} autoComplete="given-name" value={first} onChange={e=>given(e.target.value)}/></label>
    <label>Last name (optional)<input maxLength={50} autoComplete="family-name" value={last} onChange={e=>family(e.target.value)}/></label></>:challenge?
    <><p>We sent a code to {email}. It expires in 10 minutes.</p><label>Six-digit code<input autoComplete="one-time-code" inputMode="numeric" required pattern="[0-9]{6}" value={code} onChange={e=>enter(e.target.value.replace(/\D/g,"").slice(0,6))}/></label>
      <button type="button" className="link" onClick={()=>{issued("");fail("")}}>Edit email</button>
      <button type="button" className="link" disabled={busy||wait>0} onClick={()=>run(send)}>Resend{wait?" in "+wait+"s":""}</button></>:
    <label>Email address<input type="email" autoFocus required autoComplete="email" placeholder="you@example.com" value={email} onChange={e=>address(e.target.value)}/></label>}
    <p className="error" role="alert">{error}</p>
    <button className="primary" disabled={busy}>{busy?"Please wait…":name?"Continue":challenge?"Verify code":"Send code"}<Icon name="arrow"/></button>
  </form></dialog>
}
function Home(){
  const {go,config}=useApp()
  return <main className="home"><div className="intro">
    <h1>Let your friends fill <em>your tree.</em></h1>
    <p>Wrapped with a message. Open on Christmas Day.</p>
  </div><Stage theme={base} parcels={demo}/>
  <div className="actions">{config.closed?<button className="primary" onClick={()=>go("/dashboard")}>View my tree</button>:<>
    <button className="primary" onClick={()=>go("/tree/new")}><Icon name="tree"/>Make my tree</button>
    <button className="secondary" onClick={()=>go("/send")}><Icon name="gift"/>Send a gift</button></>}</div></main>
}
function Shared({token}:{token:string}){
  const {go,config}=useApp(),{data:t,waiting}=useData<Tree>("/trees/share/"+token)
  if(!t)return waiting
  return <main className="shared"><TreeStage tree={t}/><section><h1>{t.name}’s <em>tree</em></h1><Count tree={t}/>
  {!config.closed?<><button className="primary" onClick={()=>go("/t/"+token+"/gift")}><Icon name="gift"/>Leave a gift</button><button className="link" onClick={()=>go("/tree/new")}>Make yours</button></>:<p>Gift giving has closed for this Christmas.</p>}</section></main>
}
function MakeTree(){
  const {user,refresh,go,toast,config}=useApp()
  const {data:t,waiting}=useData<Tree>("/trees/me",true)
  const [name,setName]=useState(user!.first),[theme,set]=useState<Theme>(base),[channel,select]=useState<"email"|"sms">("email")
  const [phone,number]=useState(""),[challenge,sent]=useState(""),[code,enter]=useState(""),[claim,offer]=useState(false)
  const {run,busy,error,fail}=useAction()
  useEffect(()=>{if(t){setName(t.name);set(t.theme);select(t.channel||"email")}},[t])
  if(t===undefined)return waiting
  const verify=channel==="sms"&&!user?.phone
  function save(){run(async()=>{
    if(config.closed&&!t)offer(true)
    if(verify&&!challenge){sent((await request<{challenge:string}>("/auth/phone/request-code",{contact:phone})).challenge);return}
    if(verify){await request("/auth/phone/verify-code",{contact:phone,challenge,code});await refresh()}
    try{
      await request(claim||config.closed&&!t?"/trees/me/claim":t?"/trees/me":"/trees",{theme,name,channel},t?"PATCH":"POST")
      toast(claim?"Tree claimed":"Your tree is ready");go("/dashboard")
    }catch(e){if(e instanceof ApiError&&e.code==="CLAIM_AVAILABLE")offer(true);throw e}
  })}
  return <Panel title={t?"Edit my tree":"Make my tree"} stage={<Stage theme={theme} parcels={t?.packages} seed={t?.seed}/>} error={error} footer={<button className="primary" disabled={busy||!name.trim()||config.closed&&!!t} onClick={save}>{busy?"Saving…":verify?challenge?"Verify & save":"Send SMS code":claim||config.closed?"Claim my tree":"Save & share"}<Icon name="arrow"/></button>}>
    <label>Display name<input maxLength={50} value={name} onChange={e=>setName(e.target.value)}/></label>
    <TreeForm theme={theme} set={set}/>
    <Options label="Christmas notification" values={["email","sms"] as const} value={channel} change={x=>{select(x);fail("")}}/>
    {verify?<><Phone value={phone} set={s=>{number(s);sent("")}}/>{challenge&&<><label>SMS code<input inputMode="numeric" maxLength={6} value={code} onChange={e=>enter(e.target.value)}/></label><button onClick={()=>sent("")}>Request another code</button></>}</>:<p>{channel==="sms"?user?.phone:user?.email}</p>}
  </Panel>
}
function Dashboard(){
  const {user,go,config,refresh}=useApp()
  const {data:t,waiting}=useData<Tree>("/trees/me",true)
  const [tab,select]=useState("My tree"),[page,more]=useState(0)
  const gifts=useData<Draft[]>("/gifts?page="+page)
  const {run,error}=useAction()
  return <Panel title={"Hi, "+user!.first} error={error} stage={t?<TreeStage tree={t}/>:<Stage theme={base}/>}>
    <Options label="Dashboard" values={["My tree","Sent gifts","Account"]} value={tab} change={select}/>
    {tab==="My tree"?t===undefined?waiting:t?<><h2>{t.name}’s tree</h2><Count tree={t}/>{t.released?<button className="primary" onClick={()=>go("/open")}>Open my gifts</button>:<><Share tree={t}/><button className="link" onClick={()=>go("/tree/new")}>Edit tree</button></>}</>:
      <button className="primary" onClick={()=>go("/tree/new")}>{config.closed?"Claim a tree":"Make my tree"}</button>:tab==="Sent gifts"?<>
    <p>{user?.free?"Your first gift has no service fee.":"Your next gift has a 1,000 RWF service fee."}</p>
    {!config.closed&&<button className="primary" onClick={()=>go("/send")}>Send a gift</button>}
    {gifts.data?gifts.data.map(g=><button className="row" key={g.id} onClick={()=>go("/gift/"+g.id+"/edit")}><span>{g.recipient}<small>{g.status.replace("pending","payment pending")}</small></span>{g.paidTotal?money(g.paidTotal):g.fee!==null?money(g.fee):"Resume"} <Icon name="arrow"/></button>):gifts.waiting}
    {gifts.data?.length===0&&<p>No gifts here yet.</p>}
    {page>0&&<button className="link" onClick={()=>more(page-1)}>Previous</button>}{gifts.data?.length===25&&<button className="link" onClick={()=>more(page+1)}>More gifts</button>}</>:
    <><h2>{user?.first} {user?.last}</h2><p>{user?.email}</p><p>{user?.phone}</p>
      <button className="link" onClick={()=>go("/privacy")}>Privacy & support</button>
      <button className="secondary" onClick={()=>run(async()=>{await request("/auth/logout",{});go("/");await refresh()})}>Sign out</button></>}
  </Panel>
}
function Privacy(){
  const {config}=useApp()
  return <Panel title="Privacy & terms" stage={<Stage theme={base}/>}>
    <p>Share the invitation link with friends. Anyone with it can see the tree name, decorations and wrapped gifts. Keep the opening link private. It gives access to all cards and photos from December 25.</p>
    <p>Only share contacts and photos with permission. We use them for verification and gift notices. You can stop notices from your private tree.</p>
    <p>Anonymous hides your signature from the recipient. We keep account and payment records for support and abuse prevention. Unsubmitted drafts expire after 30 days.</p>
    <p>Your first gift has no service fee. Each additional gift costs 1,000 RWF. {config.money&&"For money gifts, you also pay the amount you send and the transaction fees shown at checkout."} Once accepted, gifts are locked.</p>
    <p>For mistakes, abuse or deletion requests, contact <a href={"mailto:"+config.support}>{config.support}</a>.</p>
  </Panel>
}
function App(){
  const [path,route]=useState(location.pathname),[user,account]=useState<Account|null>(null),[ready,loaded]=useState(false)
  const config=useData<Config>("/config")
  const [login,open]=useState<{done:(u:Account)=>void}|null>(null),[message,toast]=useState("")
  const [online,status]=useState(navigator.onLine)
  function go(url:string,replace=false){history[replace?"replaceState":"pushState"]({}, "",url);route(location.pathname);open(null);window.scrollTo(0,0)}
  function auth(cb:(u:Account)=>void){if(user?.first)cb(user);else open({done:cb})}
  async function refresh(){
    const result=await request<Account>("/auth/me").catch(()=>null)
    account(result);loaded(true);return result
  }
  useEffect(()=>{
    refresh()
    const back=()=>{route(location.pathname);open(null)}
    const network=()=>{status(navigator.onLine);if(navigator.onLine)config.retry()}
    addEventListener("popstate",back);addEventListener("online",network);addEventListener("offline",network)
    return ()=>{removeEventListener("popstate",back);removeEventListener("online",network);removeEventListener("offline",network)}
  },[])
  useEffect(()=>{if(message){const id=setTimeout(()=>toast(""),3000);return ()=>clearTimeout(id)}},[message])
  const cfg=config.data,parts=path.split("/")
  const protect=["/dashboard","/tree/new","/open","/login"].includes(path)||parts[1]==="gift"
  useEffect(()=>{if(ready&&protect&&!user?.first)open({done:()=>{if(path==="/login")go("/dashboard",true)}})},[ready,path,user?.first])
  useEffect(()=>{
    if(!cfg)return
    const remaining=Date.parse(cfg.unlockAt)-Date.parse(cfg.serverTime)
    if(remaining<=0)return
    const id=setTimeout(()=>{if(remaining<2147483000)location.reload();else config.retry()},Math.min(2147483000,remaining+300))
    return ()=>clearTimeout(id)
  },[cfg])
  if(!cfg||!ready)return config.waiting
  const active=protect&&!user?.first?<Home/>:path==="/"?<Home/>:path==="/privacy"?<Privacy/>:path==="/dashboard"||path==="/login"?<Dashboard/>:path==="/tree/new"?<MakeTree/>:
    parts[1]==="open"?<Open token={parts[2]}/>:parts[1]==="t"&&!parts[3]?<Shared token={parts[2]}/>:
    parts[1]==="gift"&&parts[3]==="success"?<Success id={parts[2]}/>:parts[1]==="gift"||parts[1]==="t"||path==="/send"?<Gift token={parts[1]==="t"?parts[2]:undefined} id={parts[1]==="gift"?parts[2]:undefined}/>:<Home/>
  return <AppContext.Provider value={{user,config:cfg,refresh,go,auth,toast}}>
    <header><button className="word" onClick={()=>go("/")}><Holly/>{cfg.brand}</button>
      <button className="account" onClick={()=>go(user?"/dashboard":"/login")}><Icon name="user" size={17}/>{user?.first||"Sign in"}</button></header>
    <div className="page" key={path}>{active}</div>
    {path==="/"&&<button className="privacy" onClick={()=>go("/privacy")}>Privacy & terms</button>}
    {login&&<Login success={u=>{open(null);login.done(u)}} cancel={()=>{open(null);if(protect)go("/")}}/>}
    {(!online||message)&&<div role="status" className="toast">{online?message:"You’re offline. Reconnect to continue."}</div>}
  </AppContext.Provider>
}
createRoot(document.getElementById("root")!).render(<App/>)
