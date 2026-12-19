let projectsOn=false,chosenProject=null,projectOrigin=null
const projectKinds={
  metro:['#8b339b','Metro lines','मेट्रो मार्ग','मेट्रो लाइनें'],
  public:['#1666cc','Public transport & roads','सार्वजनिक वाहतूक व रस्ते','सार्वजनिक परिवहन और सड़कें'],
  mixed:['#ab4192','Mixed use','मिश्र वापर','मिश्रित उपयोग'],
  housing:['#ed811a','Housing','गृहनिर्माण','आवास'],
  business:['#7146c4','Commercial','व्यावसायिक','व्यावसायिक'],
  industry:['#c43134','Industry','उद्योग','उद्योग'],
  tourism:['#088373','Tourism','पर्यटन','पर्यटन']
}
const props=p=>p.feature.properties
const metroColours=['','#8526b6','#00c5d7','#f14f9a']
const pinColour=p=>metroColours[props(p).line]||projectKinds[props(p).category][0]
const kindLabel=k=>projectKinds[k][language+1]
const visibleProjects=()=>projects.filter(p=>!$('#projectType').value||props(p).category===$('#projectType').value)
const squareCentre=()=>projectOrigin||[305+(selection.x+62.5)/25,2088-(selection.y+62.5)/25]
function distanceTo(p,[x,y]){
  let best=Infinity
  for(const line of p.paths){
    for(let i=0;i<line.length;i++){
      const [a,b]=line[i], [c,d]=line[i+1]||line[i]
      const dx=c-a,dy=d-b
      const fraction=Math.min(1,Math.max(0,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)))
      best=Math.min(best,Math.hypot(x-a-fraction*dx,y-b-fraction*dy))
    }
  }
  return best
}
function projectClick(p,fit=true){
  chosenProject=p
  if(p&&fit){
    const nodes=p.paths.flat(),xs=nodes.map(q=>q[0]),ys=nodes.map(q=>q[1])
    const left=Math.min(...xs),right=Math.max(...xs),bottom=Math.min(...ys),top=Math.max(...ys)
    const z=Math.max(1,Math.min(8,80/(right-left+4),60/(top-bottom+4)))
    view.z=z
    view.x=500-((left+right)/2-305)*10*z
    view.y=400-(2088-(bottom+top)/2)*10*z
    slider.value=34
  }
  exploreView()
}
function pickProject(pos){
  const x=305+(pos.x-view.x)/view.z/10,y=2088-(pos.y-view.y)/view.z/10
  const candidates=visibleProjects().map(p=>[p,distanceTo(p,[x,y])]).sort((a,b)=>a[1]-b[1])
  if(candidates.length&&candidates[0][1]*view.z*$('#map').clientWidth/100<14){
    projectClick(candidates[0][0],false)
  }else{
    chosenProject=null
    projectOrigin=[x,y]
    pickPoint(pos)
  }
}
function drawProjects(){
  const scale=view.z*10
  const xy=([x,y])=>[view.x+(x-305)*scale,view.y+(2088-y)*scale]
  const size=$('canvas').clientWidth<500?15:9
  function path(p){
    ctx.beginPath()
    for(const line of p.paths){
      ctx.moveTo(...xy(line[0]))
      for(let i=1;i<line.length;i++)ctx.lineTo(...xy(line[i]))
    }
  }
  ctx.save()
  ctx.lineCap='round'
  ctx.lineJoin='round'
  if(chosenProject){
    const radius=Number($('#radius').value)/1000*scale
    ctx.fillStyle=ctx.strokeStyle='rgba(255,220,68,.27)'
    if(chosenProject.paths[0].length>1){
      path(chosenProject)
      ctx.lineWidth=radius*2
      ctx.stroke()
    }
    for(const line of chosenProject.paths)if(line.length===1){
      ctx.beginPath()
      ctx.arc(...xy(line[0]),radius,0,Math.PI*2)
      ctx.fill()
      ctx.lineWidth=3
      ctx.strokeStyle='#ffdc44'
      ctx.stroke()
    }
  }
  const pins=visibleProjects().filter(p=>p!==chosenProject)
  if(chosenProject)pins.push(chosenProject)
  for(const p of pins){
    const points=p.paths[0].length===1
    if(!points)path(p)
    const width=points?size*2:5
    for(const [extra,color] of [[7,'#122e32'],[4,p===chosenProject?'#ffdc44':'white'],[0,pinColour(p)]]){
      ctx.lineWidth=width+extra
      ctx.strokeStyle=color
      if(points){
        ctx.fillStyle=color
        for(const line of p.paths){
          ctx.beginPath()
          ctx.arc(...xy(line[0]),(width+extra)/2,0,Math.PI*2)
          ctx.fill()
        }
      }else ctx.stroke()
    }
  }
  if(!chosenProject){
    ctx.beginPath()
    ctx.arc(...xy(squareCentre()),size*.65,0,Math.PI*2)
    ctx.fillStyle='#132e28'
    ctx.fill()
    ctx.strokeStyle='#ffdc44'
    ctx.lineWidth=4
    ctx.stroke()
  }
  ctx.restore()
}
function setupProjects(){
  const geo={type:'FeatureCollection',features:projects.map(p=>p.feature),attribution:'Metro geometry © OpenStreetMap contributors, ODbL 1.0. Other sources in feature properties.'}
  $('#geoLink').href=URL.createObjectURL(new Blob([JSON.stringify(geo)],{type:'application/geo+json'}))
  $('#projectToggle').onclick=()=>{projectsOn=!projectsOn;chosenProject=null;projectOrigin=null;exploreView()}
  $('#projectType').onchange=()=>{
    if($('#projectType').value==='metro'){
      Object.assign(view,{z:2.8,x:-1460,y:-510})
      slider.value=39
    }
    projectClick(null)
  }
  $('#projectList').onchange=e=>projectClick(e.target.value===''?null:projects[Number(e.target.value)])
  $('#radius').onchange=exploreView
  $('#allProjects').onclick=()=>{
    $('#projectType').value=''
    Object.assign(view,{z:1,x:0,y:0})
    projectClick(null)
  }
}
function renderProjects(){
  const w=words
  $('#projectToggle').textContent=w('Projects','प्रकल्प','परियोजनाएँ')
  $('#projectToggle').setAttribute('aria-pressed',projectsOn)
  $('#projectTools').hidden=$('#projectKey').hidden=$('#projectsPanel').hidden=!projectsOn
  $('#local').hidden=projectsOn
  $('#stories').hidden=projectsOn
  if(!projectsOn)return
  const type=$('#projectType'),filter=type.value
  type.replaceChildren(new Option(w('All categories','सर्व प्रकार','सभी प्रकार'),''),...Object.keys(projectKinds).map(k=>new Option(kindLabel(k),k)))
  type.value=filter
  const list=visibleProjects().sort((a,b)=>(props(a).line||9)-(props(b).line||9))
  const metro=list.filter(p=>props(p).line)
  $('#projectKey').innerHTML=metro.map(p=>'<span><i style="background:'+pinColour(p)+'"></i>'+props(p).title.split(' · ').slice(0,2).join(' · ')+'</span>').join('')+
    Object.keys(projectKinds).filter(k=>k!=='metro'&&(!filter||filter===k)).map(k=>'<span><i style="background:'+projectKinds[k][0]+'"></i>'+kindLabel(k)+'</span>').join('')
  $('#projectList').replaceChildren(new Option(w('Choose a project','प्रकल्प निवडा','परियोजना चुनें')+' ('+list.length+')',''),...list.map(p=>new Option(props(p).title,projects.indexOf(p))))
  $('#projectList').value=chosenProject?projects.indexOf(chosenProject):''
  $('#radius').disabled=!chosenProject&&filter!=='metro'
  $('#allProjects').textContent=w('Show all','सर्व दाखवा','सभी देखें')
  $('#geoLink').textContent=w('Download all records','सर्व नोंदी डाउनलोड करा','सभी रिकॉर्ड डाउनलोड करें')+' ('+projects.length+') · GeoJSON'
  const info=$('#projectInfo'),near=$('#nearList')
  near.replaceChildren()
  if(!chosenProject){
    info.innerHTML='<h2>'+w('Nearby projects','जवळचे प्रकल्प','आसपास की परियोजनाएँ')+'</h2><p>'+w('Distance from the dark dot to the closest mapped point or track. Select a record to compare the land around it.','काळ्या ठिपक्यापासून जवळच्या नोंदवलेल्या बिंदूचे किंवा मार्गाचे अंतर. बदल पाहण्यासाठी नोंद निवडा.','काले बिंदु से निकटतम दर्ज स्थान या ट्रैक की दूरी। बदलाव देखने के लिए रिकॉर्ड चुनें।')+'</p>'
    const sorted=list.map(p=>[p,distanceTo(p,squareCentre())]).sort((a,b)=>a[1]-b[1])
    for(const [p,d] of sorted.slice(0,5)){
      const button=document.createElement('button')
      button.innerHTML='<i style="background:'+pinColour(p)+'"></i>'+props(p).title+' · '+d.toFixed(1)+' km'
      button.onclick=()=>projectClick(p)
      near.append(button)
    }
    const note=document.createElement('p')
    note.textContent=w('A selection of official records. Missing markers do not mean there is no development.','निवडक अधिकृत नोंदी. खूण नसली तरी प्रकल्प असू शकतात.','चुनिंदा सरकारी रिकॉर्ड। निशान न होने पर भी परियोजनाएँ हो सकती हैं।')
    near.append(note)
    if(filter==='metro'){
      const radius=$('#radius').value
      info.innerHTML='<h2>'+kindLabel('metro')+'</h2><p>'+w('Built-up share near each line','प्रत्येक मार्गाजवळील बांधकामाची टक्केवारी','हर लाइन के पास निर्मित क्षेत्र का प्रतिशत')+' · '+radius+' m</p>'+
        '<table><tr><th>%</th><th>2017</th><th>2021</th><th>2025</th></tr>'+metro.map(p=>'<tr><td><i style="background:'+pinColour(p)+'"></i>Line '+props(p).line+'</td>'+p.stats[radius].map(s=>'<td>'+(100*s[1]/s[0]).toFixed(1)+'</td>').join('')+'</tr>').join('')+'</table>'+
        '<p>'+w('Select a line below. Distances are from the dark dot. Corridors can overlap. These figures cannot establish what caused the changes.','खालील मार्ग निवडा. अंतर काळ्या ठिपक्यापासून आहे. क्षेत्रे एकमेकांवर येऊ शकतात. बदलाचे कारण या आकड्यांवरून ठरत नाही.','नीचे लाइन चुनें। दूरी काले बिंदु से है। क्षेत्र एक दूसरे से मिल सकते हैं। इन आँकड़ों से बदलाव का कारण तय नहीं होता।')+'</p>'
      note.innerHTML='<b>'+w('Outside this map comparison','या तुलनेत समाविष्ट नाही','इस तुलना में शामिल नहीं')+'</b><br><a target="_blank" rel="noopener" href="https://punemetrorail.org/project-profile">1A · PCMC–Nigdi<br>1B · Swargate–Katraj ↗</a><br><a target="_blank" rel="noopener" href="https://www.pib.gov.in/PressReleasePage.aspx?PRID=2194691">2A · Vanaz–Chandani Chowk<br>2B · Ramwadi–Wagholi/Vitthalwadi<br>4 · Kharadi–Khadakwasla<br>4A · Nal Stop–Manik Baug ↗</a>'
    }
    return
  }
  const p=chosenProject,f=props(p),radius=$('#radius').value,stats=p.stats[radius]
  const km2=n=>(n*.0016).toFixed(2)
  const events={
    swargate:w('District Court–Swargate opened','जिल्हा न्यायालय–स्वारगेट सेवा सुरू','जिला न्यायालय–स्वारगेट सेवा शुरू'),
    ramwadi:w('Ruby Hall Clinic–Ramwadi opened','रुबी हॉल क्लिनिक–रामवाडी सेवा सुरू','रूबी हॉल क्लिनिक–रामवाड़ी सेवा शुरू'),
    work:w('Fieldwork began','प्रत्यक्ष काम सुरू','काम शुरू'),
    decision:w('Development decision','विकासाचा निर्णय','विकास का निर्णय'),
    review:w('Proposal reviewed','प्रस्तावाचा आढावा','प्रस्ताव की समीक्षा'),
    expansion:w('Expansion proposal reviewed','विस्तार प्रस्तावाचा आढावा','विस्तार प्रस्ताव की समीक्षा'),
    amendment:w('Amendment reviewed','बदलाचा आढावा','संशोधन की समीक्षा')
  }
  const geometry=p.feature.geometry.type
  const scope=geometry==='MultiPoint'?w('Both endpoints combined. The intervening route is unknown.','दोन्ही टोकांचे एकत्रित क्षेत्र. मधला मार्ग दाखवलेला नाही.','दोनों सिरों का संयुक्त क्षेत्र। बीच का मार्ग नहीं दिखाया गया है।'):
    geometry==='MultiLineString'?w('Around mapped tracks, using one alignment for all years.','सर्व वर्षांसाठी एकाच रेल्वे मार्गाभोवती.','सभी वर्षों में एक ही रेल मार्ग के आसपास।'):
    f.category==='tourism'?w('Approximate Lion’s Point landmark only.','लायन्स पॉइंटचे अंदाजे स्थान.','लायंस पॉइंट का अनुमानित स्थान।'):
    w('Around the recorded point. The plot boundary may differ.','नोंदवलेल्या बिंदूभोवती. भूखंडाची हद्द वेगळी असू शकते.','दर्ज बिंदु के आसपास। भूखंड की सीमा अलग हो सकती है।')
  const metrics=[w('Area','क्षेत्र','क्षेत्र'),...[5,1,3,2,4].map(k=>localLabels()[k])]
  const data=metrics.map((m,i)=>[m,...stats.map(s=>km2(s[i]))])
  const delta=stats[2][1]-stats[0][1]
  const event=events[f.event]
  const note=f.line&&f.line!==3?w('This date applies to one section. Figures cover the entire mapped line.','ही तारीख एका टप्प्याची आहे. आकडे संपूर्ण मार्गाचे आहेत.','यह तारीख एक खंड की है। आँकड़े पूरे मार्ग के हैं।'):f.date>'2025-12'?w('This record is later than all three maps.','ही नोंद तिन्ही नकाशांनंतरची आहे.','यह रिकॉर्ड तीनों नक्शों के बाद का है।'):f.event==='work'?w('The 2021 map includes the start year.','२०२१ हे काम सुरू झाल्याचे वर्ष आहे.','काम 2021 में शुरू हुआ था।'):w('This date does not confirm construction.','या तारखेवरून काम सुरू झाल्याचे सिद्ध होत नाही.','यह तारीख निर्माण की पुष्टि नहीं करती।')
  const page=f.source.split('#page=')[1]
  info.innerHTML='<small>'+kindLabel(f.category)+'</small><h2>'+f.title+'</h2><div>'+f.organisation+'</div><p><b>'+f.date+' · '+event+'</b><br>'+note+'</p>'+
    '<a target="_blank" rel="noopener" href="'+f.source+'">'+w('Official record','अधिकृत नोंद','सरकारी रिकॉर्ड')+(page?' · p. '+page:'')+' ↗</a>'+
    (f.geometrySource?' · <a target="_blank" rel="noopener" href="'+f.geometrySource+'">'+(geometry==='MultiLineString'?'© OpenStreetMap · '+f.geometryDate:w('Landmark','स्थान','स्थान'))+' ↗</a>':'')+
    '<p>'+radius+' m · '+scope+'</p><table><tr><th>km²</th><th>2017</th><th>2021</th><th>2025</th></tr>'+data.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</table>'+
    '<p id="projectNote">'+w('Mapped built-up change','बांधकाम क्षेत्रातील बदल','निर्मित क्षेत्र में बदलाव')+' · 2017–2025 <b>'+(delta>0?'+':'')+km2(delta)+' km²</b><br>'+w('These changes include all activity nearby. They cannot be attributed to this project alone.','आजूबाजूच्या सर्व बदलांचा समावेश आहे. यावरून प्रकल्पाचा परिणाम निश्चित होत नाही.','इसमें आसपास के सभी बदलाव शामिल हैं। इससे परियोजना का असर तय नहीं होता।')+'</p>'+
    '<a class="download" id="projectCSV" download="pune-project-'+projects.indexOf(p)+'-'+radius+'m.csv">'+w('Save comparison','तुलना जतन करा','तुलना सहेजें')+' ↓</a>'
  const csv=[['Project','Organisation','Event','Date','Geometry','Radius_m','Metric_km2',2017,2021,2025,'Source'],...data.map(r=>[f.title,f.organisation,event,f.date,geometry,radius,...r,f.source])]
  $('#projectCSV').href='data:text/csv;charset=utf-8,'+encodeURIComponent(csv.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n'))
}
