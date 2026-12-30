// The survey sketch remains the source for distances. These coordinates are
// a schematic projection only, with wider arcades for legible indoor labels.
const planPoints={}
function row(y,keys,xs){
 keys.split(' ').forEach((key,i)=>planPoints[key]=[xs[i],y])
}
row(210,'W1 t1 a b c d e t2 E1',[151,220,324,447,528,582,737,844,908])
row(312,'W2 l m1 s1 m2 s2 s3 q1 m3 s4 q2 s5 E2',[151,181,250,324,399,474,528,623,647,737,819,875,908])
row(94,'N1 N2 N3',[324,528,737])
row(428,'S1 S2 S3',[324,528,737])
row(210,'csNorth csDoor',[647,773])
row(261,'liftWest court liftEast',[324,647,737])
row(371,'admin hall math',[305,324,343])
row(312,'glass eastCourt physics',[779,803,858])
Object.assign(planPoints,{bend:[528,136],nw:[108,94],w:[108,210],sw:[108,428]})
function mapPosition(px,py){
 // Interpolate between the two traced corridors at the user's longitude.
 const bands=[['N1 N2 N3',94],['W1 t1 a b c d e t2 E1',210],
  ['W2 l m1 s1 m2 s2 s3 q1 m3 s4 q2 s5 E2',312],['S1 S2 S3',428]]
 const blend=(v,a,b,u,w)=>u+(w-u)*Math.min(1,Math.max(0,(v-a)/(b-a)))
 const anchors=bands.map(([keys,y])=>{
  const nodes=keys.split(' ')
  let i=1
  while(i<nodes.length-1&&graph.points.get(nodes[i]).xy[0]<px)i++
  const [a,b]=nodes.slice(i-1,i+1)
  const [x1,y1]=graph.points.get(a).xy,[x2,y2]=graph.points.get(b).xy
  return [blend(px,x1,x2,y1,y2),y,px<x1||px>x2?px:blend(px,x1,x2,planPoints[a][0],planPoints[b][0])]
 })
 anchors.unshift([0,0,px]);anchors.push([529,529,px])
 const i=anchors.findIndex(([y],j)=>j>0&&py<=y)
 const [a,u,x]=anchors[i-1],[b,v,z]=anchors[i]
 return [blend(py,a,b,x,z),blend(py,a,b,u,v)]
}
function floorPlan(start,end,route,lab,zone,startLab){
 const wall='#eceae43b',ink='#101216',room='#25282e',stone='#1c1f24'
 const box=(x,y,w,h,fill=stone,stroke=wall)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}"/>`
 const text=(x,y,t,cl='')=>`<text x="${x}" y="${y}" class="${cl}">${displayDigits(t)}</text>`
 const line=(d,stroke=wall,w=1)=>`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}"/>`
 const dot=(x,y,r,color)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`
 function palm(x,y,r){
  let petals=''
  for(let i=0;i<12;i++)petals+=`<path transform="rotate(${i*30})" d="M0 0Q-8 -8 0 -20Q8 -8 0 0" fill="#eceae408" stroke="#eceae450"/>`
  return `<g class="map-palm" transform="translate(${x} ${y}) scale(${r/20})">${petals}</g>`
 }
 function pin(code,content){
  const p=find(code)
  return `<g class="pin" data-code="${code}"${zone===code?' data-lab-zone':''} role="button" tabindex="0" aria-pressed="${(p===start&&!startLab)||(p===end&&code!==zone)}" aria-label="${nameOf(p)} ${displayDigits(code)}">${content}</g>`
 }
 let g=box(138,94,770,334,room)+box(97,94,22,334,room)+box(104,196,46,28,room,'none')
 g+=line('M119 94V196H138M119 428V224H138')
 g+=text(528,32,L('شارع المعرفة','Knowledge Street'),'street')+text(528,503,L('ساحة الكلية','South plaza'),'street')
 // Unsurveyed wings are left unlabelled. Block boundaries are illustrative.
 const wings=[[138,305],[343,509],[547,718],[756,908]]
 for(const [i,[x,right]] of wings.entries()){
  const w=right-x
  g+=box(x,94,w,100)+box(x+3,97,w-6,94,room,'none')
  if(i<2)g+=box(x,328,w,100)+box(x+3,331,w-6,94,room,'none')
  for(const y of [194,328]){
   for(let j=0;j<=5;j++)g+=box(x+6+j*(w-12)/5,y-1.7,3.4,3.4,'#696b69')
  }
  for(const k of [0,1]){
   const ax=x+w*(k ? .75 : .25)
   g+=palm(ax,70,11)+palm(ax,453,11)
  }
 }
 // Courtyards between the two parallel passages
 const courts=[['1',204,303,250,L('الديناصور','Long'),L('الطويل','dinosaur')],['2',345,453,399,L('الديناصور','Spiny'),L('ذو الأشواك','dinosaur')],['3',604,715,682,L('ساحة','CS'),L('الحاسب','court')],['4',759,853,806,L('الساحة','East'),L('الشرقية','court')]]
 for(const [id,x,right,cx,t1,t2] of courts){
  g+=pin(id,box(x,227,right-x,68,id==='3'?room:ink)+text(cx,258,t1,'landmark')+text(cx,274,t2,'landmark'))
  if(id==='3')g+=line('M637 226H657M637 296H657',room,6)
  for(const y of [227,295]){
   for(let j=0;j<5;j++)if(id!=='3'||j!==2)g+=box(x+(right-x)*j/4-1.6,y-1.6,3.2,3.2,'#717271')
   for(const px of [x+13,right-13])g+=palm(px,y===227?240:282,9)
  }
 }
 for(const [x,w] of [[493,16],[547,14]]){
  g+=box(x,227,w,68,ink)
 }
 for(const [code,cx] of [['D1',181],['L1',324],['D2',474],['D3',582],['L2',737],['D4',875]]){
  let icon=box(cx-19,227,38,68)
  const lift=code.startsWith('L')
  for(let j=0;j<(lift?4:8);j++)icon+=box(cx-10,234+j*4,20,2,stone)
  if(lift)icon+=line(`M${cx-5} 269v-15l-4 4m4-4 4 4m6-4v15l4-4m-4 4-4-4`,'#adada7',1.4)
  icon+=text(cx,284,code,'number')
  g+=pin(code,icon)
 }
 for(const [code,x,w] of [['Q1',547,171],['Q2',756,152]]){
  const focus=zone===code
  g+=pin(code,box(x,328,w,100,focus?'#343a42':room)+text(x+w/2,350,code,'number'))
  labGroups[code].forEach((num,i)=>{
   const left=x+i*w/3
   g+=`<g role="button" tabindex="0" class="pin" data-lab="${num}" aria-label="${labName(num)} · ${displayDigits(code)}" aria-pressed="${(num===lab||num===startLab)}">${box(left+1,359,w/3-2,66,(num===lab||num===startLab)?'#414953':stone,'none')}${text(left+w/6,386,L('مختبر','LAB'),'minor')}${text(left+w/6,408,num,'number')}</g>`
  })
 }
 // Short labels retain the provisional Q2 lab group pending its survey.
 for(const [code,x,y,w,label] of [
  ['ADM',222,373,158,L('إدارة الكلية','Administration')],
  ['MAT',426,373,156,L('قسم الرياضيات','Mathematics')],
  ['GEO',426,146,155,L('مختبرات علوم الأرض','Earth Science labs')],
  ['CS',793,146,72,L('الحاسب','CS')],
  ['STAT',869,146,74,L('الإحصاء','Statistics')],
  ['GL',781,343,48,L('زجاج','Glass')],
  ['PHY',882,343,49,L('فيزياء','Physics')]
 ]){
  g+=pin(code,box(x-w/2,y-14,w,28,'transparent','none')+text(x,y+4,label,'field-label'))
 }
 g+=line('M831 95V193M764 194h18M835 194h18M770 328h18M849 328h18M305 362v18M343 362v18',wall,3)
 for(const p of pins.filter(p=>p.type==='door')){
  const [x,y]=planPoints[p.node]
  const top=p.code[0]==='N',bottom=p.code[0]==='S'
  const tx=top||bottom?x:p.code.startsWith('E')?940:p.code==='W'?64:143
  const ty=top?70:bottom?454:p.code==='W1'?245:p.code==='W2'?279:y
  g+=pin(p.code,box(tx-19,ty-15,38,30,'transparent','none')+text(tx,ty+5,p.code,'number')+
   (top||bottom?box(x-10,y-3,20,6,ink):box(x-3,y-9,6,18,ink))+
   (top||bottom?box(tx-52,ty-36,104,72,'transparent','none'):p.code==='W'?box(tx-36,ty-42,72,84,'transparent','none'):''))
 }
 g+=line('M121 216h5v-6h5v-6h5','#a7a7a2',1.5)+text(64,241,L('درجة','Step'),'minor')
 if(route){
  const points=route.nodes.map(k=>planPoints[k].join(',')).join(' ')
  g+='<g id="routeOverlay" pointer-events="none"><polyline id="routeLine" points="'+points+'"/><g id="routeLegs"></g><g id="routeArrows"></g><g id="stepMarker" display="none"><g class="routeSymbol"><circle r="11" fill="#a6d4ff" opacity=".24"/><circle r="6" fill="#101216" stroke="#a6d4ff" stroke-width="2"/><circle r="3.5" fill="#a6d4ff"/></g></g></g>'
 }
 for(const p of [start,end])if(p){
  const [x,y]=planPoints[p.node]
  const marker=p===end
   ? '<path d="M0 0C-2 -3 -8 -9 -8 -14a8 8 0 1 1 16 0C8 -9 2 -3 0 0Z" fill="#a6d4ff" stroke="#101216" stroke-width="1.6"/>'+dot(0,-14,3,ink)
   : dot(0,0,7,ink)+dot(0,0,5.5,'#eceae4')+dot(0,0,2.7,ink)
  g+='<g pointer-events="none" transform="translate('+x+' '+y+')"><g class="routeSymbol">'+marker+'</g></g>'
 }
 return g
}
