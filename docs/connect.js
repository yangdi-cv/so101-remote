import {cameras,closeFeeds} from './cameras.js?v=6'
// Only this named companion is contacted. Never enumerate the LAN.
export function discover(onPair) {
  const local='http://so101-white.local:8083'
  const entry=location.origin==='https://yangdi-cv.github.io'
  const apple=/iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1)
  let autoPair=location.origin===local && location.hash==='#pair'
  let fallback=entry && apple
  const btn=document.querySelector('#discover')
  const dialog=document.querySelector('#pair')
  const input=dialog.querySelector('input')
  const err=dialog.querySelector('p')
  const submit=dialog.querySelector('[type=submit]')
  let code,ws, found=false, paired=false, driver, last, timer, nonce, delay, pending=false
  const set=(label,disabled=false)=>{btn.textContent=label;btn.disabled=disabled}
  const send=(action,v)=> {
    if(ws?.readyState===1)ws.send(JSON.stringify({action,v,nonce,stamp:Date.now()}))
  }
  function fail(){
    closeFeeds();code=null
    clearInterval(timer)
    const foundBeforeFailure=found
    found=false
    if(ws){ws.onclose=ws.onmessage=null;ws.close()}
    dialog.close()
    if(paired)driver.paint('offline',null,'连接中断，请检查白臂，重新配对',0)
    paired=false
    fallback=entry && !foundBeforeFailure
    set(fallback?'本地配对':'重新搜索')
  }
  function scan(){
    set('搜索中…',true)
    last=performance.now()
    try{ws=new WebSocket('ws://so101-white.local:8083/control')}catch{fail();return}
    ws.onopen=()=>ws.send('{}')
    ws.onclose=fail
    ws.onmessage=e=>{
      const m=JSON.parse(e.data)
      if(m.echo){delay=Math.max(1,Date.now()-m.echo);return}
      if(m.pairError){code=null;err.textContent=m.pairError;submit.disabled=false;input.select();return}
      if(m.pairedOK)return
      if(m.device!=='SO101-white-v1')return fail()
      if(!found){found=true;set('白臂 · 配对')}
      if(autoPair){
        autoPair=false
        history.replaceState(null,'',location.pathname)
        btn.click()
      }
      last=performance.now()
      if(!m.paired)return
      if(!paired){
        paired=true;dialog.close();set('已配对',true)
        if(code){cameras(code);code=null}
        driver=onPair({
          command(action){if(action==='hold')pending=true;send(action)},
          neutral(){send('neutral',[0,0,0,0,0,0])}
        })
      }
      nonce=m.nonce
      if(m.state!=='running')pending=false
      const messages={offline:'已配对 · 白臂未响应，请检查供电和 USB',holding:'已停止 · 扭矩保持',busy:'另一台设备正在控制'}
      driver.paint(m.state,m.joints,m.error||messages[m.state]||'',delay)
      if(m.state==='running'){
        if(document.hidden||pending)send('hold')
        else send('input',driver.read())
      }else send('ping')
    }
    timer=setInterval(()=>{
      if(performance.now()-last>(paired?850:found?4000:20000)){
        if(paired)send('hold')
        fail()
      }
    },150)
  }
  dialog.querySelector('form').onsubmit=e=>{
    e.preventDefault()
    if(!found||paired||!input.value)return
    submit.disabled=true;err.textContent='正在配对…'
    code=input.value
    ws.send(JSON.stringify({action:'pair',pin:input.value}))
    input.value=''
  }
  dialog.querySelector('[type=button]').onclick=()=>dialog.close()
  btn.onclick=()=>{
    if(fallback){
      location.assign(local+'/remote/index.html?v=6#pair')
      return
    }
    if(!found){scan();return}
    input.value='';submit.disabled=false;err.textContent='配对后先显示实时姿态，不会自动启用扭矩。'
    dialog.showModal();input.focus()
  }
  if(fallback)set('本地配对')
  else scan()
}
