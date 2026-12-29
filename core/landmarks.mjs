// Ground-floor observations. Keys refer to walkable approaches, not exhibit coordinates.
// Sides are relative to the incoming leg, never to the screen or phone compass.
const names={
  m1:['الديناصور طويل الرقبة','the long-necked dinosaur'],
  m2:['الديناصور ذو الأشواك','the spiny dinosaur'],
  liftWest:['المصعد الغربي واللوحة الإرشادية','the west lift and directory'],
  liftEast:['المصعد الشرقي واللوحة المقابلة له','the east lift and opposite directory'],
  court:['ساحة علوم الحاسب','the Computer Science courtyard'],
  eastCourt:['الساحة الشرقية ذات المقاعد الزرقاء','the east courtyard with blue benches'],
  s5:['الدرج خلف الشجرة','the stairs behind the tree'],
  admin:['إدارة الكلية','College Administration'],
  math:['قسم الرياضيات','Mathematics'],
  glass:['ورشة الزجاج','the glass workshop'],
  physics:['مختبرات الفيزياء','the physics labs'],
  csDoor:['قسم علوم الحاسب','Computer Science'],
  t2:['قسم الإحصاء','Statistics'],
  b:['مختبرات علوم الأرض','the Earth Science labs']
}
const actions={
  straight:['واصل السير','Continue straight'],
  left:['انعطف يسارًا','Turn left'],
  right:['انعطف يمينًا','Turn right']
}
const sideWords={left:['على يسارك','on your left'],right:['على يمينك','on your right']}

// For each through passage: previous node, next node, left and right landmarks.
// Reverse the pair only for the opposite approach along the same axis.
const views={
  hall:['S1','s1','admin','math'],
  liftWest:['s1','a','m1','m2'],
  m1:['l','s1','m1'],
  m2:['s1','s2','m2'],
  m3:['q1','s4','court'],
  csNorth:['d','e',null,'court'],
  eastCourt:['glass','q2','eastCourt'],
  glass:['s4','eastCourt',null,'glass'],
  physics:['q2','s5',null,'physics'],
  csDoor:['e','t2','csDoor'],
  t2:['csDoor','E1','t2']
}

export function scienceLandmark(from,node,to,action){
  if(!from||!to||!Object.hasOwn(actions,action))return null
  const [a,b,left,right]=Object.hasOwn(views,node)?views[node]:[]
  const sides=from===a&&to===b?[left,right]:from===b&&to===a?[right,left]:[]
  const references=sides.flatMap((id,i)=>id?[{id,side:i?'right':'left'}]:[])
  const gate=node==='m3'||node==='csNorth'
  const department=node==='hall' && (to==='math'||to==='admin')
  const anchor=department?to:gate?'court':node
  if(!references.length&&!Object.hasOwn(names,anchor))return null
  const crossing=node==='court'||(gate&&to==='court')
  function phrase(lang){
    const verb=actions[action][lang]
    if(department)return verb+(lang?' toward ':' باتجاه ')+names[anchor][lang]
    if(crossing)return verb+(lang?' through ':' عبر ')+names.court[lang]
    if(references.length){
      const details=references.map(({id,side})=>names[id][lang]+' '+sideWords[side][lang])
      const prefix=node==='liftWest'?(lang?' past the west lift':' عند المصعد الغربي'):''
      return verb+prefix+(lang?'. Look for ':'، ')+details.join(lang?' and ':' و')
    }
    return verb+(lang?' by ':' عند ')+names[anchor][lang]
  }
  return {node,action,references:references.length?references:[{id:anchor,side:null}],
    ar:phrase(0),en:phrase(1)}
}
