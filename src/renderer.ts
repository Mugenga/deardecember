import {sculpt} from "./sculpt"
import {Theme,Parcel} from "./domain"
const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 pos;
layout(location=1) in vec3 norm;
layout(location=2) in vec3 pigment;
layout(location=3) in vec3 params;
uniform vec2 scale;
uniform float time,angle,selected,progress,pop;
uniform vec3 pivot;
out vec3 normal,albedo,world,local;
out float finish,part;
mat2 turn(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
void main(){
  vec3 p=pos,n=norm;
  part=params.z;
  if(part==5.)p.x+=.024*sin(1.9*time+p.y*8.+p.z);
  if(params.y==1.)p.y+=pop;
  if(params.y==selected&&selected>0.){
    float lift=smoothstep(.02,.53,progress), lid=smoothstep(.63,.98,progress);
    float release=smoothstep(.41,.73,progress);
    p-=pivot;
    if(part==1.){
      p.xz*=1.+release*.48;
      p.y=p.y*(1.-release)+.16*release;
      p*=1.-smoothstep(.68,.84,progress);
    }
    if(part==2.||part==3.){
      p.xy=turn(lid*.19)*p.xy;
      p.y+=lid*.63;p.x+=lid*.24;
    }
    p.xz=turn(3.9*lift)*p.xz;n.xz=turn(3.9*lift)*n.xz;
    p*=1.+lift*.78;
    p+=mix(pivot,vec3(-sin(angle)*3.3,1.65,cos(angle)*3.3),lift);
  }
  local=p;
  p.xz=turn(angle)*p.xz;n.xz=turn(angle)*n.xz;
  world=p;normal=n;albedo=pigment;finish=params.x;
  p.y-=2.05;p.yz=turn(-.29)*p.yz;
  gl_Position=vec4(p.xy*scale,-p.z*.11,1.);
}`
const fragment=`#version 300 es
precision highp float;
in vec3 normal,albedo,world,local;
in float finish,part;
uniform float time;
uniform vec3 gifts[32];
uniform int count;
uniform float selected,progress;
out vec4 pixel;
void main(){
  vec3 n=normalize(normal),sun=normalize(vec3(-.65,1.,.65)),eye=vec3(0.,.286,.959);
  float diffuse=max(dot(n,sun),0.), sky=.5+.5*n.y, rim=pow(max(0.,1.-abs(dot(n,eye))),3.);
  vec3 light=vec3(.50,.455,.42)+sky*vec3(.22,.24,.27)+diffuse*vec3(.48,.46,.43);
  vec3 reflected=reflect(-eye,n);
  float spec=pow(max(0.,dot(reflected,sun)),12.+finish*58.);
  float bounce=pow(max(0.,dot(reflected,normalize(vec3(.9,.44,-.3)))),24.);
  float coat=pow(max(0.,dot(n,normalize(vec3(-.52,.18,.9)))),34.);
  vec3 col=albedo*light+vec3(1.,.94,.82)*(spec*.78+bounce*.37+coat*.29)*finish;
  col+=rim*vec3(.18,.16,.12)*(.4+finish);
  if(part==7.){
    col=albedo*(.99-.18*exp(-.63*dot(world.xz,world.xz)));
    for(int i=0;i<32;i++){
      if(i>=count)break;
      if(float(i+1)==selected&&progress>.2)continue;
      vec2 d=local.xz-gifts[i].xz-vec2(.05,-.05);
      col*=1.-.32*exp(-6.8*dot(d,d));
    }
    col+=.019*fract(sin(dot(floor(local.xz*130.),vec2(54.1,23.4)))*321.1);
  }
  if(finish>1.5)col=albedo*(1.12+.11*sin(2.*time+world.x*6.+world.y*2.))+vec3(.09,.045,0.);
  pixel=vec4(col,1.);
}`
export function render(canvas:HTMLCanvasElement){
  const gl=canvas.getContext("webgl2",{antialias:true,alpha:true,powerPreference:"low-power"})
  if(!gl)throw Error("WebGL unavailable")
  const program=gl.createProgram()!
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const){
    const shader=gl.createShader(type)!
    gl.shaderSource(shader,src);gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader)||"Shader")
    gl.attachShader(program,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)||"Program")
  gl.useProgram(program);gl.enable(gl.DEPTH_TEST)
  const vbo=gl.createBuffer(),ebo=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ebo)
  for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,48,i*12)}
  const uniform=Object.fromEntries("time angle scale selected pivot progress pop count gifts".split(" ").map(k=>[k,gl.getUniformLocation(program,k)]))
  let vertices=0,targets:number[][]=[],angle=0,zoom=1,size=0
  return {
    load(theme:Theme,parcels:Parcel[],seed:string,low:boolean){
      const mesh=sculpt(theme,parcels,seed,low)
      targets=mesh.targets;vertices=mesh.indices.length
      gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW)
      gl.uniform1i(uniform.count,targets.length)
      if(targets.length)gl.uniform3fv(uniform.gifts,targets.flat())
    },
    frame(a:number,z:number,time:number,low:boolean,which:number,progress:number,pop:number,exportSize?:number){
      const w=exportSize||canvas.clientWidth,h=exportSize||canvas.clientHeight
      if(!h||!w)return
      const ratio=exportSize||low?1:Math.min(1.5,devicePixelRatio)
      if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
        canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
        gl.viewport(0,0,canvas.width,canvas.height)
      }
      size=Math.min(w/6.35,h/6.87);angle=a;zoom=z
      gl.uniform2f(uniform.scale,2*size*z/w,2*size*z/h)
      gl.uniform1f(uniform.time,time);gl.uniform1f(uniform.angle,a)
      gl.uniform1f(uniform.selected,which+1);gl.uniform3fv(uniform.pivot,targets[which]||[0,0,0])
      gl.uniform1f(uniform.progress,progress);gl.uniform1f(uniform.pop,pop)
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      gl.drawElements(gl.TRIANGLES,vertices,gl.UNSIGNED_INT,0)
    },
    pick(x:number,y:number){
      let best=Infinity,picked=-1
      targets.forEach(([u,_,v],i)=>{
        const z=-Math.sin(angle)*u+Math.cos(angle)*v
        const dx=x-canvas.clientWidth/2-size*zoom*(Math.cos(angle)*u+Math.sin(angle)*v)
        const dy=y-canvas.clientHeight/2+size*zoom*(-1.67*.958-.286*z)
        const gap=Math.hypot(dx,dy)
        if(gap<Math.max(22,.47*size*zoom)&&gap<best){best=gap;picked=i}
      })
      return picked
    },
    dispose(){gl.deleteBuffer(vbo);gl.deleteBuffer(ebo);gl.deleteProgram(program)}
  }
}
