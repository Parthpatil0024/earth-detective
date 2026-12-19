// The overview is always drawn first. A tile spans 10 km (100 map units).
const detailImages=new Map(), detailPending=new Map(), detailFailed=new Map()
const detailReceivers=new Map()
let detailFrame=0,detailTimer,detailWanted=[],detailSignature=''
const detailVersion='pune-s2-mar-v1'
const detailDB=new Promise(resolve=>{
  try{
    const open=indexedDB.open(detailVersion,1)
    open.onupgradeneeded=()=>open.result.createObjectStore('tiles')
    open.onsuccess=()=>resolve(open.result)
    open.onerror=open.onblocked=()=>resolve(null)
  }catch{resolve(null)}
  setTimeout(()=>resolve(null),1500)
})
async function storedDetail(key,value){
  const db=await detailDB
  if(!db)return null
  return new Promise(resolve=>{
    try{
      const store=db.transaction('tiles',value?'readwrite':'readonly').objectStore('tiles')
      const request=value?store.put(value,key):store.get(key)
      request.onsuccess=()=>resolve(request.result)
      request.onerror=()=>resolve(null)
    }catch{resolve(null)}
  })
}
function receiveDetail(key,payload){
  detailReceivers.get(key)?.(payload)
}
function readDetail(key){
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    const timer=setTimeout(()=>finish(),18000)
    function finish(payload){
      clearTimeout(timer)
      script.remove()
      detailReceivers.delete(key)
      if(payload)resolve(payload)
      else reject(new Error('Missing satellite tile '+key))
    }
    detailReceivers.set(key,finish)
    script.onerror=()=>finish()
    script.src='detail/'+key+'.js?v='+detailVersion
    document.head.append(script)
  })
}
async function decodeDetail(payload){
  const img=new Image()
  img.src='data:image/webp;base64,'+payload
  await img.decode()
  if(img.width!==1000||img.height!==1000)throw Error('Invalid tile size')
  return img
}
async function getDetail(key){
  const cached=await storedDetail(key)
  if(cached){
    try{return await decodeDetail(cached)}catch{/* Refresh a damaged entry. */}
  }
  const payload=await readDetail(key)
  const image=await decodeDetail(payload)
  storedDetail(key,payload)
  return image
}
function tileKeys(x,y,w,h){
  const keys=[]
  for(let row=Math.max(0,Math.floor(y/100));row<Math.min(8,Math.ceil((y+h)/100));row++)
    for(let col=Math.max(0,Math.floor(x/100));col<Math.min(10,Math.ceil((x+w)/100));col++)
      for(const yr of [2017,2025])keys.push(yr+'-'+col+'-'+row)
  return keys
}
function reportKeys(){
  return tileKeys(selection.x*.4,selection.y*.4,50,50)
}
function scheduleDetail(){
  const status=$('#detailStatus')
  const active=exploring&&photoMode
  status.hidden=!active
  const keys=active&&view.z>=5?tileKeys(-view.x/view.z,-view.y/view.z,1000/view.z,800/view.z):[]
  const signature=keys.join(',')
  if(signature!==detailSignature){
    detailSignature=signature
    detailWanted=keys
    clearTimeout(detailTimer)
    if(keys.length)detailTimer=setTimeout(pumpDetail,120)
  }
  if(!active)return
  const ready=keys.filter(key=>detailImages.has(key)).length
  const failed=keys.some(key=>detailFailed.has(key))
  status.dataset.state=!keys.length?'overview':failed?'fallback':ready===keys.length?'ready':'loading'
  const message=!keys.length?words('Overview · Zoom to 5× for 10 m imagery','५× झूमवर १० मीटर तपशील पाहा','5× ज़ूम पर 10 मीटर का विवरण देखें'):
    failed?words('Some tiles are unavailable. Showing the overview in those areas.','काही भागांत मूळ चित्र दिसत आहे.','कुछ हिस्सों में मूल चित्र दिख रहा है।'):
    ready===keys.length?words('10 m satellite imagery','१० मीटर उपग्रह चित्रे','10 मीटर उपग्रह चित्र'):
    words('Loading 10 m imagery…','१० मीटर चित्रे येत आहेत…','10 मीटर चित्र लोड हो रहे हैं…')
  if(status.textContent!==message)status.textContent=message
}
function requestDetail(key){
  if(detailImages.has(key))return Promise.resolve()
  if(detailPending.has(key))return detailPending.get(key)
  const job=getDetail(key).then(img=>{
    detailFailed.delete(key)
    detailImages.set(key,img)
    // Retain the current viewport and a few recently visited tiles.
    for(const id of detailImages.keys()){
      if(detailImages.size<=28)break
      if(!detailWanted.includes(id)&&!reportKeys().includes(id))detailImages.delete(id)
    }
  }).catch(()=>detailFailed.set(key,Date.now())).finally(()=>{
    detailPending.delete(key)
    if(!detailFrame)detailFrame=requestAnimationFrame(()=>{
      detailFrame=0
      if(exploring&&photoMode)draw()
    })
    pumpDetail()
  })
  detailPending.set(key,job)
  return job
}
function pumpDetail(){
  for(const id of detailWanted){
    if(detailPending.size>=4)break
    if(!detailImages.has(id)&&!detailPending.has(id)&&Date.now()-(detailFailed.get(id)||0)>30000)requestDetail(id)
  }
}
window.addEventListener('online',()=>{detailFailed.clear();pumpDetail()})
function paintDetail(g,year,keys,x,y,scale){
  for(const id of keys){
    const img=detailImages.get(id)
    if(!img||!id.startsWith(year+'-'))continue
    const [,col,row]=id.split('-').map(Number)
    const size=scale*100
    const l=Math.round(x+col*size),t=Math.round(y+row*size)
    g.drawImage(img,l,t,Math.round(x+(col+1)*size)-l,Math.round(y+(row+1)*size)-t)
  }
}
function satelliteLimit(){
  return exploring&&photoMode?16:8
}
