import {useEffect,useState} from "react"
import {Tree,request,Card,money} from "./domain"
import {Stage,Icon} from "./Stage"
import {Phone,Panel,useAction,useApp,useData,Count} from "./ui"
import {Photos,Postcard} from "./Gift"
import {Share} from "./Share"
type Reveal={amount?:number,withdrawal?:string,message:string,signature:string,media:string[],card:Card|null}
export function Open({token}:{token?:string}){
  const path=token?"/open/"+token:"/trees/me"
  const {data:t,waiting,retry}=useData<Tree>(path)
  const {toast}=useApp(),{busy,error,run}=useAction()
  const [opened,show]=useState<{g:Reveal,id:string}>(),[selected,select]=useState(""),[offset,group]=useState(0)
  if(!t)return waiting
  const parcels=t.packages.slice(offset,offset+32)
  const pick=(index:number)=>{
    if(!t?.released||busy||opened)return
    const p=t.packages[index],id=p.id!
    group(Math.floor(index/32)*32)
    select(p.key)
    run(async()=>{
      try{
        const [g]=await Promise.all([request<Reveal>(path+"/gifts/"+id+"/open",{}),new Promise(r=>setTimeout(r,matchMedia("(prefers-reduced-motion: reduce)").matches?0:1500))])
        show({g,id});retry();document.querySelector(".scroll")?.scrollTo(0,0)
      }catch(e){select("");throw e}
    })
  }
  function back(){show(undefined);select("")}
  return <Panel title={t.released?"Merry Christmas, "+t.name+"!":t.name+"’s tree"} error={error} back={opened?back:undefined}
    stage={<Stage theme={t.theme} parcels={parcels} seed={t.seed} opening={selected} pick={t.released?i=>pick(i+offset):undefined}/>}
    footer={opened?<button className="primary" onClick={back}>Back to tree</button>:undefined}>
    {opened?<><Postcard value={opened.g}/>{!!opened.g.amount&&<Withdrawal path={path+"/gifts/"+opened.id} amount={opened.g.amount} state={opened.g.withdrawal!}/>}<Photos path={path+"/gifts/"+opened.id} media={opened.g.media}/></>:<>
      <Count tree={t} owner/>
      {!t.released&&<Share tree={t}/>}
      {t.released&&t.packages.map((p,i)=><button className="row" disabled={busy} key={p.key} onClick={()=>pick(i)}><Icon name="gift"/>Gift {i+1}<small>{p.key===selected?"Opening…":p.opened?"Open again":"Unwrap"}</small><Icon name="arrow"/></button>)}
      {t.released&&!t.count&&<p>No gifts under your tree yet.</p>}
      <button className="link" disabled={busy} onClick={()=>run(async()=>{await request(path+"/suppress",{});toast("Tree notifications stopped")})}>Stop tree notifications</button>
    </>}
  </Panel>
}

function Withdrawal({path,amount,state}:{path:string,amount:number,state:string}){
  const [status,setStatus]=useState(state),[phone,setPhone]=useState(""),[code,setCode]=useState("")
  const [challenge,setChallenge]=useState<{challenge:string,channel:string}>()
  const {busy,run,error}=useAction()
  const {config}=useApp()
  useEffect(()=>{
    if(!["queued","pending"].includes(status))return
    const timer=setInterval(()=>request<Reveal>(path).then(r=>setStatus(r.withdrawal!)).catch(()=>{}),6000)
    return ()=>clearInterval(timer)
  },[status,path])
  return <section className="cash">
    <small>Money gift</small><h2>{money(amount)}</h2>
    {status==="available"?<>
      {!challenge?<><Phone value={phone} set={setPhone}/>
        <button className="primary" disabled={busy||!/^7[2389]\d{7}$/.test(phone)} onClick={()=>run(async()=>{
          setChallenge(await request<{challenge:string,channel:string}>(path+"/withdraw/request-code",{phone}))
        })}>Send verification code</button></>:<>
        <p>Check the {challenge.channel==="email"?"email":"phone"} that received your tree link.</p>
        <label>Six-digit code<input autoComplete="one-time-code" inputMode="numeric" value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,"").slice(0,6))}/></label>
        <button className="primary" disabled={busy||code.length!==6} onClick={()=>run(async()=>{
          const r=await request<{status:string}>(path+"/withdraw/confirm",{phone,challenge:challenge.challenge,code})
          setStatus(r.status)
        })}>Withdraw to +250{phone}</button>
        <button className="link" disabled={busy} onClick={()=>{setChallenge(undefined);setCode("")}}>Change number or resend code</button>
      </>}
      {error&&<p role="alert" className="error">{error}</p>}
    </>:<p role="status">{status==="paid"?"Sent to your mobile money account.":status==="review"||status==="paused"?"Please contact "+config.support+" about this withdrawal.":"Sending to your mobile money account…"}</p>}
  </section>
}
