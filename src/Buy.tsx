import {useEffect,useRef,useState} from "react"
import {ApiError,base,describe,money,request,Theme} from "./domain"
import {Panel,Phone,useApp} from "./ui"
import {Stage} from "./Stage"

type Order={key:string,reference:string,status:string,quantity:number,network:string,issue?:string}
type Result={available:number,payment:Order|null}
const problems:Record<string,string>={
  phone:"Check your number and mobile network.",
  busy:"Please wait a minute and try again.",
  unavailable:"Payments are unavailable right now. Please try again later.",
  failed:"Your payment didn’t go through. Try again."
}

export function Approval({network,review,reference}:{network:string,review?:boolean,reference?:string}){
  return <div className="approval" role="status" aria-live="polite">
    {review?<><h2>We’re checking your payment</h2><p>Keep this reference in case you need help.</p><small>{reference}</small></>:<>
      <span className="spin"/><h2>Approve the payment on your phone</h2>
      {network==="MTN_RW"?<p>No prompt yet? Dial <strong>*182*7*1#</strong> to approve.</p>:<p>Look for the Airtel Money prompt.</p>}
    </>}
  </div>
}

export function Buy({theme=base,onDone}:{theme?:Theme,onDone:()=>void}){
  const {config,user,refresh,toast}=useApp()
  const storage="gift-order-"+config.season+"-"+user!.id
  const [count,setCount]=useState("1"),[phone,setPhone]=useState("")
  const [network,choose]=useState("MTN_RW"),[error,fail]=useState("")
  const [order,setOrder]=useState<Order|null>(null),[checking,setChecking]=useState(true)
  const [lookup,setLookup]=useState<string|null>(()=>sessionStorage.getItem(storage)||"")
  const locked=useRef(false)
  const quantity=Number(count)
  const valid=network==="MTN_RW"?/^7[89]\d{7}$/.test(phone):/^7[23]\d{7}$/.test(phone)
  function update({payment,available}:Result){
    setChecking(false)
    if(available>0){
      sessionStorage.removeItem(storage)
      setLookup(null)
      void refresh().then(me=>{
        if(me?.available){toast(me.available===1?"You have 1 gift":"You have "+me.available+" gifts");onDone()}
        else fail("Refresh to check your gifts.")
      })
      return
    }
    if(payment&&["pending","requesting","review"].includes(payment.status)){
      sessionStorage.setItem(storage,payment.key)
      setOrder(payment);choose(payment.network);setCount(String(payment.quantity));setLookup(payment.key)
      return
    }
    sessionStorage.removeItem(storage);setLookup(null);setOrder(null);locked.current=false
    if(payment?.status==="failed"||payment?.status==="expired"){
      fail(payment.status==="expired"?"The payment request expired. Try again.":problems[payment.issue||"failed"])
    }
  }
  useEffect(()=>{
    if(lookup===null)return
    let alive=true,timer=0
    const poll=async()=>{
      try{
        const result=await request<Result>("/purchases"+(lookup?"/"+lookup:""))
        if(!alive)return
        fail("")
        if(lookup&&!result.payment&&!result.available){setLookup("");return}
        update(result)
        if(!result.payment||result.available||!["pending","requesting","review"].includes(result.payment.status))return
      }catch{
        if(!alive)return
        fail("Reconnecting to check your payment…")
      }
      if(alive)timer=window.setTimeout(poll,order?.status==="review"?20000:3500)
    }
    void poll()
    return ()=>{alive=false;clearTimeout(timer)}
  },[lookup])
  async function buy(){
    if(locked.current||!valid||!quantity)return
    locked.current=true
    const key=crypto.randomUUID()
    sessionStorage.setItem(storage,key)
    setOrder({key,quantity,network,status:"requesting",reference:""});fail("")
    try{update(await request<Result>("/purchases",{phone,network,key,quantity}))}
    catch(e){
      if(e instanceof ApiError&&e.status<500&&e.code!=="GIFTS_AVAILABLE"){
        sessionStorage.removeItem(storage);locked.current=false;setOrder(null);fail(describe(e))
      }else setLookup(key)
    }
  }
  return <Panel title={order?"Your payment":"Buy gifts"} error={error} stage={<Stage theme={theme}/>}
    footer={!checking&&!order&&<button className="primary" onClick={buy} disabled={!valid||quantity<1||quantity>100||config.closed}>
      {config.closed?"Gifting has closed":"Pay "+money(quantity*config.fee)}</button>}>
    {checking?<div className="approval"><span className="spin" aria-label="Checking your gifts"/></div>:
      order?<Approval network={order.network} reference={order.reference} review={order.status==="review"}/>:<>
      <h2>How many people are you gifting?</h2>
      <div className="quantity">
        <button aria-label="One less gift" disabled={quantity<=1} onClick={()=>setCount(String(quantity-1))}>−</button>
        <input aria-label="Number of gifts" inputMode="numeric" value={count} onFocus={e=>e.target.select()}
          onChange={e=>{const v=e.target.value;if(/^\d{0,3}$/.test(v)&&Number(v)<=100)setCount(v)}} onBlur={()=>setCount(String(quantity||1))}/>
        <button aria-label="One more gift" disabled={quantity>=100} onClick={()=>setCount(String(quantity+1))}>+</button>
      </div>
      <p className="per-gift">{money(config.fee)} per gift</p>
      <div className="networks">{["MTN_RW","AIRTEL_RW"].map((n,i)=><button key={n} aria-pressed={network===n} onClick={()=>choose(n)}>
        <img alt="" src={i?"/airtel-money.png":"/mtn-momo.png"}/>{i?"Airtel Money":"MTN MoMo"}</button>)}</div>
      <Phone value={phone} set={setPhone}/>
      {phone&&!valid&&<p className="error">Check the number and network.</p>}
    </>}
    <p className="cutoff">Gifting closes at midnight on December 25, Kigali time.</p>
  </Panel>
}
