const scales = [
  [[30,35,40,45,50],['#395c86','#6fa8ba','#fee491','#ef8647','#b9322d','#621831'],'°C'],
  [[0,.2,.3,.4,.5],['#566d91','#b58958','#e8cb89','#aec975','#519462','#155138'],''],
  [[1,5,10,20,40],['#f2e6ca','#b9dfd3','#74c4be','#4099bb','#355797','#302865'],' mm']
]
const yearList=Object.keys(seasons)
const average = a => a.reduce((s,n)=>s+n,0)/a.length
const signed = (v,d=1) => (v>0?'+':'')+v.toFixed(d)
function climatePanel(a,b,layer){
  const [west,north,w]=zone
  const indices=[]
  for(let y=0;y<w*.8;y++)for(let x=0;x<w;x++)
    indices.push((2088-north+y)*100+west-305+x)
  const common=indices.filter(i=>yearList.every(y=>seasons[y].every(arr=>arr[i]!==null)))
  const means=yearList.map(y=>seasons[y].map(arr=>average(common.map(i=>arr[i]))))
  const digits=[1,3,1], tones=['#ffe0c7','#dfeecf','#d8eaf4']
  const maxima=digits.map((_,k)=>Math.max(...means.map(row=>row[k]),.001))
  $('#series').innerHTML='<tr><th>Year</th><th>Heat °C</th><th>NDVI</th><th>Rain mm</th></tr>'+
    means.map((row,j)=>{
      const y=yearList[j]
      return '<tr class="'+([a,b].includes(y)?'selected':'')+'"><td>'+y+'</td>'+
        row.map((v,k)=>'<td style="--tone:'+tones[k]+';--share:'+100*v/maxima[k]+'%">'+v.toFixed(digits[k])+'</td>').join('')+'</tr>'
    }).join('')
  const rows=means.map((row,i)=>[area.value,yearList[i],common.length,...row.map(v=>v.toFixed(5))].join(','))
  $('#weatherCsv').href='data:text/csv;charset=utf-8,'+encodeURIComponent(['area,year,common_cells,day_surface_C,ndvi,rain_mm',...rows].join('\n'))
  const diff=means[yearList.indexOf(b)].map((v,k)=>v-means[yearList.indexOf(a)][k])
  $('#summary').innerHTML='<p style="margin:14px 0"><b>'+a+' → '+b+'</b> &nbsp; '+signed(diff[0])+' °C · '+signed(diff[1],3)+' NDVI · '+signed(diff[2])+' mm<br><small>Same '+common.length.toLocaleString()+' of '+indices.length.toLocaleString()+' cells in all nine years.</small></p>'
  const loss=[],stable=[]
  for(const i of common){
    const delta=Math.round((seasons[b][1][i]-seasons[a][1][i])*10000)
    const heat=seasons[b][0][i]-seasons[a][0][i]
    if(delta<=-500) loss.push(heat)
    if(Math.abs(delta)<=100) stable.push(heat)
  }
  $('#scope').textContent=area.value+'  /  '+a+' → '+b+'  /  CHANGE IN DAYTIME SURFACE TEMPERATURE'
  const gap=average(loss)-average(stable)
  $('#insight').textContent=Math.min(loss.length,stable.length)<10?'Too few cells for a reliable group comparison.':
    average(loss)<0 && average(stable)<0 ?
    'Both groups cooled between these two seasons. Cells that lost greenness cooled by '+Math.abs(gap).toFixed(2)+' °C '+(gap>=0?'less':'more')+' on average.' :
    'The average temperature change in cells that lost greenness was '+Math.abs(gap).toFixed(2)+' °C '+(gap>=0?'higher':'lower')+' than in cells with stable greenness.'
  $('#groups').textContent=[loss,stable].map((group,i)=>(i?'Stable greenness':'Greenness loss')+' ('+group.length+' cells) '+(group.length>=10?signed(average(group),2)+' °C':'—')).join('   ·   ')+'  ·  Rainfall is shown for context only.'
  $('#weather').hidden=layer<0
  $('#cover').hidden=layer>=0
  if(layer<0) return
  const [breaks,palette,unit]=scales[layer]
  frames=[a,b].map(year=>{
    const c=document.createElement('canvas')
    c.width=w
    c.height=w*.8
    const g=c.getContext('2d')
    indices.forEach((i,j)=>{
      const value=seasons[year][layer][i]
      g.fillStyle=value===null?'#aaa9a5':palette[breaks.filter(n=>value>=n).length]
      g.fillRect(j%w,Math.floor(j/w),1,1)
    })
    return c
  })
  $('#legend').innerHTML=[...palette,'#aaa9a5'].map((color,i)=>{
    const label=i===palette.length?'No data':(i===0?'&lt;'+breaks[0]:i===breaks.length?'≥'+breaks[i-1]:breaks[i-1]+'–'+breaks[i])+unit
    return '<span><i style="background:'+color+'"></i>'+label+'</span>'
  }).join('')
  $('#hint').textContent=['Daytime surface temperature · Terra MODIS, about 1 km.','Vegetation greenness · Terra MODIS, 250 m averaged to 1 km.','March–April rainfall · CHIRPS, about 5 km.'][layer]+' Drag the divider to compare years. Maps show all available cells for each year.'
}
