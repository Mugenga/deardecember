import {useEffect,useState,useRef} from "react"
import {Content,Draft,Direct,Account,Tree,initial,base,request,upload,Quote,ApiError,Payment,money,api,shapes,finishes,ornaments,colors,Card,describe,nice,Parcel} from "./domain"
import {useApp,Panel,Options,Palette,TreeForm,Phone,useAction,useData,Loading} from "./ui"
import {Holly,Icon,Stage} from "./Stage"

type View={message:string,signature:string,card:Card|null,anonymous?:boolean}
export function Postcard({value:d}:{value:View}){
  return <article className={"postcard "+(d.card||"plain")}>
    {d.card==="holly"?<Holly/>:<Icon name={d.card==="night"?"snowflake":d.card==="pink"?"heart":"gift"} size={32}/>}
    <h2>{d.card==="night"?"A little Christmas magic":d.card==="pink"?"With love":d.card?"Merry Christmas!":"For you"}</h2>
    <p>{d.message}</p><em>{d.anonymous?"Anonymous":d.signature}</em>
  </article>
}
export function Photos({media,path}:{media:string[],path:string}){
  const [pos,set]=useState(0)
  if(!media.length)return null
  return <div className="gallery"><img src={api+path+"/media/"+(media[pos]||media[0])} alt={"Memory "+(pos+1)}/>
    {media.length>1&&<div className="bar"><button aria-label="Previous photo" onClick={()=>set((pos+media.length-1)%media.length)}><Icon name="back"/></button>
    <span>{pos+1} / {media.length}</span><button aria-label="Next photo" onClick={()=>set((pos+1)%media.length)}><Icon name="arrow"/></button></div>}
  </div>
}
function Price({quote:q}:{quote:Quote}){
  return <dl className="gift-price">
    <div><dt>Recipient gets</dt><dd>{money(q.principal)}</dd></div>
    <div><dt>Gift fee</dt><dd>{money(q.fee)}</dd></div>
    <div><dt>Transaction fees</dt><dd>{money(q.collectionFee+q.payoutFee)}</dd></div>
    <div><dt>You pay</dt><dd>{money(q.total)}</dd></div>
  </dl>
}
const steps=["Decorate","Your card","Memories","Review"]
export function Gift({token,id}:{token?:string,id?:string}){
  const [start,set]=useState<{draft?:Draft,t?:Tree}>(),[error,fail]=useState("")
  useEffect(()=>{
    const read=async()=>set(id?{draft:await request<Draft>("/gifts/"+id)}:token?{t:{...await request<Tree>("/trees/share/"+token),shareToken:token}}:{})
    read().catch(e=>fail(describe(e)))
  },[id,token])
  if(!start)return <Loading error={error} retry={()=>location.reload()}/>
  return <Editor {...start}/>
}
function Editor({draft,t}:{draft?:Draft,t?:Tree}){
  const {user,config,auth,go,toast,refresh}=useApp()
  const key=useRef(crypto.randomUUID())
  const [id,identify]=useState(draft?.id),[status,mark]=useState(draft?.status)
  const [step,move]=useState(draft?draft.status==="draft"?0:3:t?0:-1)
  const cache="wrap-"+(t?.seed||"direct")
  const [d,update]=useState<Content>(()=>{
    const wrap=!draft&&sessionStorage.getItem(cache)
    return draft?.content||{...initial,...(wrap?JSON.parse(wrap):{}),signature:user?.first||""}
  })
  const [direct,change]=useState<Direct>(draft?.direct||{name:"",contact:"",channel:"email",notify:false,theme:base})
  const [media,images]=useState<string[]>(draft?.media||[]),[progress,percent]=useState<number|null>(null)
  const [quote,price]=useState<Quote>(),[consent,agree]=useState(false),[payment,paymentState]=useState<Payment>()
  const [network,choose]=useState<"MTN_RW"|"AIRTEL_RW">("MTN_RW"),[phone,number]=useState(""),[requesting,attempt]=useState(false),[verifying,verify]=useState(false)
  const [paymentKey,newKey]=useState(crypto.randomUUID()),[confirmDelete,confirm]=useState(false)
  const {run,error,fail,busy}=useAction()
  const invite=t?.shareToken||draft?.shareToken,recipient=invite?t?.name||draft?.recipient:direct.name
  const name=recipient||"someone",appearance=d.appearance,theme=invite?t?.theme||draft!.theme:direct.theme
  const path="/gifts/"+id
  const pending=status==="pending",accepted=!!status&&!["draft","failed","pending"].includes(status)
  const checkout=step===4||pending
  const networkOK=network==="MTN_RW"?/^7[89]\d{7}$/.test(phone):/^7[23]\d{7}$/.test(phone)
  const invalidAmount=!!d.amount&&(!config.money||d.amount<config.moneyMin!||d.amount>config.moneyMax!)
  const meaningful=!!(d.amount||d.decorated||d.message.trim()||d.card||media.length||appearance.ornament)
  const directOK=direct.name.trim()&&(direct.channel==="email"?/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(direct.contact):/^7[2389]\d{7}$/.test(direct.contact))
  function decorate(patch:Partial<typeof appearance>){
    const wrap={appearance:{...appearance,...patch},decorated:true}
    update({...d,...wrap})
    if(!id)sessionStorage.setItem(cache,JSON.stringify(wrap))
  }
  function to(i:number){fail("");move(i);document.querySelector(".scroll")?.scrollTo(0,0)}
  async function persist(u:Account){
    const content={...d,signature:d.signature||u.first}
    const payload={content,...(invite?{}:{direct})}
    const gift=id?await request<Draft>(path,{...payload,order:media},"PATCH"):
      await request<Draft>("/gifts",{...payload,key:key.current,...(invite?{shareToken:invite}:{})})
    identify(gift.id);update(content);mark(gift.status);images(gift.media)
    sessionStorage.removeItem(cache)
    history.replaceState({},"","/gift/"+gift.id+"/edit")
    return gift.id
  }
  function save(next:number){
    auth(u=>run(async()=>{
      agree(false);price(undefined)
      const saved=await persist(u)
      if(next===9){toast("Draft saved");go("/dashboard");return}
      if(next===3)price(await request<Quote>("/gifts/"+saved+"/quote",{}))
      to(next)
    }))
  }
  async function acceptedGift(){await refresh();go("/gift/"+id+"/success",true)}
  function checkPayment(result:Payment){
    paymentState(result)
    if(result.status==="paid"){void acceptedGift();return}
    if(["failed","expired"].includes(result.status)){
      mark("failed");newKey(crypto.randomUUID());agree(false);move(3)
      request<Quote>(path+"/quote",{}).then(price).catch(e=>fail(describe(e)))
    }else mark("pending")
  }
  useEffect(()=>{
    if(status==="failed"&&id&&!quote)request<Quote>(path+"/quote",{}).then(price).catch(e=>fail(describe(e)))
    if(!pending||!id)return
    let timer=0,alive=true,checks=0
    async function poll(){
      try{if(checks>0)verify(true);const r=await request<Payment>(path+"/payments/current")
        if(!alive)return
        verify(false);checkPayment(r);fail("")
        if(!["pending","requesting"].includes(r.status))return
      }catch{if(alive)fail("Waiting for a connection. Don’t pay again.")}
      if(alive)timer=window.setTimeout(poll,++checks<10?4000:12000)
    }
    void poll()
    return ()=>{alive=false;clearTimeout(timer)}
  },[pending,id])
  async function submit(){
    if(!quote||!consent)return
    if(quote.total&&!checkout){to(4);return}
    const payload={quote:quote.quote,consent}
    try{
      if(quote.total){
        attempt(true)
        const result=await request<Payment>(path+"/payments",{...payload,phone,network,key:paymentKey})
        checkPayment(result)
      }else{
        const result=await request<{status:string}>(path+"/submit",payload)
        if(result.status==="accepted")await acceptedGift()
      }
    }catch(e){
      if(e instanceof ApiError&&e.code==="QUOTE_CHANGED"){price(e.details);agree(false);to(3)}
      else if(quote.total&&(!(e instanceof ApiError)||e.status>=500)){
        try{checkPayment(await request<Payment>(path+"/payments/current"));return}catch{fail("Check your dashboard for payment status before retrying.");return}
      }
      throw e
    }finally{attempt(false)}
  }
  function add(files:File[]){
    run(async()=>{
      if(files.length+media.length>5)throw new ApiError("PHOTO_LIMIT",400)
      try{
        for(const file of files){
          if(file.size>5242880)throw new ApiError("UPLOAD_LIMIT",413)
          percent(0)
          const mid=await upload(path+"/media",file,percent)
          images(list=>[...list,mid])
        }
      }finally{percent(null)}
    })
  }
  function reorder(i:number,dir:number){
    const next=[...media];next.splice(i+dir,0,...next.splice(i,1));images(next)
  }
  const parcels:Parcel[]=[{key:id||"new",appearance},...(t?.packages||[])]
  const footer=accepted||pending?<button className="primary" onClick={()=>go("/dashboard")}>Back to dashboard</button>:
    <button className="primary" disabled={busy||config.closed||step===2&&invalidAmount||step===-1&&!directOK||step>=3&&(!quote||!consent||!meaningful||checkout&&!networkOK)} onClick={()=>{
      if(step<1)to(step+1)
      else if(step<3)save(step+1)
      else run(submit)
    }}>{requesting?"Requesting payment…":busy?"Saving…":config.closed?"Gift giving closed":step===-1?"Decorate a gift":step===0?"Next · Your card":step===1?"Next · Memories":step===2?"Review gift":quote?.total?(checkout?"Pay ":"Checkout · ")+money(quote.total):"Leave gift"}<Icon name="arrow"/></button>
  return <Panel title={checkout?"Checkout":step===-1?"Send a gift":"A gift for "+name}
    back={pending||accepted||step===(invite?0:-1)?undefined:()=>to(step-1)}
    footer={footer} error={error} stage={<Stage theme={theme} parcels={step===-1?[]:parcels} seed={t?.seed}/>}>
    {checkout?<div className="checkout"><h2>{money(quote?.total||payment?.amount||config.fee)}</h2><p>{d.amount?"Money gift":"Gift fee"} · {name}</p>{!!quote?.principal&&<Price quote={quote}/>}
      {pending?<div role="status">{payment?.status!=="review"&&<span className="spin"/>}<h3>{payment?.status==="review"?"Payment under review":payment?.status==="requesting"?"Requesting payment…":verifying?"Verifying payment…":"Waiting for approval"}</h3>
      <p>{payment?.status==="review"?"Contact support with your reference. Please don’t pay again.":"Approve on your phone. We’ll verify the payment with your provider."}</p>{config.mtnHelp&&payment?.network==="MTN_RW"&&payment.status==="pending"&&<p>Didn't get a prompt? Dial *182*7*1# on your MTN number.</p>}<small>{payment?.reference}</small></div>:<>
        {payment&&<p className="error">Payment {payment.status}. You can try again.</p>}
        <div className="networks">{(["MTN_RW","AIRTEL_RW"] as const).map((n,i)=><button key={n} aria-pressed={network===n} onClick={()=>choose(n)}>
          <img alt="" src={i?"/airtel-money.png":"/mtn-momo.png"}/>{i?"Airtel Money":"MTN MoMo"}</button>)}</div>
        <Phone value={phone} set={number}/>
        {phone&&!networkOK&&<p className="error">Check the number and network.</p>}
        <p>Approve the request on your phone. Never enter your PIN here.</p>
        {!consent&&<label className="tick"><input type="checkbox" checked={consent} onChange={e=>agree(e.target.checked)}/>I have permission to share these details and photos.</label>}
      </>}<small>New payments close at midnight on December 25, Kigali time.</small>
    </div>:step===-1?<><label>Recipient’s name<input maxLength={50} value={direct.name} placeholder="First name" onChange={e=>change({...direct,name:e.target.value})}/></label>
      <Options label="Send by" values={["email","sms"] as const} value={direct.channel} change={channel=>change({...direct,channel,contact:""})}/>
      {direct.channel==="sms"?<Phone value={direct.contact} set={contact=>change({...direct,contact})}/>:<label>Recipient’s email<input type="email" value={direct.contact} placeholder="friend@example.com" onChange={e=>change({...direct,contact:e.target.value})}/></label>}
      <label className="tick"><input type="checkbox" checked={direct.notify} onChange={e=>change({...direct,notify:e.target.checked})}/>Notify them now</label>
      <details><summary>Style a new tree</summary><TreeForm theme={theme} set={theme=>change({...direct,theme})}/></details></>:<>
      {!accepted&&<nav className="steps">{steps.map((x,i)=><button key={x} disabled={i>step||busy} aria-current={i===step?"step":undefined} onClick={()=>to(i)}>{x}</button>)}</nav>}
      {step===0?<><Options label="Shape" values={shapes} value={appearance.shape} change={shape=>decorate({shape})} art={name=><Icon name={name} size={32}/>}/>
        <Options label="Finish" values={finishes} value={appearance.finish} change={finish=>decorate({finish})} art={x=><i className={"finish "+x} style={{backgroundColor:colors[appearance.color]}}/>}/>
        <Palette label="Wrapping" value={appearance.color} change={color=>decorate({color})}/>
        <Palette label="Ribbon" value={appearance.ribbon} change={ribbon=>decorate({ribbon})}/>
        <Options label="Add an ornament" values={ornaments} value={appearance.ornament?[appearance.ornament]:[]} change={ornament=>decorate({ornament:appearance.ornament===ornament?null:ornament})} art={name=><Icon name={name} size={23}/>}/>
        <fieldset><legend>Quick picks</legend>{(["berry","night","mint"] as const).map((color,i)=><button className="link" key={color} onClick={()=>decorate({color,ribbon:i===1?"gold":"ivory",shape:shapes[i],finish:finishes[i]})}>{["Holly","Midnight","Frost"][i]}</button>)}</fieldset></>:step===1?<>
        <Options label="Postcard" values={["holly","night","pink"] as const} value={d.card?[d.card]:[]} change={card=>update({...d,card:d.card===card?null:card})}/>
        <Postcard value={d}/><label>Your message<textarea rows={4} placeholder="Write something for Christmas morning…" value={d.message} maxLength={2000} onChange={e=>update({...d,message:e.target.value})}/><small>{d.message.length} / 2,000</small></label>
        {!d.anonymous&&<label>Signed by<input value={d.signature} placeholder={user?.first||"Your name"} maxLength={50} onChange={e=>update({...d,signature:e.target.value})}/></label>}
        <label className="tick"><input type="checkbox" checked={d.anonymous} onChange={e=>update({...d,anonymous:e.target.checked})}/>Anonymous</label></>:step===2?<>
        {(config.money||!!d.amount)&&<div className="cash">
          <label>Money gift in RWF (optional)<input inputMode="numeric" placeholder="Enter amount" value={d.amount||""}
            onChange={e=>update({...d,amount:Number(e.target.value.replace(/\D/g,"").slice(0,9))})}/></label>
          {config.money?<small className={invalidAmount?"error":""}>{money(config.moneyMin!)} to {money(config.moneyMax!)}. You cover transaction fees so {name} gets the full amount.</small>
            :<small className="error">Money gifts are paused. Clear the amount to continue.</small>}
        </div>}
        <h2>Photo memories</h2><p>Up to five photos · 5 MB each</p>
        <label className="upload"><Icon name="upload"/>Add photos<input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy||media.length>=5} onChange={e=>{add(Array.from(e.target.files||[]));e.target.value=""}}/></label>
        {progress!==null&&<progress max={100} value={progress}/>}
        {media.map((m,i)=><div className="memory" key={m}><img src={api+path+"/media/"+m+"?thumb=1"} alt={"Photo "+(i+1)}/>
          <button disabled={busy||i===0} aria-label="Move earlier" onClick={()=>reorder(i,-1)}><Icon name="back"/></button>
          <button disabled={busy||i===media.length-1} aria-label="Move later" onClick={()=>reorder(i,1)}><Icon name="arrow"/></button>
          <button disabled={busy} aria-label="Remove photo" onClick={()=>run(async()=>{await request(path+"/media/"+m,undefined,"DELETE");images(media.filter(x=>x!==m))})}><Icon name="close"/></button>
        </div>)}</>:<>
          <p>{nice(appearance.color)} {appearance.shape} · {appearance.finish} · {media.length} photos</p>
          <Postcard value={d}/><Photos path={path} media={media}/>
          <p>Opens December 25 at midnight · Kigali</p>
          {!invite&&<p>{direct.contact}</p>}
          {accepted?<h3>{nice(status!)}{d.amount?" · "+money(d.amount):""}</h3>:quote?.principal?<Price quote={quote}/>:<h3>{quote?"Gift fee · "+money(quote.total):"Checking price…"}</h3>}
          {!accepted&&<>{!meaningful&&<p className="error">Select a present, card or memory to continue.</p>}
            <label className="tick"><input type="checkbox" checked={consent} onChange={e=>agree(e.target.checked)}/>I have permission to share these details and photos.</label></>}
      </>}
      {!accepted&&<><button className="link" disabled={busy} onClick={()=>save(9)}>Save draft</button>
      {id&&status==="draft"&&<button className="link" disabled={busy} onClick={()=>confirmDelete?run(async()=>{await request(path,undefined,"DELETE");go("/dashboard")}):confirm(true)}>{confirmDelete?"Confirm delete":"Delete draft"}</button>}</>}
    </>}
  </Panel>
}
export function Success({id}:{id:string}){
  const {go}=useApp(),{data:g,waiting}=useData<Draft>("/gifts/"+id)
  if(!g)return waiting
  if(!["scheduled","sent","released","opened"].includes(g.status))return <Loading error="Gift not yet accepted." retry={()=>go("/dashboard")}/>
  return <Panel title={"Gift left for "+g.recipient} stage={<Stage theme={g.theme} parcels={[{key:g.id,appearance:g.content.appearance}]} pop/>}>
    <div className="success"><Holly/><h2>All wrapped up.</h2><p>Ready to open on December 25.</p></div>
    <button className="primary" onClick={()=>go("/send")}>Send another gift</button><button className="link" onClick={()=>go("/dashboard")}>View my tree</button>
  </Panel>
}
