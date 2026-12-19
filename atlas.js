const $ = s => document.querySelector(s)
const ctx = $('canvas').getContext('2d')
const area = $('#area'), slider = $('#slider')
const zones = {
  'Greater Pune & Ghats':[305,2088,100],
  'Mulshi & Tamhini':[313,2062,35],
  'Pawna Lake & Lonavala':[315,2085,35],
  'Hinjawadi & Baner':[352,2069,30],
  'Khadakwasla & Sinhagad':[350,2048,30],
  'Pune city & hills':[366,2060,25],
  'Kharadi & eastern fringe':[375,2064,30]
}
const places = [
  ['Pune',378.61,2048.1], ['Mulshi',337.44,2048.41], ['Lonavala',332.39,2073.91],
  ['Pawna',340.76,2066.09], ['Hinjawadi',366.84,2055.93], ['Kharadi',389.19,2051.36],
  ['Sinhagad',368.47,2031.57], ['Khadakwasla',369.04,2038.21], ['Tamhini',323,2048],
  ['Chakan',379.84,2074.66], ['Saswad',397,2027]
]
const names = ['Other','Trees','Water','Crops','Rangeland','Built-up']
const colors = ['#a49c8e','#146449','#3785bb','#dfc57a','#a8c884','#bd5138']
const rgb = colors.concat('#263e39').map(hex=>hex.slice(1).match(/../g).map(x=>parseInt(x,16)))
const group = {1:2,2:1,5:3,7:5,11:4}
const grids = {}
let mode = false, frames, zone
const dot = i => '<i style="background:'+colors[i]+'"></i>'+names[i]
const fmt = n => (n*0.0016).toFixed(1)
for(const title in zones) area.add(new Option(title,title))

async function load(year){
  const img = new Image()
  img.src = 'data:image/png;base64,'+layers[year]
  await img.decode()
  const c = document.createElement('canvas')
  c.width=2500
  c.height=2000
  const g=c.getContext('2d')
  g.drawImage(img,0,0)
  const data=g.getImageData(0,0,c.width,c.height).data
  const grid=grids[year]=new Uint8Array(data.length/4)
  for(let i=0;i<grid.length;i++) grid[i]=group[data[i*4]]||0
}

function update(){
  if(exploring)return exploreView()
  zone=zones[area.value]
  const [west,north,width]=zone
  const [a,b]=$('#period').value.split(' → ')
  const layer=Number($('#layer').value)
  const eco=layer<=-5
  const terrain=layer<=-2&&!eco
  $('#ecoPanel').hidden=$('#wildlife').hidden=!eco
  $('#terrain').hidden=!terrain
  for(const id of ['#compare','#growth','#study']) $(id).hidden=terrain||eco
  $('#compare').hidden=terrain||eco||layer===3
  $('#map').style.touchAction=terrain?'auto':'none'
  if(eco) return ecologyPanel(a,b,layer)
  if(terrain) return terrainPanel(a,b,layer)
  climatePanel(a,b,layer)
  $('#left').textContent=layer===3?'2017–2025':mode?a+' → '+b+'  •  Earlier cover':a
  $('#right').textContent=b
  for(const id of ['#right','#bar','#slider']) $(id).hidden=mode||layer===3
  $('#compare').setAttribute('aria-pressed',!mode)
  $('#growth').setAttribute('aria-pressed',mode)
  $('#map').style.cursor=mode?'default':'ew-resize'
  $('canvas').ariaLabel=$('#layer').selectedOptions[0].text+' map, north up'
  ctx.imageSmoothingEnabled=layer<0
  if(layer>=0) return draw()
  const A=grids[a], B=grids[b]
  const w=width*25,h=width*20
  const before=names.map(()=>0),after=before.slice(),converted=before.slice()
  frames=[A,B].map(()=>document.createElement('canvas'))
  const images=frames.map(c=>{
    c.width=w
    c.height=h
    return c.getContext('2d').createImageData(w,h)
  })
  for(let y=0;y<h;y++){
    let j=((2088-north)*25+y)*2500+(west-305)*25
    for(let x=0;x<w;x++,j++){
      const p=A[j],q=B[j],change=q===5 && p!==5
      before[p]++
      after[q]++
      if(change) converted[p]++
      const k=(y*w+x)*4
      for(let t=0;t<2;t++){
        const color=rgb[mode?(change?p:6):(t?q:p)]
        const d=images[t].data
        d[k]=color[0]
        d[k+1]=color[1]
        d[k+2]=color[2]
        d[k+3]=255
      }
    }
  }
  frames.forEach((c,i)=>c.getContext('2d').putImageData(images[i],0,0))
  $('#legend').innerHTML=(mode?[1,2,3,4,0]:[1,2,3,4,5,0]).map(i=>'<span>'+dot(i)+'</span>').join('')
  $('#hint').textContent=mode?'Colours show earlier cover where the later map shows built-up. Dark areas are unchanged or changed in other ways.':'Drag the divider to compare the two years.'
  $('#extent').textContent=width+' × '+width*.8+' km  /  ESTIMATED AREA IN km²'
  const order=[1,2,3,4,5,0]
  $('#cover table').innerHTML='<tr><th>Class</th><th>'+a+'</th><th>'+b+'</th><th>Net</th></tr>'+order.map(i=>{
    const diff=after[i]-before[i]
    return '<tr><td>'+dot(i)+'</td><td>'+fmt(before[i])+'</td><td>'+fmt(after[i])+'</td><td>'+(diff>0?'+':'')+fmt(diff)+'</td></tr>'
  }).join('')
  const total=converted.reduce((x,y)=>x+y)
  const top=order.reduce((i,j)=>converted[i]>converted[j]?i:j)
  $('#finding').innerHTML='<b>'+fmt(total)+' km²</b> switched to built-up between '+a+' and '+b+'. The largest share came from land mapped as '+names[top].toLowerCase()+' ('+fmt(converted[top])+' km²). Of the total, '+fmt(converted[1])+' km² was mapped as trees.'
  const csv=['area,class,km2_'+a+',km2_'+b+',net_km2,to_built_km2',...order.map(i=>[area.value,names[i],before[i]*.0016,after[i]*.0016,(after[i]-before[i])*.0016,converted[i]*.0016].join(','))]
  $('#csv').href='data:text/csv;charset=utf-8,'+encodeURIComponent(csv.join('\n'))
  draw()
}

