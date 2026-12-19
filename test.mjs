import fs from 'node:fs'
const target=await (await fetch('http://127.0.0.1:9336/json/new?about:blank',{method:'PUT'})).json()
const socket=new WebSocket(target.webSocketDebuggerUrl)
await new Promise(resolve=>socket.onopen=resolve)
let id=0
function send(method,params={}){
 return new Promise(resolve=>{
 socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id===id) resolve(m.result)}
 socket.send(JSON.stringify({id:++id,method,params}))
 })
}
const run=async expression=>(await send('Runtime.evaluate',{expression,returnByValue:true})).result.value
await send('Emulation.setDeviceMetricsOverride',{width:1280,height:1270,deviceScaleFactor:1,mobile:false})
await send('Page.navigate',{url:new URL('index.html',import.meta.url).href})
for(let i=0;i<50;i++){
  if(await run('Boolean(document.querySelector("#localTable tr"))'))break
  await new Promise(r=>setTimeout(r,200))
}
async function waitDetail(state){
  for(let i=0;i<100;i++){
    if(await run(`$('#detailStatus').dataset.state==='${state}'&&!detailPending.size`))return
    await new Promise(r=>setTimeout(r,100))
  }
  throw Error('Expected '+state+' '+JSON.stringify(await run('[detailWanted.length,detailImages.size,[...detailFailed.keys()]]')))
}
await waitDetail('ready')
console.log('Visible detail tiles',await run('detailImages.size'))
fs.writeFileSync(new URL('hinjawadi.png',import.meta.url),Buffer.from(await run('cardCanvas().toDataURL().split(",")[1]'),'base64'))
fs.writeFileSync(new URL('explore.png',import.meta.url),Buffer.from((await send('Page.captureScreenshot')).data,'base64'))
await run(`$('#in').click();$('#in').click()`)
if(await run('view.z')!==16)throw Error('Satellite zoom cap')
await run(`$('#reset').click();detailImages.clear();window.originalRead=readDetail;readDetail=()=>Promise.reject(Error('offline'));visit(gazetteer[0])`)
await waitDetail('ready')
console.log('IndexedDB restored both years with tile loading disabled')
await run(`visit(gazetteer[1])`)
// Force a cache miss for the fallback test even after prior runs.
await run(`window.realStore=storedDetail;storedDetail=async()=>null;detailImages.clear();$('#reset').click();visit(gazetteer[1])`)
await waitDetail('fallback')
await run(`readDetail=originalRead;storedDetail=realStore;detailFailed.clear();visit(gazetteer[0])`)
await waitDetail('ready')
console.log('Fallback and recovery passed')
const checks=await run(`(()=>{
  if(report[0][5].toFixed(2)!=='15.25'||report[1][5].toFixed(2)!=='21.58')return false
  for(const l of [1,2,0]){
    $('#language').value=l
    $('#language').onchange({target:$('#language')})
    for(const button of $('#stories').children)button.click()
    if(cardCanvas().toDataURL().length<20000)return false
  }
  $('#place').value='Kothrud'
  $('#searchForm').requestSubmit()
  if(selection.place[0]!=='Kothrud')return false
  pickPoint({x:500,y:400})
  if(selection.place||Math.abs(report[0].reduce((x,y)=>x+y)-25)>.001)return false
  $('#advanced').click()
  return !exploring
})()`)
if(!checks)throw Error('Explore test failed')
const zoomTest=await run(`(()=>{
  $('#in').click()
  if(view.z!==2||view.x!==-500||view.y!==-400||$('#zoomNote').hidden)return false
  $('#map').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft'}))
  if(view.x!==-400)return false
  $('#period').selectedIndex=1
  $('#period').onchange()
  if(view.z!==2)return false
  $('#out').click()
  if(view.z!==1||view.x!==0||view.y!==0)return false
  for(let n=0;n<4;n++)$('#in').click()
  if(view.z!==8)return false
  $('#reset').click()
  return view.z===1&&slider.value==='50'
})()`)
if(!zoomTest)throw Error('Zoom controls failed')
const result=await run(`(()=>{
  let checked=0
  for(const layer of [0,1,2,-1,-2,-3,-4,-5,-6])for(let region=0;region<7;region++)for(let p=0;p<3;p++){
    $('#layer').value=layer
    area.selectedIndex=region
    $('#period').selectedIndex=p
    $('#layer').onchange()
    if(document.body.innerText.includes('NaN') || $('#weather').hidden!==(layer<0) ||
       $('#series').rows.length!==10 || !$('#weatherCsv').href.startsWith('data:text/csv') ||
       $('#terrain').hidden!==(layer>-2||layer<=-5) || $('#ecoPanel').hidden!==(layer>-5) ||
       (layer<=-5&&($('#ecoTable').rows.length!==8||!$('#ecoCsv').href.startsWith('data:text/csv'))) ||
       (layer<=-2&&layer>=-4&&($('#terrainStats').rows.length!==5||!$('#terrainCsv').href.startsWith('data:text/csv'))))return false
    checked++
  }
  area.selectedIndex=0
  $('#period').selectedIndex=0
  $('#layer').value=-5
  $('#layer').onchange()
  return checked
})()`)
if(result!==189)throw Error('Map combination failed')
console.log(result,'map combinations checked')
fs.writeFileSync(new URL('preview.png',import.meta.url),Buffer.from((await send('Page.captureScreenshot')).data,'base64'))
await send('Emulation.setDeviceMetricsOverride',{width:390,height:850,deviceScaleFactor:1,mobile:true})
await send('Emulation.setTouchEmulationEnabled',{enabled:true})
const center=await run(`(()=>{const r=$('#map').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`)
async function touch(type,points){
  await send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x:center[0]+x,y:center[1]+y,id}))})
}
await touch('touchStart',[[-40,0],[40,0]])
await touch('touchMove',[[-80,0],[80,0]])
await touch('touchEnd',[])
await touch('touchStart',[[-90,0]])
await touch('touchMove',[[-50,0]])
await touch('touchEnd',[])
await new Promise(r=>setTimeout(r,200))
const mobile=await run('[view.z,view.x,document.documentElement.scrollWidth]')
console.log('Mobile pinch, pan and page width',mobile)
if(mobile[0]<1.9||mobile[1]<=-500||mobile[2]>390)throw Error('Touch test failed')
console.log(await run(`$('#reset').click();$('#layer').value=-2;$('#distance').selectedIndex=1;$('#steep').value=15;$('#showGrowth').click();$('#terrainStats').innerText`))
console.log(await run(`area.selectedIndex=1;area.onchange();$('#layer').value=-1;$('#layer').onchange();$('#growth').click();$('#finding').textContent`))
console.log(await run(`$('#period').selectedIndex=2;$('#compare').click();slider.value=30;draw();$('#bar').style.left+' '+$('#finding').textContent`))
const phone=await run(`(()=>{
  $('#simple').click()
  for(const l of [1,2,0]){
    $('#language').value=l
    $('#language').onchange({target:$('#language')})
    if(document.documentElement.scrollWidth>390)return false
  }
  return $('#zoomNote').hidden&&exploring
})()`)
if(!phone)throw Error('Mobile Explore layout failed')
const pos=await run(`(()=>{const r=$('#map').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`)
center[0]=pos[0];center[1]=pos[1]
const oldX=await run('selection.x')
await touch('touchStart',[[50,0]])
await touch('touchEnd',[])
await new Promise(r=>setTimeout(r,200))
if(!await run('selection.place===null&&selection.x>'+oldX))throw Error('Tap selection failed')
console.log('Explore search, cards, languages and mobile tap passed')
socket.send(JSON.stringify({id:++id,method:'Page.close'}))
socket.close()
