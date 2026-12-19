// Approximate place centres in kilometres, WGS84 / UTM 43N.
const gazetteer=[
 ['Hinjawadi','हिंजवडी',366.84,2055.93,'hinjewadi हिंजवाड़ी हिंजेवाड़ी'],
 ['Mulshi','मुळशी',337.44,2048.41,'मुलशी'],
 ['Pawna Lake','पवना तलाव',340.76,2066.09,'pavana पवना झील'],
 ['Kharadi','खराडी',389.19,2051.36,'खराड़ी'],
 ['Pune','पुणे',378.61,2048.1,'पुणे शहर poona'],
 ['Baner','बाणेर',371.78,2052.58],['Kothrud','कोथरूड',374.38,2047.03],
 ['Viman Nagar','विमान नगर',384.97,2052.49],['Wakad','वाकड',369.17,2057.02],
 ['Pimpri','पिंपरी',373.42,2061.42,'pcmc'],['Koregaon Park','कोरेगाव पार्क',383.9,2049.18,'kp'],
 ['Hadapsar','हडपसर',387.05,2045.84],['Chinchwad','चिंचवड',370.27,2062.55],
 ['Katraj','कात्रज',379.62,2040.35],['Yerawada','येरवडा',381.81,2053.62],
 ['Pashan','पाषाण',373.36,2051.46],['Vadgaon','वडगाव',373.29,2041.5],
 ['Dhanori','धानोरी',385.01,2058.02],['Sinhagad','सिंहगड',368.47,2031.57],
 ['Lonavala','लोणावळा',332.39,2073.91],['Khadakwasla','खडकवासला',369.04,2038.21],
 ['Shivajinagar','शिवाजीनगर',379.15,2049.21],['Karve Nagar','कर्वे नगर',375.42,2044.81],
 ['Talegaon','तळेगाव',359.78,2071.48],['Chakan','चाकण',379.84,2074.66],
 ['Tamhini','ताम्हिणी',323,2048],['Saswad','सासवड',397,2027]
]
let exploring=true,language=0,photoMode=true,selection,report,remembered
const words=(en,mr,hi)=>[en,mr,hi][language]
const placeName=p=>p[language?1:0]
const localLabels=()=>words(['Other','Trees','Water','Crops','Grass & scrub','Built-up'],
 ['इतर','झाडे','पाणी','शेती','गवत व झुडपे','बांधकाम'],
 ['अन्य','पेड़','पानी','खेती','घास और झाड़ियाँ','निर्मित क्षेत्र'])