const view={z:1,x:0,y:0}
function draw(){
  if(!frames)return
  if(view.z>satelliteLimit()){
    const ratio=satelliteLimit()/view.z
    view.x=500-(500-view.x)*ratio
    view.y=400-(400-view.y)*ratio
    view.z=satelliteLimit()
  }
  const {z}=view
  view.x=Math.min(0,Math.max(1000*(1-z),view.x))
  view.y=Math.min(0,Math.max(800*(1-z),view.y))
  $('#level').textContent=Number(z.toFixed(2))+'×'
  $('#out').disabled=z===1
  $('#in').disabled=z===satelliteLimit()
  $('#guide').textContent=z>1?'Drag the map to move.'+(slider.hidden?'':' Drag the white line to compare.'):'Use +, pinch or click the map and scroll.'
  $('#intro').textContent=slider.hidden?'Choose a place and a time period to see where new built-up areas appeared.':'Choose a place and drag the white line to see what changed between two years.'
  if($('#layer').value==='3') $('#intro').textContent='See where all nine years have data. The period selector changes the comparison below.'
  if(exploring)exploreInstructions()
  $('#zoomNote').hidden=exploring||z===1
  $('#zoomNote').textContent='Figures still cover all of '+area.value+'. Zooming enlarges the original data.'
  $('#map').style.cursor=z>1?'grab':slider.hidden?'default':'ew-resize'
  const [west,north,width]=zone
  const split=slider.value*10
  $('#bar').style.left=slider.value+'%'
  scheduleDetail()
  ctx.drawImage(frames[1],view.x,view.y,1000*z,800*z)
  paintDetail(ctx,2025,detailWanted,view.x,view.y,z)
  ctx.save()
  ctx.beginPath()
  ctx.rect(0,0,split,800)
  ctx.clip()
  ctx.drawImage(frames[0],view.x,view.y,1000*z,800*z)
  paintDetail(ctx,2017,detailWanted,view.x,view.y,z)
  ctx.restore()
  if(exploring)projectsOn?drawProjects():drawSquare()
  const mobile=$('canvas').clientWidth<500
  ctx.font='bold '+(mobile?30:21)+'px system-ui'
  ctx.lineWidth=5
  ctx.lineJoin='round'
  ctx.strokeStyle='#122f29'
  ctx.fillStyle='white'
  for(const [name,e,n] of exploring?[]:places){
    const x=(e-west)*1000*z/width+view.x,y=(north-n)*1000*z/width+view.y
    const label='• '+name
    if(x<6||x+ctx.measureText(label).width>995||y<(mobile?125:85)||y>735) continue
    ctx.strokeText(label,x,y)
    ctx.fillText(label,x,y)
  }
  ctx.fillStyle='#122f29'
  const span=width/(10*z)
  const distance=[.2,.5,1,2,5,10].find(d=>d>=span*.75)
  const length=1000*distance*z/width
  ctx.fillRect(18,738,Math.max(150,length+30),55)
  ctx.fillStyle='white'
  ctx.fillRect(33,781,length,4)
  ctx.fillText(distance<1?distance*1000+' m':distance+' km',33,773)
}
function mapControls(){
  const map=$('#map'), fingers=new Map()
  const point=e=>{
    const rect=map.getBoundingClientRect()
    return {x:(e.clientX-rect.left)*1000/rect.width,y:(e.clientY-rect.top)*800/rect.height}
  }
  function zoom(factor,from={x:500,y:400},to=from){
    const next=Math.min(satelliteLimit(),Math.max(1,view.z*factor))
    view.x=to.x-(from.x-view.x)*next/view.z
    view.y=to.y-(from.y-view.y)*next/view.z
    view.z=next
    draw()
  }
  function reset(){
    Object.assign(view,{z:1,x:0,y:0})
    slider.value=50
    draw()
  }
  $('#in').onclick=()=>zoom(2)
  $('#out').onclick=()=>zoom(.5)
  $('#reset').onclick=reset
  map.onkeydown=e=>{
    const actions={'+':()=>zoom(2),'=':()=>zoom(2),'-':()=>zoom(.5),Home:reset,
      ArrowLeft:()=>view.x+=100,ArrowRight:()=>view.x-=100,
      ArrowUp:()=>view.y+=80,ArrowDown:()=>view.y-=80}
    if(e.ctrlKey||e.metaKey||!Object.hasOwn(actions,e.key))return
    e.preventDefault()
    actions[e.key]()
    draw()
  }
  map.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey||(!e.shiftKey&&document.activeElement!==map))return
    e.preventDefault()
    zoom(Math.exp(-.002*(e.deltaY||e.deltaX)),point(e))
  },{passive:false})
  let divider=false,tap
  function pinch(){
    const [a,b]=fingers.values()
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
  }
  map.onpointerdown=e=>{
    if(e.button!==0)return
    map.focus({preventScroll:true})
    map.setPointerCapture(e.pointerId)
    const p=point(e)
    fingers.set(e.pointerId,p)
    tap=fingers.size===1?[e.clientX,e.clientY]:null
    divider=fingers.size===1&&!slider.hidden&&(view.z===1||Math.abs(p.x-slider.value*10)*map.clientWidth/1000<23)
  }
  map.onpointermove=e=>{
    const old=fingers.get(e.pointerId)
    if(!old)return
    const previous=fingers.size===2?pinch():null
    const p=point(e)
    if(tap&&Math.hypot(e.clientX-tap[0],e.clientY-tap[1])>5)tap=null
    if(exploring&&tap)return
    fingers.set(e.pointerId,p)
    if(previous){
      const current=pinch()
      zoom(current.d/previous.d,previous,current)
    }else if(fingers.size===1){
      if(divider){slider.value=p.x/10;draw()}
      else zoom(1,old,p)
    }
  }
  map.onpointerup=e=>{
    if(exploring&&tap&&fingers.size===1)projectsOn?pickProject(point(e)):pickPoint(point(e))
    tap=null
    fingers.delete(e.pointerId)
  }
  map.onpointercancel=map.onlostpointercapture=e=>{fingers.delete(e.pointerId);tap=null}
  area.onchange=()=>{reset();update()}
  window.addEventListener('resize',draw)
}
Promise.all([...Object.keys(layers).map(load),loadTerrain(),loadPhotos()]).then(()=>{
  $('aside').append($('#terrain'))
  for(const id of ['#showGrowth','#steep','#distance','#ecoRoads','#ecoFire','#ecoLinks']) $(id).onchange=update
  $('#period').onchange=update
  slider.oninput=draw
  $('#quality').onchange=update
  $('#coverageLink').onclick=()=>{
    $('#layer').value=$('#layer').value==='3'?'0':'3'
    $('#layer').onchange()
    $('#map').scrollIntoView({block:'nearest'})
  }
  $('#layer').onchange=()=>{mode=false;update()}
  $('#growth').onclick=()=>{$('#layer').value=-1;mode=true;update()}
  $('#compare').onclick=()=>{mode=false;update()}
  mapControls()
  setupProjects()
  setupExplore()
}).catch(e=>{$('#hint').textContent='Could not load the maps. '+e})
