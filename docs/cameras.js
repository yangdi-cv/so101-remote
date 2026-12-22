const panel=document.querySelector('#feeds'),toggle=document.querySelector('#cams')
const tiles=[...panel.children]
let socket,watch
function show(active){
  panel.hidden=!active
  document.querySelector('#reset').hidden=active
  toggle.textContent=active?'3D':'CAM'
}
toggle.onclick=()=>show(panel.hidden)
for(const tile of tiles)tile.onclick=()=>{
  const previous=panel.querySelector('.primary')
  previous.classList.remove('primary')
  tile.classList.add('primary')
}
export function closeFeeds(){
  clearInterval(watch)
  if(socket){socket.onmessage=socket.onclose=null;socket.close();socket=null}
  for(const t of tiles){
    const img=t.querySelector('img')
    if(img.src)URL.revokeObjectURL(img.src)
    img.removeAttribute('src')
    t.dataset.state='等待画面'
  }
  show(false)
  toggle.hidden=true
}
export function cameras(code){
  closeFeeds()
  toggle.hidden=false
  show(true)
  let ws
  function offline(){
    clearInterval(watch)
    for(const t of tiles)t.dataset.state='离线 · 请刷新配对'
  }
  try{ws=new WebSocket('ws://so101-white.local:8091/cam')}catch{offline();return}
  socket=ws
  ws.binaryType='arraybuffer'
  ws.onopen=()=>{ws.send(code);code='';ws.send('next')}
  ws.onclose=offline
  ws.onmessage=({data})=>{
    if(data==='next'){
      if(ws.readyState===1)ws.send('next')
      return
    }
    const tile=tiles[new Uint8Array(data)[0]]
    if(!tile)return
    const img=tile.querySelector('img')
    const old=img.src
    img.onload=()=>{tile.last=performance.now();tile.dataset.state=''}
    img.src=URL.createObjectURL(new Blob([data.slice(1)],{type:'image/jpeg'}))
    if(old)URL.revokeObjectURL(old)
  }
  const start=performance.now()
  watch=setInterval(()=>{
    for(const t of tiles)if(performance.now()-(t.last||start)>1500)t.dataset.state='等待新帧'
  },300)
}
