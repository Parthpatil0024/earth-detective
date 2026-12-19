let terrainPixels
async function loadTerrain(){
  const image=new Image()
  image.src='data:image/png;base64,'+terrainPNG
  await image.decode()
  const raster=document.createElement('canvas')
  raster.width=2500
  raster.height=2000
  const context=raster.getContext('2d')
  context.drawImage(image,0,0)
  terrainPixels=context.getImageData(0,0,2500,2000).data
}

function terrainPanel(a,b,layer){
  for(const id of ['#weather','#cover','#bar','#slider']) $(id).hidden=true
  $('#map').style.cursor='default'
  const highlight=$('#showGrowth').checked
  const threshold=Number($('#steep').value)
  const buffer=parseInt($('#distance').value)
  const [west,north,width]=zone
  const w=width*25, h=width*20
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  const g=canvas.getContext('2d')
  const image=g.createImageData(w,h)
  const pixels=image.data, t=terrainPixels
  const colors=layer===-2?['#295a50','#679267','#afbf7f','#d7c085','#b88a60','#f5ead4']:
    layer===-3?['#dae7c3','#a9ca96','#639c81','#cca260','#995b3e','#552e41']:
    ['#e5e2cb','#85bdcf']
  const labels=layer===-2?['< 450 m','450–600','600–750','750–900','900–1050','≥ 1050 m']:
    layer===-3?['< 5°','5–10°','10–15°','15–20°','20–30°','≥ 30°']:
    ['Outside buffer','Within '+buffer+' m']
  const river=colors.length
  colors.push('#1262ab','#ff4132')
  labels.push('Modelled flow','New built-up')
  const palette=colors.map(c=>c.slice(1).match(/../g).map(x=>parseInt(x,16)))
  const counts=[0,0,0,0]
  let available=0,nearAvailable=0
  const A=grids[a],B=grids[b]
  for(let y=0;y<h;y++){
    let j=((2088-north)*25+y)*2500+(west-305)*25
    for(let x=0;x<w;x++,j++){
      const k=j*4, out=(y*w+x)*4
      const height=t[k]*6, slope=t[k+1], path=t[k+2]
      const steep=slope>=threshold, near=path>=(buffer===200?2:1)
      const growth=B[j]===5&&A[j]!==5
      if(A[j]!==5){
        available++
        if(near)nearAvailable++
      }
      if(growth){
        counts[0]++
        if(steep) counts[1]++
        if(near) counts[2]++
        if(near&&steep) counts[3]++
      }
      let bin=layer===-2?Math.max(0,Math.min(5,Math.floor((height-300)/150))):
        layer===-3?(slope>=30?5:Math.min(4,Math.floor(slope/5))):Number(near)
      if(path===3)bin=river
      if(highlight&&growth)bin=river+1
      const shade=bin>=river?1:1+Math.max(-.38,Math.min(.28,
        ((t[k+4]??t[k])-(t[k-4]??t[k])+(t[k+10000]??t[k])-(t[k-10000]??t[k]))*.055))
      for(let channel=0;channel<3;channel++)pixels[out+channel]=palette[bin][channel]*shade
      pixels[out+3]=255
    }
  }
  g.putImageData(image,0,0)
  frames=[canvas,canvas]
  ctx.imageSmoothingEnabled=true
  $('#left').textContent=['Elevation','Slope','Drainage'][-layer-2]
  $('#right').textContent=a+' → '+b
  $('#right').hidden=!highlight
  $('canvas').ariaLabel=$('#left').textContent+' and modelled drainage, north up'
  $('#legend').innerHTML=labels.slice(0,highlight?labels.length:river+1).map((label,i)=>
    '<span><i style="background:'+colors[i]+'"></i>'+label+'</span>').join('')
  $('#hint').textContent='Shading shows relief. Blue traces modelled flow paths.'+(highlight?' Red takes priority where the layers overlap.':'')
  const groups=['All new built-up','Slope ≥ '+threshold+'°','Within '+buffer+' m','Both']
  $('#terrainScope').textContent=a+' → '+b+'  /  '+area.value
  const percent=n=>counts[0]?100*n/counts[0]:0
  $('#terrainStats').innerHTML='<tr><th>New built-up</th><th>km²</th><th>Share</th></tr>'+groups.map((name,i)=>
    '<tr><td>'+name+'</td><td>'+(counts[i]*.0016).toFixed(2)+'</td><td>'+percent(counts[i]).toFixed(1)+'%</td></tr>').join('')
  $('#terrainNote').textContent='Within '+buffer+' m of modelled flow paths, we find '+percent(counts[2]).toFixed(1)+'% of new built-up area and '+(100*nearAvailable/available).toFixed(1)+'% of all area classified as non-built in '+a+' (including water).'
  const csv=['area,start,end,min_slope_deg,buffer_m,group,km2,share_percent',...counts.map((n,i)=>
    [area.value,a,b,threshold,buffer,groups[i],(n*.0016).toFixed(4),percent(n).toFixed(3)].join(','))]
  $('#terrainCsv').href='data:text/csv;charset=utf-8,'+encodeURIComponent(csv.join('\n'))
  draw()
}