const scenes=[],coverFrames=[]
async function loadPhotos(){
  for(const y of [2017,2025]){
    const img=new Image()
    img.src='data:image/jpeg;base64,'+photos[y]
    await img.decode()
    scenes.push(img)
  }
}
function selectSquare(e,n,place){
  const x=Math.max(0,Math.min(2375,Math.round((e-305)*25-62.5)))
  const y=Math.max(0,Math.min(1875,Math.round((2088-n)*25-62.5)))
  selection={x,y,place}
  report=[2017,2025].map(year=>{
    const count=Array(6).fill(0)
    for(let row=y;row<y+125;row++){
      let start=row*2500+x
      for(let i=start;i<start+125;i++)count[grids[year][i]]++
    }
    return count.map(v=>v*.0016)
  })
  $('#lookupError').hidden=true
}
function visit(p){
  chosenProject=null
  projectOrigin=null
  selectSquare(p[2],p[3],p)
  view.z=5
  view.x=500-(selection.x+62.5)*2
  view.y=400-(selection.y+62.5)*2
  slider.value=45
  $('#place').value=''
  exploreView()
}
function pickPoint(p){
  selectSquare(305+(p.x-view.x)/view.z/10,2088-(p.y-view.y)/view.z/10,null)
  exploreView()
}
function drawSquare(){
  const x=selection.x*.4*view.z+view.x,y=selection.y*.4*view.z+view.y
  ctx.save()
  for(const [color,size] of [['#102321',6],['#ffe369',3]]){
    ctx.strokeStyle=color
    ctx.lineWidth=size
    ctx.strokeRect(x,y,50*view.z,50*view.z)
  }
  ctx.restore()
}
function exploreInstructions(){
  $('#intro').textContent=words('Search for a place or tap the map. The yellow square is the 5 × 5 km area in your report.',
  'ठिकाण शोधा किंवा नकाशावर स्पर्श करा. पिवळ्या चौकटीतील ५ × ५ किमी क्षेत्राचा अहवाल पाहा.',
  'जगह खोजें या नक्शे पर टैप करें। रिपोर्ट पीले चौकोर निशान के अंदर के 5 × 5 किमी क्षेत्र की है।')
  $('#zoomNote').hidden=true
  if(projectsOn)$('#intro').textContent=words('Choose a project or tap the map to find nearby records. The shaded area shows where changes are measured.','प्रकल्प निवडा किंवा जवळच्या नोंदी पाहण्यासाठी नकाशावर स्पर्श करा. रंगीत भागात बदल मोजले आहेत.','परियोजना चुनें या पास के रिकॉर्ड देखने के लिए नक्शे पर टैप करें। रंगीन हिस्से में बदलाव मापे गए हैं।')
  $('#guide').textContent=words('Drag the white line to compare years.','वर्षांची तुलना करण्यासाठी पांढरी रेषा सरकवा.','सालों की तुलना के लिए सफ़ेद रेखा खिसकाएँ।')
}
function exploreView(){
  zone=zones[Object.keys(zones)[0]]
  frames=photoMode?scenes:coverFrames
  renderProjects()
  ctx.imageSmoothingEnabled=photoMode
  for(const id of ['#slider','#bar','#right'])$(id).hidden=false
  $('#photoMode').setAttribute('aria-pressed',photoMode)
  $('#coverMode').setAttribute('aria-pressed',!photoMode)
  const march=words('Mar','मार्च','मार्च')
  $('#left').textContent=photoMode?'21 '+march+' 2017':'2017'
  $('#right').textContent=photoMode?'24 '+march+' 2025':'2025'
  $('canvas').ariaLabel=photoMode?$('#photoMode').textContent:$('#coverMode').textContent
  const labels=localLabels()
  $('#legend').innerHTML=photoMode?'':labels.map((name,i)=>'<span><i style="background:'+colors[i]+'"></i>'+name+'</span>').join('')
  $('#hint').textContent=photoMode?words('Sentinel-2 satellite images. Haze and dry vegetation can change the colours. Zoom in and drag to move.',
  'सेंटिनेल-२ उपग्रह चित्रे. धुके आणि सुकलेली वनस्पती यांमुळे रंग बदलू शकतात. झूम करून नकाशा सरकवा.',
  'सेंटिनेल-2 उपग्रह चित्र। धुंध और सूखी वनस्पति से रंग बदल सकते हैं। ज़ूम करके नक्शा खिसकाएँ।'):
  words('Colours show the main type of land mapped each year.','प्रत्येक वर्षी जमिनीचा प्रमुख प्रकार रंगाने दाखवला आहे.','रंग हर साल ज़मीन का मुख्य प्रकार दिखाते हैं।')
  const {place,x,y}=selection
  $('#localScope').textContent='2017 → 2025   /   25 km²'
  const distance=p=>Math.hypot(p[2]-305-(x+62.5)/25,p[3]-2088+(y+62.5)/25)
  const nearest=gazetteer.reduce((p,q)=>distance(p)<distance(q)?p:q)
  const km=distance(nearest).toFixed(1)
  $('#localTitle').textContent=place?placeName(place):words(km+' km from '+nearest[0],nearest[1]+' पासून '+km+' किमी',nearest[1]+' से '+km+' किमी')
  const order=[5,1,2,3,4,0], [a,b]=report
  const k=order.reduce((m,i)=>Math.abs(b[i]-a[i])>Math.abs(b[m]-a[m])?i:m)
  const diff=b[k]-a[k],amount=Math.abs(diff).toFixed(2)
  $('#takeaway').textContent=Math.abs(diff)<.005?words('No measurable net change.','निव्वळ बदल दिसला नाही.','कुल बदलाव नहीं दिखा।'):
    words('The biggest change was in '+['other land','tree cover','water cover','cropland','grass and scrub','built-up land'][k]+'. Its mapped area '+(diff>0?'grew':'fell')+' by '+amount+' km².',
    'सर्वात मोठा बदल “'+labels[k]+'” या प्रकारात दिसला. हे क्षेत्र '+amount+' चौ. किमीने '+(diff>0?'वाढले.':'कमी झाले.'),
    'सबसे बड़ा बदलाव “'+labels[k]+'” में दिखा। इसका क्षेत्रफल '+amount+' वर्ग किमी '+(diff>0?'बढ़ा।':'घटा।'))
  const story=[
    words('On the land cover map, follow the yellow fields around Hinjawadi. Which ones appear red in 2025?','जमिनीच्या नकाशावर हिंजवडीतील पिवळी शेते पाहा. २०२५ मध्ये कोणती शेते लाल दिसतात?','ज़मीन के नक्शे पर हिंजवडी के पीले खेत देखें। 2025 में कौन से खेत लाल दिखते हैं?'),
    words('Follow the bends of the reservoir. Water levels can change even when the annual water area looks similar.','जलाशयाची वळणे पाहा. वार्षिक क्षेत्र सारखे दिसले तरी पाण्याची पातळी बदलू शकते.','जलाशय के मोड़ देखें। सालाना क्षेत्र समान दिखने पर भी पानी का स्तर बदल सकता है।'),
    words('Look along the shoreline. How much of the surrounding farmland is still visible?','किनाऱ्यालगत पाहा. आसपासची किती शेती अजून दिसते?','किनारे के पास देखें। आसपास की कितनी खेती अभी भी दिखती है?')
  ]
  $('#story').textContent=story[gazetteer.indexOf(place)]||''
  $('#localTable').innerHTML='<tr><th>km²</th><th>2017</th><th>2025</th></tr>'+order.map(i=>'<tr><td><i style="background:'+colors[i]+'"></i>'+labels[i]+'</td><td>'+a[i].toFixed(2)+'</td><td>'+b[i].toFixed(2)+'</td></tr>').join('')
  $('#limits').textContent=words('Estimates use annual satellite maps. The square is approximate and can cross neighbourhood boundaries.',
  'अंदाज वर्षभरातील उपग्रह नकाशांवर आधारित आहेत. चौकट परिसराच्या सीमा ओलांडू शकते.',
  'ये अनुमान सालाना उपग्रह नक्शों से हैं। चौकोर क्षेत्र मोहल्ले की सीमा से बाहर भी जा सकता है।')
  draw()
}
