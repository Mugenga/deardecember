export const colors={pine:"#22604c",sage:"#86a99a",mint:"#93d6bb",lilac:"#b3a2de",rose:"#ed9ca9",berry:"#bf303c",ivory:"#fff2d5",gold:"#e7af4e",night:"#254365",ice:"#87c8e5"}
export const keys=Object.keys(colors) as Color[]
export type Color=keyof typeof colors
export const ornaments=["bauble","star","bell","cane","heart","snowflake"] as const
export type Decoration=typeof ornaments[number]
export const styles=["ceramic","classic","snowy","pastel"] as const, toppers=["star","heart","bow","snowflake"] as const, lights=["warm","multi","cool","off"] as const
export const shapes=["cube","tall","flat","round"] as const,finishes=["matte","glossy","metallic","patterned"] as const
export type Theme={version:1,style:typeof styles[number],color:Color,topper:typeof toppers[number],lights:typeof lights[number],ornaments:Decoration[]}
export type Appearance={version:1,shape:typeof shapes[number],finish:typeof finishes[number],color:Color,ribbon:Color,ornament:Decoration|null}
export type Parcel={appearance:Appearance,key:string,id?:string,opened?:boolean}
export type Tree={createdAt:string,theme:Theme,name:string,packages:Parcel[],count:number,released:boolean,shareToken?:string,channel?:"email"|"sms",seed:string}
export type Direct={theme:Theme,name:string,channel:"email"|"sms",contact:string}
export type Card="holly"|"pink"|"night"
export type Content={amount?:number,appearance:Appearance,message:string,anonymous:boolean,signature:string,decorated:boolean,card:Card|null}
export type Draft={amount:number,paidTotal?:number,id:string,status:string,recipient:string,direct:Direct|null,theme:Theme,shareToken?:string,content:Content,media:string[],fee:number|null}
export type Quote={principal:number,collectionFee:number,payoutFee:number,fee:number,total:number,quote:string,expires:string}
export type Account={freeRemaining:number,paidRemaining:number,available:number,first:string,last:string,email:string,phone?:string,free:boolean,id:string}
export type Config={freeAllowance:number,checkoutVersion:string,money:boolean,moneyMin?:number,moneyMax?:number,season:number,mtnHelp:boolean,brand:string,serverTime:string,unlockAt:string,deliveryAt:string,closed:boolean,fee:number,support:string}
export type Payment={status:string,reference:string,network:string,amount:number}
export const base:Theme={version:1,style:"ceramic",color:"pine",topper:"star",lights:"warm",ornaments:["bauble","star","bell","heart"]}
export const present:Appearance={version:1,shape:"cube",finish:"glossy",color:"berry",ribbon:"gold",ornament:null}
export const initial:Content={appearance:present,message:"",anonymous:false,signature:"",decorated:false,card:null}
export const demo:Parcel[]=(["berry","ivory","night","rose","mint","berry","gold","night","sage","rose"] as Color[]).map((color,i)=>({
 key:"demo-"+i,appearance:{...present,color,ribbon:(["gold","berry","ivory","berry","gold"] as Color[])[i%5],shape:shapes[[0,1,2,3,0,1,2,0,3,1][i]],finish:i===1||i===4?"patterned":"glossy"}}))
export const api=import.meta.env.VITE_CHRISTMAS_API||"/api/v1/christmas"
export class ApiError extends Error{constructor(public code:string,public status:number,public details?:Quote){super(code)}}
export async function request<T>(path:string,data?:unknown,method=data===undefined?"GET":"POST"):Promise<T>{
  const r=await fetch(api+path,{method,credentials:"include",headers:{"X-Santa":"1",...(data!==undefined?{"Content-Type":"application/json"}:{})},
    body:data===undefined?undefined:JSON.stringify(data),cache:"no-store",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(35000)})
  const body=await r.json().catch(()=>({code:"SERVICE_UNAVAILABLE"}))
  if(!r.ok)throw new ApiError(body.code,r.status,body.details)
  return body
}
export function upload(path:string,file:File,progress:(x:number)=>void){
  return new Promise<string>((resolve,reject)=>{
    const x=new XMLHttpRequest(),data=new FormData()
    data.set("photo",file);x.open("POST",api+path);x.withCredentials=true;x.timeout=60000;x.setRequestHeader("X-Santa","1")
    x.upload.onprogress=e=>progress(Math.round(e.loaded/e.total*100))
    x.responseType="json";x.onload=()=>x.status===201?resolve(x.response.id):reject(new ApiError(x.response?.code,x.status))
    x.onerror=x.ontimeout=()=>reject(new Error("offline"));x.send(data)
  })
}
export const rw=(value:string)=>value.replace(/[\s()-]/g,"").replace(/^(\+?250|0)/,"").slice(0,12)
export const money=(n:number)=>n?n.toLocaleString("en-US")+" RWF":"Free"
export const nice=(s:string)=>s==="sms"?"SMS":s[0]?.toUpperCase()+s.slice(1).replaceAll("_"," ")
export const errors:Record<string,string>={
  CHRISTMAS_DISABLED:"Dear December is currently unavailable. Please try again later.",
  INVALID_AMOUNT:"Check the amount and try again.",MONEY_DISABLED:"Money gifts are currently unavailable.",
  USE_RECIPIENT_PHONE:"Use the number that received your tree link.",ALREADY_CLAIMED:"This withdrawal has already been requested. Reopen the gift for its status.",
  INVALID_OR_EXPIRED_CODE:"That code is incorrect or has expired. Try again or request a new code.",
  RATE_LIMITED:"Please wait before trying again.",INVALID_INPUT:"Check the details and try again.",PHOTO_LIMIT:"You can add up to five photos.",
  EMPTY_GIFT:"Choose a present, select a card or add a message or photo first.",INVALID_CONTACT:"Check the email or Rwandan phone number.",
  INVALID_IMAGE:"Choose a valid JPEG, PNG or WebP photo under 5 MB and 24 megapixels.",UPLOAD_LIMIT:"Choose a photo under 5 MB.",
  SUBMISSIONS_CLOSED:"Gift giving is closed for this Christmas.",CODE_DELIVERY_UNAVAILABLE:"We couldn’t send your code. Please try again later.",
  CONTACT_MERGE_SUPPORT:"Both contacts have trees. Contact support to keep your gifts together.",SIGNATURE_REQUIRED:"Sign your card or choose Anonymous.",
  LOCKED_UNTIL_CHRISTMAS:"Gifts open at midnight on Christmas Day.",NOT_FOUND:"This link has expired or is no longer available.",
  QUOTE_CHANGED:"Your gift count changed. Try again.",PAYMENT_PENDING:"A payment is already in progress. Check your sent gifts.",
  SIGN_IN_REQUIRED:"Please sign in again.",CLAIM_AVAILABLE:"A tree is waiting for you. Claim it to keep its decorations and gifts."
}
export function describe(e:unknown){return e instanceof ApiError?errors[e.code]||"We couldn’t complete that. Please try again.":"Check your connection and try again."}
