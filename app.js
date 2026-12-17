
const $=id=>document.getElementById(id),T=THREE,R=Math.PI/180
function vector(lat,lon){let a=lat*R,b=lon*R;return new T.Vector3(Math.cos(a)*Math.cos(b),Math.sin(a),-Math.cos(a)*Math.sin(b))}
const A=Astronomy
let locked=false,orbit,roll=0,map=null,regional=false
function solar(ms){
 const t=A.MakeTime(new Date(ms)),e=A.e_tilt(t).tobl,st=A.SiderealTime(t)*15
 const sun=A.SunPosition(t),l=sun.elon*R
 const normal=vector(90-e,270-st)
 const ray=vector(Math.asin(Math.sin(e*R)*Math.sin(l))/R,Math.atan2(Math.cos(e*R)*Math.sin(l),Math.cos(l))/R-st)
 const front=ray.clone().negate().cross(normal).normalize()
 orbit={normal,front,e,l:l+Math.PI,au:A.HelioDistance(A.Body.Earth,t),ms}
 return ray
}
function orbitPlot(){
 const {l,e,au,ms}=orbit
 const c=$('orbit').getContext('2d')
 c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,218,188)
 c.font='12px Arial';c.textAlign='center';c.fillStyle='#c6d8eb'
 function dot(x,y,r,col){c.beginPath();c.fillStyle=col;c.arc(x,y,r,0,7);c.fill()}
 const xy=(a,r)=>[109+r*Math.cos(a),93-r*Math.sin(a)]
 ;['Sep','Dec','Mar','Jun'].forEach((v,i)=>c.fillText(v,...xy(i*Math.PI/2,82).map((k,j)=>k+j*4)))
 c.beginPath()
 for(let i=0;i<=360;i++){let q=i*R;c.lineTo(...xy(q,62*(1-.0167**2)/(1+.0167*Math.cos(q-103*R))))}
 c.strokeStyle='#678198';c.stroke()
 const [x,y]=xy(l,62*au)
 c.beginPath();c.moveTo(109,93);c.lineTo(x,y);c.strokeStyle='#ffc762';c.stroke()
 c.shadowBlur=16;c.shadowColor='#ffa52e';dot(109,93,10,'#ffd067');c.shadowBlur=0
 dot(x,y,7,'white');dot(x,y,5.5,'#299ef4')
 $('detail').textContent='Sun distance '+(au*149.59787).toFixed(1)+' million km'
 $('tilt').textContent='Axial tilt '+e.toFixed(2)+'°'
 $('calendar').value=new Date(start).toISOString().slice(0,10)
}
function side(){
 if(regional)exitMap()
 fly(-1);locked=true
}
function aim(){
 if(locked){
 a=lat=Math.asin(orbit.front.y)/R;b=lon=Math.atan2(-orbit.front.z,orbit.front.x)/R
 roll=Math.atan2(-orbit.normal.dot(vector(0,lon+90)),orbit.normal.y/Math.cos(lat*R))
 camera.position.copy(orbit.front).multiplyScalar(1+(dist-1)/z)
 }
 camera.up.set(0,1,0);camera.lookAt(0,0,0)
 camera.rotateZ(roll);camera.updateMatrixWorld()
}
function guide(){
 const w=innerWidth,h=innerHeight,c=$('guide').getContext('2d')
 c.clearRect(0,0,w,h)
 const active=regional?'sat':locked?'side':'free'
 if(document.body.dataset.view!==active){
  document.body.dataset.view=active
  for(const id of ['side','free','sat'])$(id).setAttribute('aria-pressed',String(id===active))
 }
 if(!locked||regional||z>1.1)return
 const r=h*.5/Math.tan(17*R)/Math.sqrt(camera.position.lengthSq()-1)
 c.save();c.translate(w/2,h/2)
 function line(x,y,u,v,col,dash=[]){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.setLineDash(dash);c.strokeStyle=col;c.stroke()}
 c.font='13px Arial';c.lineWidth=1.6
 if(locked){
 const end=-r-13,begin=Math.max(-w/2+$('cities').getBoundingClientRect().right+14,end-146)
 if(end-begin>20){
 for(let i=-2;i<=2;i++){
 let y=i*r*.24,tip=end+r*(1-Math.sqrt(1-(i*.24)**2))
 line(begin,y,tip,y,'#ffd170');line(tip-9,y-5,tip,y,'#ffd170');line(tip-9,y+5,tip,y,'#ffd170')
 }
 c.fillStyle='#ffd170';c.fillText('Sunlight',begin,-r*.48-16)
 }
 line(0,-r-24,0,r+24,'#ffffff60',[3,6])
 }
 c.rotate(roll)
 const extent=Math.min(r+34,h*.5-96)
 c.lineWidth=2;line(0,-extent,0,extent,'#6edaffaa',[6,6])
 for(let i of [-1,1])line(0,i*r,0,i*extent,'#6edaff')
 c.fillStyle='#9aeaff';c.fillText('N',8,-extent+12);c.fillText('S',8,extent)
 c.restore()
}
function enterMap(x=lat,y=lon,level=10){
 regional=true;document.body.classList.add('regional')
 $('map').hidden=false
 if(!map){
 map=L.map('map',{attributionControl:false,zoomControl:false,minZoom:4,maxZoom:23})
 L.control.scale({imperial:false,position:'bottomleft'}).addTo(map)
 const Imagery=L.GridLayer.extend({
 createTile({x,y,z},done){
 const tile=document.createElement('canvas')
 tile.width=tile.height=256
 const controller=new AbortController()
 tile.cancel=()=>controller.abort()
 async function draw(){
 for(let level=z;level>=Math.max(2,z-7);level--){
 const factor=2**(z-level),size=256/factor
 try{
 const response=await fetch('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/'+level+'/'+Math.floor(y/factor)+'/'+Math.floor(x/factor),{signal:controller.signal})
 if([401,403,429].includes(response.status))break
 if(!response.ok||response.headers.get('blank-tile')==='true')continue
 const data=await response.blob()
 if(data.size===2521||data.size<500)continue
 const img=await createImageBitmap(data)
 tile.getContext('2d').drawImage(img,(x%factor)*size,(y%factor)*size,size,size,0,0,256,256)
 img.close()
 tile.dataset.source=level
 done(null,tile)
 return
 }catch(err){if(controller.signal.aborted)return}
 }
 done(new Error('No imagery'),tile)
 }
 draw()
 return tile
 }})
 const layer=new Imagery({keepBuffer:1,updateWhenIdle:true})
 layer.on('tileunload',e=>e.tile.cancel?.())
 layer.on('loading',()=>$('load').textContent='Loading satellite imagery…')
 layer.on('load',()=>{
 const tiles=Object.values(layer._tiles).filter(t=>t.current)
 $('load').textContent=tiles.some(t=>!t.el.dataset.source)?'Missing imagery · Retry':''
 const level=Math.max(...tiles.map(t=>Number(t.el.dataset.source)||0))
 if(level&&level<map.getZoom())setTimeout(()=>{if(map.getZoom()>level&&!layer.isLoading())map.setZoom(level,{animate:false})},50)
 })
 layer.addTo(map)
 $('load').onclick=()=>layer.redraw()
 map.on('moveend',()=>{let p=map.getCenter().wrap();$('position').textContent=p.lat.toFixed(3)+'°, '+p.lng.toFixed(3)+'°'})
 map.on('wheel',()=>{})
 $('street').onclick=()=>map.setZoom(19,{animate:false})
 map.on('zoomend',()=>document.querySelectorAll('.citytip').forEach(el=>el.style.display=map.getZoom()>=6?'':'none'))
 $('map').addEventListener('wheel',e=>{if(map.getZoom()===4&&e.deltaY>0)exitMap()})
 }
 map.invalidateSize();map.setView([Math.max(-84,Math.min(84,x)),y],level,{animate:false})
}
function exitMap(){
 const p=map.getCenter().wrap()
 lat=a=p.lat;lon=b=p.lng;z=zoom=1;locked=false;roll=0
 regional=false;document.body.classList.remove('regional');$('map').hidden=true
}

