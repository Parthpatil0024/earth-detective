const ecoGrids={}
function ecologyPanel(a,b,layer){
  $('#weather').hidden=$('#cover').hidden=true
  $('#left').textContent=a
  $('#right').textContent=b
  for(const id of ['#right','#bar','#slider']) $(id).hidden=false
  $('#map').style.cursor='ew-resize'
  $('canvas').ariaLabel=$('#layer').selectedOptions[0].text+' comparison, north up'
  const [west,north,width]=zone, x0=(west-305)*5,y0=(2088-north)*5
  const factor=200/width, night=layer===-6
  const roads=$('#ecoRoads').checked,fire=$('#ecoFire').checked,links=$('#ecoLinks').checked
  const shades=night?['#101931','#29365c','#674882','#ce7865','#ffe394']:
    ['#eee9d8','#86b674','#165c48','#b6a99c','#669dbf']
  const labels=night?['0–39','40–79','80–119','120–159','160–255']:
    ['Other','Small tree patch','Tree patch ≥ 1 km²','Built-up','Water']
  const roadColor=night?'#8ecde2':'#504554'
  frames=[a,b].map(year=>{
    const record=ecology[year]
    const data=ecoGrids[year]??=Uint8Array.from(atob(record.grid),c=>c.charCodeAt(0))
    const c=document.createElement('canvas')
    c.width=1000
    c.height=800
    const g=c.getContext('2d')
    const spots=[]
    for(let y=0;y<width*4;y++)for(let x=0;x<width*5;x++){
      const k=3*((y0+y)*500+x0+x), flags=data[k]
      const bin=night?Math.min(4,Math.floor(data[k+1]/40)):
        flags&2?2:flags&1?1:flags&16?4:flags&8?3:0
      g.fillStyle=roads&&(flags&4)?roadColor:shades[bin]
      g.fillRect(Math.floor(x*factor),Math.floor(y*factor),Math.ceil(factor)+1,Math.ceil(factor)+1)
      if(fire&&data[k+2])spots.push([(x+.5)*factor,(y+.5)*factor,data[k+2]])
    }
    for(const [x,y,n] of spots){
      g.beginPath()
      g.arc(x,y,2.3+Math.min(4,n),0,Math.PI*2)
      g.fillStyle='#ef5035'
      g.strokeStyle='#fff4d9'
      g.fill()
      g.stroke()
    }
    if(links)for(const route of record.links){
      g.beginPath()
      for(const cell of route.path)g.lineTo((cell%500-x0+.5)*factor,(Math.floor(cell/500)-y0+.5)*factor)
      g.lineJoin='round'
      g.strokeStyle='#123c38'
      g.lineWidth=7
      g.stroke()
      g.strokeStyle='#ffce39'
      g.lineWidth=4
      g.stroke()
    }
    return c
  })
  if(roads){labels.push('Major road');shades.push(roadColor)}
  if(fire){labels.push('Fire detection');shades.push('#ef5035')}
  if(links){labels.push('Modelled route');shades.push('#ffce39')}
  $('#legend').innerHTML=labels.map((s,i)=>'<span><i style="background:'+shades[i]+'"></i>'+s+'</span>').join('')
  $('#hint').textContent=(night?'Lighter colours mean brighter nights on four sample dates.':'Dark green shows larger areas of connected trees. Patches can connect at corners.')+(fire?' Larger red dots mean fires were detected in more eight-day periods.':'')
  const index=Object.keys(zones).indexOf(area.value)
  const names=['Tree cells (km²)','Patches ≥ 1 km²','Largest patch (km²)','Tree + road cells','Fire detections','Night brightness','Major road cells']
  const values=[a,b].map(y=>ecology[y].stats[index].map((n,i)=>[0,2].includes(i)?(n*.04).toFixed(2):n))
  function table(title,rows){
    return '<tr><th>'+title+'</th><th>'+a+'</th><th>'+b+'</th></tr>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')
  }
  const rows=names.map((n,i)=>[n,values[0][i],values[1][i]])
  $('#ecoTable').innerHTML=table('Selected area',rows)
  const delta=values[1][2]-values[0][2]
  if(night) $('#ecoInsight').textContent='Average brightness went from '+values[0][5]+' to '+values[1][5]+' on a scale of 0 to 255. Higher numbers mean brighter nights in the satellite images.'
  else
  $('#ecoInsight').textContent='The largest connected tree patch '+(delta===0?'stayed the same size.':(delta<0?'shrank':'grew')+' by '+Math.abs(delta).toFixed(2)+' km².')+' A narrow gap can split a patch without removing most of its trees.'
  const paths=['Ghats to Baner','Ghats to western hills','Ghats to Sinhagad'].map((s,i)=>[s,ecology[a].links[i].cost,ecology[b].links[i].cost])
  $('#linkTable').innerHTML=table('Route cost',paths)
  const counts=ecology.observations
  $('#sightings').innerHTML='<tr><th>Year</th><th>Birds</th><th>Mammals</th></tr>'+Object.keys(counts[0]).map(y=>'<tr><td>'+y+'</td><td>'+counts[0][y].toLocaleString()+'</td><td>'+counts[1][y]+'</td></tr>').join('')
  const csv=['scope,metric,'+a+','+b,...rows.map(r=>[area.value,...r].join(',')),...paths.map(r=>['Full region','Cost '+r[0],r[1],r[2]].join(',')),...counts.map((c,i)=>['Full region',i?'Mammal records':'Bird records',c[a],c[b]].join(','))]
  $('#ecoCsv').href='data:text/csv;charset=utf-8,'+encodeURIComponent(csv.join('\n'))
  draw()
}
