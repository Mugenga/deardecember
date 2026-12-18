import {useEffect,useRef,useState} from "react"
import {Tree} from "./domain"
import {Icon} from "./Stage"
import {useApp} from "./ui"

const targets=["WhatsApp status","Instagram story","Snapchat story","TikTok story"]
const marks=[
  "M4 21l1.2-4A9 9 0 1 1 9 20L4 21M9 8c-3 2 5 10 7 7l-2-2-1 1-3-3 1-1z",
  "M8 3h8q5 0 5 5v8q0 5-5 5H8q-5 0-5-5V8q0-5 5-5M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M17.5 6.6v.6",
  "M6.5 10C5 1 19 1 17.5 10q4-1 1 2c-1.5 1 0 4 3 5l-3 1-.5 1.5C14 18.5 15 21 12 21s-2-2.5-5.5-1.5L6 18l-3-1c3-1 4.5-4 3-5q-3-3 .5-2Z",
  "M14 3v12a5.5 5.5 0 1 1-5.5-5.5H10v3a2.7 2.7 0 1 0 1.2 2.5V3H14c1 3 3 4 6 4v3q-3 0-6-2"
]
function Mark({index}:{index:number}){
  return <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round" aria-hidden><path d={marks[index]}/></svg>
}

async function storyImage(tree:Tree,url:string,brand:string,unlock:string){
  const card=document.createElement("canvas")
  card.width=1080;card.height=1920
  const ctx=card.getContext("2d")!
  const bg=ctx.createLinearGradient(0,0,0,1920)
  bg.addColorStop(0,"#fffaf1");bg.addColorStop(1,"#efe9dc")
  ctx.fillStyle=bg;ctx.fillRect(0,0,1080,1920)
  ctx.fillStyle="#193f32";ctx.font="italic 48px Georgia"
  ctx.fillText(brand,80,202,555)
  const days=Math.max(0,Math.ceil((Date.parse(unlock)-Date.now())/86400000))
  ctx.font="36px Arial";ctx.textAlign="right"
  ctx.fillText(days===1?"1 day to go":days+" days to go",1000,202)
  ctx.textAlign="left";ctx.font="italic 104px Georgia"
  ctx.fillText(tree.name+"’s tree",74,353,928)
  try{
    const {render}=await import("./renderer")
    const source=document.createElement("canvas")
    const scene=render(source)
    try{
      scene.load(tree.theme,tree.packages,tree.seed,false)
      scene.frame(-0.32,1,1,false,-1,0,0,1080)
      ctx.drawImage(source,0,355)
    }finally{scene.dispose();source.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext()}
  }catch{
    const svg=document.querySelector(".stage .illustration")
    if(!svg)throw Error("Tree unavailable")
    const image=new Image()
    image.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(new XMLSerializer().serializeToString(svg))
    await image.decode();ctx.drawImage(image,40,365,1000,1025)
  }
  ctx.font="56px Georgia"
  ctx.fillText(tree.count?tree.count+(tree.count===1?" gift":" gifts")+" under the tree":"No gifts yet.",80,1435)
  ctx.font="italic 60px Georgia";ctx.fillText("They open on December 25.",80,1512)
  ctx.fillStyle="#193f32";ctx.beginPath();ctx.roundRect(78,1570,924,118,59);ctx.fill()
  ctx.fillStyle="#fffaf1";ctx.textAlign="center";ctx.font="bold 46px Arial"
  ctx.fillText(url.replace(/^https?:\/\//,""),540,1645,825)
  const blob=await new Promise<Blob|null>(done=>card.toBlob(done,"image/png"))
  if(!blob)throw Error("No image")
  return new File([blob],"dear-december.png",{type:"image/png"})
}

export function Share({tree}:{tree:Tree}){
  const {config,go}=useApp()
  const [open,setOpen]=useState(false)
  if(config.closed||tree.released)return null
  return <div className="tree-actions">
    {tree.shareToken&&<button className="primary" onClick={()=>setOpen(true)}>
      {tree.count?"Invite more gifters":"Share my tree"}
    </button>}
    <button className="secondary" onClick={()=>go("/send")}><Icon name="gift"/>Gift your friends</button>
    {open&&tree.shareToken&&<ShareDialog tree={tree} onClose={()=>setOpen(false)}/>}
  </div>
}

function ShareDialog({tree,onClose}:{tree:Tree,onClose:()=>void}){
  const {config}=useApp()
  const dialog=useRef<HTMLDialogElement>(null)
  const linkField=useRef<HTMLInputElement>(null)
  const [message,setMessage]=useState("")
  const [card,setCard]=useState<{file:File,src:string}>()
  const url=location.origin+"/t/"+tree.shareToken
  const text="Leave a gift under my Christmas tree 🎄"
  useEffect(()=>{
    dialog.current?.showModal()
    let active=true,src=""
    storyImage(tree,url,config.brand,config.unlockAt).then(file=>{
      if(active){src=URL.createObjectURL(file);setCard({file,src})}
    }).catch(()=>{if(active)setMessage("Couldn’t make your story. You can still share the link.")})
    return ()=>{active=false;if(src)URL.revokeObjectURL(src)}
  },[tree,url,config.brand,config.unlockAt])
  async function copy(){
    try{await navigator.clipboard.writeText(url);setMessage("Link copied")}
    catch{
      const input=linkField.current
      if(!input)return
      input.focus()
      input.select()
      input.setSelectionRange(0,url.length)
      let copied=false
      try{copied=document.execCommand("copy")}catch{}
      setMessage(copied?"Link copied":"Your link is selected. Tap and hold to copy it.")
    }
  }
  function save(){
    if(!card)return
    const a=document.createElement("a");a.href=card.src;a.download=card.file.name;a.click()
  }
  async function share(target?:string){
    const files=target&&card?[card.file]:undefined
    const data=files?{files,...(target===targets[0]?{text:url}:{})}:{text,url}
    try{
      if(navigator.share&&(!files||navigator.canShare?.({files}))){
        await navigator.share(data);return
      }
    }catch(e){if((e as Error).name==="AbortError")return}
    if(target){save();setMessage("Add the saved image to your "+target+".")}
    else await copy()
  }
  return <dialog className="share" ref={dialog} aria-label="Share your tree" onClose={onClose}>
      <button className="close" aria-label="Close sharing" onClick={()=>dialog.current?.close()}><Icon name="close"/></button>
      <h2>Share your tree</h2><p>Anyone with this link can leave you a gift. Only you open them.</p>
      <div className="copyline"><input ref={linkField} aria-label="Your tree link" readOnly value={url} onFocus={e=>e.target.select()}/>
        <button onClick={copy}><Icon name="copy" size={18}/>{message==="Link copied"?"Copied!":"Copy link"}</button></div>
      <p className="share-note" role="status">{message}</p>
      <div className="sendrow"><button className="primary" onClick={()=>share()}>Send link</button>
        <a className="secondary" href={"https://wa.me/?text="+encodeURIComponent(text+" "+url)} target="_blank" rel="noreferrer"><Mark index={0}/>WhatsApp</a></div>
      <div className="story"><div>{card?<button className="preview" aria-label="Save story image" onClick={save}><img src={card.src} alt={tree.name+"’s tree"}/></button>:<span className="spin"/>}</div>
        <div><h3>For your status or story</h3><p>Your link is on the image. Pick the app when sharing.</p>
          {targets.map((target,i)=><button className="storybutton" disabled={!card} key={target} onClick={()=>share(target)}><Mark index={i}/>{target}</button>)}
        </div>
      </div>
    </dialog>
}