const renderer=new T.WebGLRenderer({canvas:$('earth'),alpha:true,antialias:true}),camera=new T.PerspectiveCamera(34,1,.01,40),scene=new T.Scene()
const loader=new T.TextureLoader(),tex=url=>{let t=loader.load(url,()=>{if(++loaded===3)$('tip').hidden=true},undefined,()=>$('tip').textContent='Could not load the globe');t.wrapS=T.RepeatWrapping;t.anisotropy=4;return {value:t}}
let loaded=0
const U={sun:{value:solar(Date.now())},land:tex(textures.day),lights:tex(textures.lights),sky:tex(textures.clouds),offset:{value:0},fog:{value:1}}
const vertexShader=`varying vec2 v;varying vec3 p;void main(){v=uv;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
function sphere(r,fragmentShader,outside=false){
 const mat=new T.ShaderMaterial({uniforms:U,vertexShader,fragmentShader:'varying vec2 v;varying vec3 p;uniform vec3 sun;'+fragmentShader,transparent:outside,side:outside?T.BackSide:T.FrontSide,depthWrite:!outside})
 scene.add(new T.Mesh(new T.SphereGeometry(r,256,160),mat))
}
sphere(1,`uniform sampler2D land,lights,sky;uniform float offset,fog;
void main(){
 vec3 n=normalize(p),eye=normalize(cameraPosition-p);
 float s=dot(n,sun),day=smoothstep(-.105,.105,s),rim=1.-max(dot(n,eye),0.);
 vec3 base=texture2D(land,v).rgb;
 float c=texture2D(sky,v+vec2(offset,0.)).r*fog;
 float city=max(0.,texture2D(lights,v).r-.14);
 vec3 lit=mix(base*1.24+vec3(.005,.045,.095),vec3(1.),c*.78)*(.48+.6*sqrt(max(0.,s)));
 vec3 dark=vec3(.008,.023,.064)+base*vec3(.09,.15,.21)+vec3(1.,.67,.26)*city*1.72+c*.053;
 vec3 col=mix(dark,lit,day)+vec3(.24,.095,.018)*exp(-abs(s)*21.);
 col=mix(col,vec3(.23,.59,1.),pow(rim,3.)*(.26+.6*day));
 gl_FragColor=vec4(col+vec3(.48,.72,1.)*pow(rim,12.)*(.2+.65*day),1.);
}`)
sphere(1.085,`void main(){vec3 d=normalize(cameraPosition-p);float h=length(cross(d,p))-1.;
float k=clamp(dot(normalize(p-dot(d,p)*d),sun)*1.6+.48,.18,1.);
gl_FragColor=vec4(.17,.54,1.,max(0.,exp(-h*71.)-.003)*k);}`,true)
let lat=12,lon=0,a=lat,b=lon,z=1,zoom=1,dist,selected=-1,mode=0,start,minutes,last=0
function resize(){
 let w=innerWidth,h=innerHeight
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
 $('guide').width=w;$('guide').height=h;let radius=Math.min(h*.36,h*.5-126,w*.5-(w>960?302:219))
 dist=Math.hypot(1,h/(2*Math.tan(17*R)*Math.max(90,radius)))
 let canvas=$('stars'),ctx=canvas.getContext('2d');canvas.width=w;canvas.height=h
 for(let i=0;i<w*h/780;i++){ctx.fillStyle='rgba(201,223,255,'+Math.random()**3*.85+')';ctx.beginPath();ctx.arc(Math.random()*w,Math.random()*h,Math.random()*.93,0,7);ctx.fill()}
}
window.onresize=resize;resize()
function fly(i){
 locked=false;roll=0;selected=i;if(regional&&i>=0)enterMap(places[i][1],places[i][2],Math.max(10,map.getZoom()));$('card').hidden=i<0
 let [,x,y]=places[i]||['',...origin]
 a=x;b+=T.MathUtils.euclideanModulo(y-b+180,360)-180;zoom=i<0?1:2.15
 if(i>=0){$('place').textContent=places[i][0];$('coords').textContent=Math.abs(x)+'°'+(x<0?'S':'N')+'   '+Math.abs(y)+'°'+(y<0?'W':'E');$('fact').textContent=places[i][4]||items[i].region+' · About '+Math.round(Math.abs(x)*111.2).toLocaleString('en')+' km '+(x>=0?'north':'south')+' of the equator.'}
 update()
}
// Natural Earth 1:10m populated places
const measure=document.createElement('canvas').getContext('2d');measure.font='bold 13px Arial'
const countries=new Intl.DisplayNames('en',{type:'region'})
const facts={
 'London GB':'The prime meridian at Greenwich marks zero degrees longitude.',
 'New York US':'New York sits west of London, so sunrise usually reaches it several hours later.',
 'Sydney AU':'When the Northern Hemisphere has winter, Sydney has summer.',
 'Cairo EG':'The Nile flows north from Cairo and fans out into a delta.',
 'Tokyo JP':'Tokyo Bay opens into the Pacific Ocean.',
 'Guangzhou CN':'Near the Tropic of Cancer, the midday Sun can pass directly overhead.',
 'McMurdo Station AQ':'Here in Antarctica the summer Sun can stay above the horizon for months.',
 'Paris FR':'The Seine winds through Paris on its way to the English Channel.',
 'Nairobi KE':'Close to the equator, daylight lasts about twelve hours all year.',
 'Singapore SG':'Singapore lies just north of the equator.'
}
const places=data.map(([name,x,y,zone,code,score,area])=>{
 if(name==='New York City')name='New York'
 const region=/^[A-Z]{2}$/.test(code)?countries.of(code):code
 return [name,x,y,zone,facts[name+' '+code],area,'',code,score,region]
})
const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f'’]/g,'').toLowerCase()
const zoneCache=new Map()
const items=places.map(([name,x,y,zone,fact,area,en,code,weight,region],i)=>{
 const display=name
 const search=fold([name,code,region,area].join(' '))
 const width=Math.min(158,Math.ceil(measure.measureText(name).width))
 return {i,name,display,x,y,zone,region,code,weight,pos:vector(x,y),search,width}
})

const ranked=items.slice().sort((a,b)=>b.weight-a.weight)
let results,rows=[],count
function more(){
 for(const item of results.slice(rows.length,rows.length+40)){
 const row=document.createElement('button')
 row.title=item.name+' · '+(item.region||'')
 row.onclick=()=>fly(item.i)
 $('cities').append(row);rows.push({item,row})
 }
 update()
}
function filterCities(){
 const word=fold($('query').value.trim())
 results=word?items.filter(o=>o.search.includes(word)).sort((a,b)=>Number(fold(b.name)===word)-Number(fold(a.name)===word)||Number(b.code.toLowerCase()===word)-Number(a.code.toLowerCase()===word)||b.weight-a.weight):items
 $('empty').hidden=!!results.length
 $('cities').replaceChildren();$('cities').scrollTop=0;rows=[];more()
}
$('cities').onscroll=()=>{let c=$('cities');if(rows.length<results.length&&c.scrollHeight-c.clientHeight-c.scrollTop<40)more()}
$('query').oninput=filterCities
$('query').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&results.length)fly(results[0].i)}
function cityTime(item,ms){
 if(!zoneCache.has(item.zone)){
 try{zoneCache.set(item.zone,new Intl.DateTimeFormat('en-GB',{timeZone:item.zone,hour:'2-digit',minute:'2-digit'}))}
 catch{zoneCache.set(item.zone,null)}
 }
 return zoneCache.get(item.zone)?.format(ms)||'--:--'
}
function clocks(ms){
 function paint(item,row){
 const day=item.pos.dot(U.sun.value)>=0,time=cityTime(item,ms),icon=day?'<svg class="sun" class="lucide lucide-sun" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <circle cx="12" cy="12" r="4" /> <path d="M12 2v2" /> <path d="M12 20v2" /> <path d="m4.93 4.93 1.41 1.41" /> <path d="m17.66 17.66 1.41 1.41" /> <path d="M2 12h2" /> <path d="M20 12h2" /> <path d="m6.34 17.66-1.41 1.41" /> <path d="m19.07 4.93-1.41 1.41" /> </svg>':'<svg class="moon" class="lucide lucide-moon" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" /> </svg>'
 if(!row){$('status').innerHTML=icon+(day?'Day':'Night')+' · Local '+time;return}
 const key=time+day
 if(row.lastLabel!==key){
 row.innerHTML=icon+'<b></b><span>'+time+'</span>';row.querySelector('b').textContent=item.display+(/^[A-Z]{2}$/.test(item.code)?' · '+item.code:'');row.lastLabel=key
 }
 row.classList.toggle('on',item.i===selected)
 }
 rows.forEach(({item,row})=>paint(item,row))
 if(selected>=0)paint(items[selected])
}
let lastView='',activePins=new Map()
const projected=new T.Vector3()
function drawLabels(){
 const w=innerWidth,h=innerHeight,m=regional?map.getZoom():0
 if(regional&&!map._loaded)return
 const center=regional?map.getCenter():null
 const key=[w,h,selected,regional,locked,m,regional?center.lat:lat,regional?center.lng:lon,z].map(n=>typeof n==='number'?n.toFixed(4):n).join(',')
 if(key===lastView)return
 lastView=key
 const occupied=[],seen=new Set(),counts=new Map()
 for(const el of document.querySelectorAll('nav,aside,#tools,#panel,#position')){
 const r=el.getBoundingClientRect()
 if(r.width)occupied.push([r.left-8,r.top-8,r.right+8,r.bottom+8])
 }
 const density=regional?2**(m-3):z
 const low=density<1.55
 const pixels=regional?256*2**m/360:Math.PI/180*h/(2*Math.tan(17*R)*(camera.position.length()-1))
 const limit=Math.min(100,Math.max(12,Math.round(w*h/Math.max(20500,54000/Math.max(1,density)**.68))))
 const minGap=low?56:regional?58:46
 const bounds=regional?map.getBounds():null
 const prev=activePins;activePins=new Map()
 function place(item){
 const {i,name,pos,weight,code,width}=item
 if(seen.has(i))return
 const chosen=i===selected
 const n=counts.get(code)||0
 if(!chosen&&low&&n>=4&&code!=='RU'&&code!=='CA')return
 let x,y
 if(regional){
 const lng=item.y+360*Math.round((center.lng-item.y)/360)
 if(!bounds.contains([item.x,lng]))return
 const p=map.latLngToContainerPoint([item.x,lng]);x=p.x;y=p.y
 }else{
 if(pos.dot(camera.position)<1.003+(chosen?0:.035*(camera.position.length()-1)))return
 projected.copy(pos).project(camera)
 x=(1+projected.x)*w/2;y=(1-projected.y)*h/2
 }
 if(x<12||x>w-12||y<91||y>h-122)return
 const gap=(chosen?0:weight>7?31:minGap)*(prev.has(i)?.93:1)
 if(occupied.some(r=>r[4]!=null&&Math.hypot(r[4]-x,r[5]-y)<gap))return
 const widthBox=width+10
 const options=[[10,-11],[-widthBox-10,-11],[-widthBox/2,-32],[-widthBox/2,10]]
 const old=prev.get(i)

 if(old)options.unshift(old.offset)
 for(const [dx,dy] of options){
 const box=[x+Math.min(-7,dx),y+Math.min(-7,dy),x+Math.max(7,dx+widthBox),y+Math.max(7,dy+22),x,y]
 if(box[0]<5||box[1]<80||box[2]>w-5||box[3]>h-104||occupied.some(r=>box[0]<r[2]+9&&box[2]+9>r[0]&&box[1]<r[3]+6&&box[3]+6>r[1]))continue
 let pin=old||document.createElement('button')
 if(!old){
 pin.className='worldPin';pin.title=name+' · '+(item.region||'')
 const label=document.createElement('span');label.textContent=item.display;pin.append(label)
 pin.onclick=()=>fly(i);$('pins').append(pin)
 }
 pin.classList.toggle('chosen',chosen)
 pin.offset=[dx,dy]
 pin.style.transform='translate('+x+'px,'+y+'px)'
 pin.firstChild.style.transform='translate('+dx+'px,'+dy+'px)'
 activePins.set(i,pin);seen.add(i);counts.set(code,n+1);occupied.push(box)
 break
 }
 }
 if(selected>=0)place(items[selected])
 for(const item of ranked){
 if(seen.size>=limit)break
 if(item.weight<(low?4.4:Math.max(-5,5-Math.log2(Math.max(1,pixels/4))*1.5)))break
 place(item)
 }
 for(const [id,el] of prev)if(!seen.has(id))el.remove()
}

const pad=x=>String(x).padStart(2,'0'),hm=m=>pad(Math.floor(m/60))+':'+pad(m%60)
const deviceZone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'
let zone=deviceZone,origin=[12,0],source='Device',touched=false,fmt
function setZone(value){
 const next=new Intl.DateTimeFormat('en-GB',{timeZone:value,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
 fmt=next;zone=value
}
setZone(deviceZone)
function wall(ms){
 const v=Object.fromEntries(fmt.formatToParts(ms).map(t=>[t.type,+t.value]))
 return Date.UTC(v.year,v.month-1,v.day,v.hour,v.minute)
}
// Resolve local civil minutes against offsets on both sides of a DST change.
function instant(target){
 const options=[-1,1].map(i=>{const probe=target+i*86400000;return target+probe-wall(probe)})
 return options.find(t=>wall(t)===target)??Math.max(...options)
}
function fmtOffset(ms){
 const n=Math.round((wall(ms)-Math.floor(ms/60000)*60000)/60000)
 return 'UTC'+(n<0?'−':'+')+hm(Math.abs(n))
}
function update(){
 const now=Date.now(),local=wall(now)
 if(!mode){start=Math.floor(local/86400000)*86400000;minutes=(local-start)/60000}
 const ms=mode?instant(start+minutes*60000):now
 if(mode&&wall(ms)!==start+minutes*60000)minutes=(wall(ms)-start)/60000
 U.sun.value=solar(ms);orbitPlot()
 $('time').textContent=(source==='IP'?'Local':'Device')+' · '+fmtOffset(ms)+'  '+hm(minutes)+':'+pad(Math.floor(ms/1000)%60)
 $('time').title=zone+' • '+source+' time zone. Click to switch time source and go live.'
 $('range').value=minutes;$('read').textContent=hm(minutes)
 $('state').textContent=['Live','Preview','Playing'][mode]
 $('play').innerHTML=mode===2?'<svg class="pause" class="lucide lucide-pause" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <rect x="14" y="4" width="4" height="16" rx="1" /> <rect x="6" y="4" width="4" height="16" rx="1" /> </svg>':'<svg class="play" class="lucide lucide-play" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <polygon points="6 3 20 12 6 21 6 3" /> </svg>';$('play').title=mode===2?'Pause':'Play a day'
 clocks(ms)
}
let estimate
for(const event of ['pointerdown','keydown','wheel'])window.addEventListener(event,()=>{touched=true},{once:true,capture:true})
$('time').onclick=()=>{
 if(source==='IP'||!estimate){source='Device';setZone(deviceZone)}
 else{source='IP';setZone(estimate)}
 mode=0;update()
}
async function locate(){
 if(new URLSearchParams(location.search).get('geo')==='off'||location.hash==='#private')return
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),4500)
 try{
  const r=await fetch('https://get.geojs.io/v1/ip/geo.json',{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'})
  if(!r.ok)return
  const info=await r.json(),x=parseFloat(info.latitude),y=parseFloat(info.longitude)
  if(!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>90||Math.abs(y)>180||typeof info.timezone!=='string'||!info.timezone)return
  new Intl.DateTimeFormat('en',{timeZone:info.timezone})
  estimate=info.timezone;origin=[x,y]
  if(touched||mode||locked||regional||selected>=0)return
  setZone(estimate);source='IP';a=x;b=y;update()
 }catch{}finally{clearTimeout(timer)}
}

$('range').oninput=e=>{mode=1;minutes=+e.target.value;update()}
$('play').onclick=()=>{mode=mode===2?1:2;last=performance.now();update()}
$('reset').onclick=()=>{mode=0;update()}
$('close').onclick=()=>{selected=-1;$('card').hidden=true;update()}
$('home').onclick=()=>fly(-1)
$('calendar').onchange=e=>{if(e.target.value&&e.target.validity.valid){start=e.target.valueAsNumber;mode=1;update()}}
$('side').onclick=side
$('free').onclick=()=>{
 const fromMap=regional
 if(fromMap)exitMap()
 mode=0
 if(locked)fly(-1)
 else update()
}
$('sat').onclick=()=>enterMap(lat,T.MathUtils.euclideanModulo(lon+180,360)-180,7)
$('back').onclick=exitMap
$('view').onclick=()=>enterMap(places[selected][1],places[selected][2])
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
$('cloud').onclick=()=>U.fog.value=+$('cloud').classList.toggle('on')
function scale(k){if(regional){k>1?map.zoomIn():map.getZoom()>4?map.zoomOut():exitMap();return}if(zoom*k>8){enterMap(a,b,5);return}zoom=T.MathUtils.clamp(zoom*k,.68,8)}
$('plus').onclick=()=>scale(1.45);$('minus').onclick=()=>scale(1/1.45)
const el=$('earth')
el.onwheel=e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.0014))}
let spin
el.onpointerdown=e=>{
 el.setPointerCapture(e.pointerId)
 spin={x:e.clientX,y:e.clientY,time:minutes,angle:roll,rate:1440*Math.tan(17*R)*(dist-1)/(Math.PI*z*innerHeight)}
}
el.onpointermove=e=>{if(el.hasPointerCapture(e.pointerId)){if(locked){
 const dx=e.clientX-spin.x,dy=e.clientY-spin.y
 const turn=Math.round((dx*Math.cos(spin.angle)+dy*Math.sin(spin.angle))*spin.rate)
 const next=T.MathUtils.euclideanModulo(spin.time+turn,1440)
 if(next!==minutes){mode=1;minutes=next;update()}
 return
}
let speed=36*(dist-1)/z/innerHeight;b-=(e.movementX*Math.cos(roll)+e.movementY*Math.sin(roll))*speed/Math.max(.25,Math.cos(a*R));a=T.MathUtils.clamp(a+(e.movementY*Math.cos(roll)-e.movementX*Math.sin(roll))*speed,-89.99,89.99)}}
filterCities();locate();setInterval(update,1000)
let prev=0
function frame(t){
 let k=1-Math.exp(-Math.min(t-prev,100)/105);prev=t
 if(mode===2&&t-last>=50){minutes=(minutes+Math.floor((t-last)/20))%1440;last=t;update()}
 lat+=(a-lat)*k;lon+=(b-lon)*k;z+=(zoom-z)*k
 camera.position.copy(vector(lat,lon)).multiplyScalar(1+(dist-1)/z);aim();guide()
 U.offset.value=-t*.00000065
 if(!regional)renderer.render(scene,camera)
 drawLabels()
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
