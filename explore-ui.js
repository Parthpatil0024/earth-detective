function translate(){
  document.documentElement.lang=exploring?['en','mr','hi'][language]:'en'
  $('h1').textContent=exploring?words('Pune & the Western Ghats','पुणे आणि सह्याद्री','पुणे और पश्चिमी घाट'):'Pune & the Western Ghats'
  $('#simple').textContent=words('Explore','परिसर पाहा','आसपास देखें')
  $('#advanced').textContent=exploring?words('Research','संशोधन','शोध'):'Research'
  $('#reset').textContent=exploring?words('Reset view','मूळ दृश्य','मूल दृश्य'):'Reset view'
  $('#place').placeholder=words('Search neighbourhoods, hills or lakes','परिसर, डोंगर किंवा तलाव शोधा','मोहल्ला, पहाड़ी या झील खोजें')
  $('#place').setAttribute('aria-label',$('#place').placeholder)
  $('#find').textContent=words('Find','शोधा','खोजें')
  $('#photoMode').textContent=words('Satellite photos','उपग्रह चित्रे','उपग्रह चित्र')
  $('#coverMode').textContent=words('Land cover','जमिनीचे प्रकार','ज़मीन के प्रकार')
  $('#saveCard').textContent=words('Save report image','अहवालाचे चित्र जतन करा','रिपोर्ट की तस्वीर सहेजें')
  $('#share').textContent=words('Share','शेअर करा','साझा करें')
  $('#options').replaceChildren(...gazetteer.map(p=>new Option(placeName(p),placeName(p))))
  $('#lookupError').hidden=true
  const stories=$('#stories')
  stories.textContent=words('Try a story','या गोष्टी पाहा','ये कहानियाँ देखें')
  const titles=words(['Hinjawadi’s fields','Mulshi’s reservoir','Pawna’s shoreline'],
    ['हिंजवडीतील शेती','मुळशी जलाशय','पवना किनारा'],['हिंजवडी के खेत','मुलशी जलाशय','पवना का किनारा'])
  titles.forEach((title,i)=>{
    const button=document.createElement('button')
    button.textContent=title
    button.onclick=()=>{photoMode=i!==0;visit(gazetteer[i])}
    stories.append(button)
  })
}

function cardCanvas(){
  const card=document.createElement('canvas')
  card.width=1080
  card.height=1410
  const g=card.getContext('2d')
  g.fillStyle='#f7f6ef'
  g.fillRect(0,0,1080,1410)
  g.fillStyle='#153f34'
  g.font='bold 25px system-ui'
  g.fillText('EARTH DETECTIVE    /    PUNE                                     5 × 5 km     •     2017 → 2025',54,62)
  g.font='bold 54px system-ui'
  g.fillText($('#localTitle').textContent,54,145,960)
  scenes.forEach((image,i)=>{
    const left=54+i*495
    g.drawImage(image,selection.x,selection.y,125,125,left,182,477,477)
    g.save()
    g.beginPath()
    g.rect(left,182,477,477)
    g.clip()
    const scale=477/50
    paintDetail(g,i?2025:2017,reportKeys(),left-selection.x*.4*scale,182-selection.y*.4*scale,scale)
    g.restore()
    g.fillStyle='#143e34'
    g.fillRect(left,182,215,50)
    g.fillStyle='white'
    g.font='bold 23px system-ui'
    g.fillText(i?'24 Mar 2025':'21 Mar 2017',left+15,216)
  })
  function paragraph(str,y,size){
    g.font=size+'px system-ui'
    let line=''
    for(const word of str.split(' ')){
      if(g.measureText(line+word).width>950){
        g.fillText(line,54,y)
        y+=size*1.45
        line=''
      }
      line+=word+' '
    }
    g.fillText(line,54,y)
  }
  g.fillStyle='#143e34'
  paragraph($('#takeaway').textContent,721,32)
  g.font='bold 29px system-ui'
  Array.from($('#localTable').rows).forEach((row,i)=>{
    const y=846+53*i
    if(i%2){g.fillStyle='#e6eee2';g.fillRect(54,y-37,970,50)}
    g.fillStyle='#153f34'
    Array.from(row.cells).forEach((cell,j)=>g.fillText(cell.textContent,[70,580,840][j],y))
  })
  paragraph($('#limits').textContent,1236,24)
  g.font='20px system-ui'
  g.fillText('Contains modified Copernicus Sentinel data (2017, 2025) · Microsoft Planetary Computer',54,1342,965)
  g.fillText('Land cover adapted from Impact Observatory, Microsoft & Esri · CC BY 4.0',54,1374)
  return card
}
async function saveReport(share){
  const current=selection
  await Promise.all(reportKeys().map(requestDetail))
  if(current!==selection||!exploring)return
  const blob=await new Promise(resolve=>cardCanvas().toBlob(resolve,'image/png'))
  const file=new File([blob],'Pune-'+(selection.place?.[0]||'local')+'-2017-2025.png',{type:'image/png'})
  if(share&&navigator.canShare?.({files:[file]})){
    try{await navigator.share({files:[file]});return}
    catch(error){if(error.name==='AbortError')return}
  }
  const link=document.createElement('a')
  link.download=file.name
  link.href=URL.createObjectURL(file)
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
function setupExplore(){
  for(const year of [2017,2025]){
    const c=document.createElement('canvas')
    c.width=2500
    c.height=2000
    const g=c.getContext('2d'), pixels=g.createImageData(c.width,c.height)
    const grid=grids[year]
    for(let i=0;i<grid.length;i++){
      const color=rgb[grid[i]]
      const j=i*4
      pixels.data[j]=color[0]
      pixels.data[j+1]=color[1]
      pixels.data[j+2]=color[2]
      pixels.data[j+3]=255
    }
    g.putImageData(pixels,0,0)
    coverFrames.push(c)
  }
  function switchMode(next){
    if(exploring===next)return
    const current={...view,split:slider.value}
    const restore=remembered||{z:1,x:0,y:0,split:50}
    remembered=current
    Object.assign(view,{z:restore.z,x:restore.x,y:restore.y})
    slider.value=restore.split
    exploring=next
    document.body.classList.toggle('exploring',next)
    $('#simple').setAttribute('aria-pressed',next)
    $('#advanced').setAttribute('aria-pressed',!next)
    translate()
    update()
  }
  $('#simple').onclick=()=>switchMode(true)
  $('#advanced').onclick=()=>switchMode(false)
  $('#language').onchange=e=>{language=Number(e.target.value);translate();exploreView()}
  $('#searchForm').onsubmit=e=>{
    e.preventDefault()
    const q=$('#place').value.trim().toLowerCase()
    const matches=gazetteer.filter(p=>[p[0],p[1],p[4]||''].join(' ').toLowerCase().includes(q))
    const match=matches.find(p=>p[0].toLowerCase()===q||p[1]===q)||(matches.length===1&&matches[0])
    if(match)visit(match)
    else{
      $('#lookupError').hidden=false
      $('#lookupError').textContent=words('Choose a listed place or tap the map for any other location.','यादीतील ठिकाण निवडा किंवा नकाशावर स्पर्श करा.','सूची में से जगह चुनें या नक्शे पर टैप करें।')
    }
  }
  $('#photoMode').onclick=()=>{photoMode=true;exploreView()}
  $('#coverMode').onclick=()=>{photoMode=false;exploreView()}
  $('#saveCard').onclick=()=>saveReport(false)
  $('#share').hidden=!navigator.canShare?.({files:[new File([''],'map.png',{type:'image/png'})]})
  $('#share').onclick=()=>saveReport(true)
  translate()
  visit(gazetteer[0])
}
