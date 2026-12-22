import * as T from 'three'
import {OrbitControls} from './vendor/OrbitControls.js'
import {build} from './geometry.js'
import {discover} from './connect.js?v=5'
const $=s=>document.querySelector(s)
let live=false,resetView=()=>{}
const keys=['shoulder_pan','shoulder_lift','elbow_flex','wrist_flex','wrist_roll','gripper']
const labels=['底座','大臂','小臂','腕俯仰','腕旋转','夹爪']
const initial=[0,-38,48,18,0,55], limits=[83,105,127,95,180,100]
let pose=initial.slice(),stopped=false,state='offline',driver,ready=false
const inputs=new Map(),clamp=(n,l,h)=>Math.min(h,Math.max(l,n))
const fields=labels.map(name=>{
 const el=document.createElement('div');el.innerHTML=name+'<strong>—</strong>';$('#readings').append(el);return el.lastChild
})
function clear(){
 inputs.clear()
 document.querySelectorAll('.pressed,.active').forEach(e=>e.classList.remove('pressed','active'))
 document.querySelectorAll('.cap').forEach(e=>e.style.transform='')
}
function notice(msg){$('#notice').hidden=!msg;$('#notice').textContent=msg}
function lock(){
 clear()
 if(live){driver?.command('hold');return}
 stopped=true;notice('模拟已停止');$('#stop').className='resume';$('#stop').textContent='恢复'
}
function allowed(){return ready&&!stopped&&(!live||state==='running')}
$('#stop').onclick=()=>{
 if(!stopped||live)return lock()
 clear();stopped=false;notice('');$('#stop').className='';$('#stop').innerHTML='<i></i>停止'
}
$('#help').onclick=()=>{if(allowed()&&live)lock();clear();$('dialog').showModal()}
$('#ok').onclick=()=>$('dialog').close()
$('#speed').oninput=()=>{$('output').value=$('#speed').value+'%'}
$('#home').onclick=()=>{
 clear()
 if(!live){if(!stopped)pose=initial.slice();return}
 const current=state
 if(!ready||!['idle','holding'].includes(current))return
 const modal=document.createElement('dialog')
 const unlocking=current==='idle'
 modal.innerHTML='<h2>'+(unlocking?'解锁白臂':'关闭扭矩')+'</h2><p>'+(unlocking?'确认白臂已固定、工作区无人、可立即断电。解锁将启用扭矩并保持当前位置。':'必须先托稳白臂，关闭扭矩后可能下落。')+'</p><button>取消</button><br><button>'+(unlocking?'已确认，解锁':'已托稳，松劲')+'</button>'
 document.body.append(modal)
 modal.onclose=()=>modal.remove()
 modal.querySelector('button').onclick=()=>modal.close()
 modal.querySelector('button:last-child').onclick=()=>{
  modal.close()
  if(current===state&&!document.hidden)driver.command(unlocking?'start':'release')
 }
 modal.showModal()
}
function pause(){clear();if(live&&state==='running')lock()}
window.addEventListener('blur',pause);window.addEventListener('pagehide',pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
window.addEventListener('contextmenu',e=>e.preventDefault())
function vector(){
 let out=keys.map(()=>0)
 for(const {v} of inputs.values())for(const [k,n] of Object.entries(v))out[k]+=n
 return out.map(x=>clamp(x,-1,1)*Number($('#speed').value)/100)
}
for(const el of document.querySelectorAll('.pad,[data-key]')){
 const cap=el.querySelector('.cap')
 function move(e){
  if(inputs.get(e.pointerId)?.el!==el)return
  let v={}
  if(cap){
   const r=el.getBoundingClientRect(), [a,b]=el.dataset.axes.split(',')
   const x=(e.clientX-r.left-r.width/2)/(r.width*.245),y=(e.clientY-r.top-r.height/2)/(r.height*.245)
   const mag=Math.hypot(x,y),scale=1/Math.max(1,mag)
   cap.style.transform='translate('+x*scale*r.width*.215+'px,'+y*scale*r.height*.215+'px)'
   const dead=n=>Math.abs(n)<.12?0:n
   v[a]=dead(x*scale);v[b]=dead(-y*scale)
  }else{const [k,n]=el.dataset.key.split(',');v[k]=Number(n)}
  inputs.set(e.pointerId,{el,v})
 }
 el.onpointerdown=e=>{
  e.preventDefault()
  if(!allowed()||e.button!==0||[...inputs.values()].some(v=>v.el===el))return
  el.setPointerCapture(e.pointerId);inputs.set(e.pointerId,{el,v:{}});el.classList.add(cap?'active':'pressed');move(e)
 }
 el.onpointermove=move
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{
  if(inputs.get(e.pointerId)?.el!==el)return
  inputs.delete(e.pointerId);el.classList.remove('active','pressed');if(cap)cap.style.transform=''
  if(live)driver?.neutral()
 }
}
async function start(){
 const view=$('#view'),scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.01,10)
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
 renderer.setPixelRatio(Math.min(2,devicePixelRatio));view.append(renderer.domElement)
 camera.up.set(0,0,1)
 const ctrl=new OrbitControls(camera,renderer.domElement)
 ctrl.enablePan=false;ctrl.minDistance=.31;ctrl.maxDistance=1.6;ctrl.maxPolarAngle=Math.PI*.53
 function reset(){
  if(live){camera.position.set(.57,-1.02,.59);ctrl.target.set(.03,0,.276)}
  else{camera.position.set(.45,-.80,.49);ctrl.target.set(.075,0,.205)}
  ctrl.update()
 }
 resetView=reset
 reset();$('#reset').onclick=reset
 scene.add(new T.HemisphereLight(0xeaf4ff,0x758195,1.9))
 for(const [x,y,z,c,i] of [[1,-2,3,0xfff3e5,2.4],[-2,1,1,0xabbfff,1.8],[1,2,1,0xffab65,1]]){
  const light=new T.DirectionalLight(c,i);light.position.set(x,y,z);scene.add(light)
 }
 const grid=new T.GridHelper(1.8,36,0x798897,0x657180)
 grid.rotation.x=Math.PI/2;grid.position.z=-.005;grid.material.transparent=true;grid.material.opacity=.24;scene.add(grid)
 for(const r of [.107,.114,.20]){
  const ring=new T.Mesh(new T.RingGeometry(r,r+.0014,120),new T.MeshBasicMaterial({color:r===.107?0xff9954:0x59616b,side:T.DoubleSide}))
  ring.position.z=-.003;scene.add(ring)
 }
 const shadow=new T.Mesh(new T.CircleGeometry(.092,64),new T.MeshBasicMaterial({color:0x070809,transparent:true,opacity:.65}));shadow.position.z=-.002;scene.add(shadow)
 const resize=()=>{const {clientWidth:w,clientHeight:h}=view;if(w*h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}}
 new ResizeObserver(resize).observe(view);resize()
 const arm=await build(scene)
 $('#loading').hidden=true;ready=true
 let last=performance.now()
 const gains=[1,.758,.93,.96,1],offset=[0,-9.73,-28.7,-1.68,0]
 renderer.setAnimationLoop(now=>{
  const dt=clamp((now-last)/1000,0,.06);last=now
  const v=vector()
  keys.forEach((k,i)=>{
   if(!live&&allowed())pose[i]=clamp(pose[i]+v[i]*dt*(i===5?85:50),i===5?0:-limits[i],limits[i])
   const j=arm.joints.get(k),a=i===5?T.MathUtils.lerp(j.lower,j.upper,pose[i]/100):T.MathUtils.degToRad(pose[i]*gains[i]+offset[i])
   j.moving.quaternion.setFromAxisAngle(j.axis,a)
   const txt=live&&state==='offline'?'—':Math.round(pose[i])+(i===5?'%':'°')
   if(fields[i].textContent!==txt)fields[i].textContent=txt
   fields[i].style.color=v[i]?'#ff9954':''
  })
  arm.updateCable();renderer.render(scene,camera)
 })
}
function connect(transport){
 live=true;resetView();driver=transport;clear();stopped=false
 $('#stop').className='';$('#stop').innerHTML='<i></i>停止'
 $('#guide').textContent='真机一次只操作一个关节，斜推取较大分量。停止后保持扭矩，托稳后才能松劲。'
 $('#mode').textContent='真机 · 只读';$('#home').disabled=true
 return {read:vector,paint(s,j,msg,delay){
   if(state!==s){clear();document.querySelectorAll('dialog[open]').forEach(d=>d.close())}
   state=s;if(j)pose=keys.map(k=>j[k])
   $('#mode').textContent='真机 · '+({idle:'只读',running:'控制中',holding:'保持',offline:'离线',busy:'占用'}[s]||'等待')
   $('#home').textContent=s==='holding'?'托稳并松劲':s==='running'?'已解锁':'解锁控制'
   $('#home').disabled=!ready||!['idle','holding'].includes(s)
   $('#status').textContent=delay?delay+' ms':''
   notice(msg)
  }}
}
discover(connect)
start().catch(e=>{ready=false;$('#loading').hidden=false;$('#loading').textContent='无法加载三维模型，请检查 WebGL 并刷新。';console.error(e)})
