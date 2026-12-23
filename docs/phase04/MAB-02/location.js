// Only map an accurate fix inside one verified outdoor arrival zone.
// Never infer a floor from a phone's latitude and longitude.
function matchOrigin(fix, zones) {
  const {latitude, longitude, accuracy} = fix
  const valid = (lat, lon) => Number.isFinite(lat) && Math.abs(lat)<=90 &&
    Number.isFinite(lon) && Math.abs(lon)<=180
  if (!valid(latitude,longitude) || !Number.isFinite(accuracy) || accuracy<=0 || accuracy>20) return null
  const rad = Math.PI/180
  const matches = zones.filter(z=>{
    if (!valid(z.latitude,z.longitude) || !Number.isFinite(z.radius) || z.radius<=0 || z.radius>50) return false
    const dy = (z.latitude-latitude)*rad
    const dx = (z.longitude-longitude)*rad
    const a = Math.sin(dy/2)**2 + Math.cos(latitude*rad)*Math.cos(z.latitude*rad)*Math.sin(dx/2)**2
    return 12742000*Math.asin(Math.sqrt(Math.min(1,a))) + accuracy <= z.radius
  })
  return matches.length===1 ? matches[0].node : null
}

function locationControl(zones) {
  const verified=zones.filter(z=>z.verified===true && building.starts.includes(z.node))
  let epoch=0, mode=verified.length?'ready':'demo'
  const button=$('locate')
  function render(){
    const messages={
      demo:L('مبنى افتراضي. عند تغيير الوجهة تبدأ من موقعك في الجولة.','Virtual building. New routes start where you are in the walk.'),
      ready:L('تُستخدم قراءة واحدة لتحديد مدخل قريب.','One location check can identify a nearby entrance.'),
      pending:L('جارٍ تحديد موقعك…','Checking your location…'),
      denied:L('لم يُسمح بالموقع. اختر البداية يدوياً.','Location denied. Choose a start manually.'),
      unavailable:L('تعذّر تحديد الموقع. اختر البداية يدوياً.','Location unavailable. Choose a start manually.'),
      uncertain:L('تعذّر تحديد مدخل موثوق. اختر البداية يدوياً.','No reliable entrance match. Choose a start manually.'),
      matched:L('تم تحديد نقطة البداية من موقعك.','Starting point matched to your location.')
    }
    button.hidden=!verified.length
    button.disabled=mode==='pending'
    button.textContent=L('استخدم موقعي','Use my location')
    $('locationNote').textContent=messages[mode]
  }
  function cancel(){
    epoch++
    mode=verified.length?'ready':'demo'
    render()
  }
  function request(){
    if (!verified.length) return
    const token=++epoch
    function finish(result){
      if(token!==epoch)return
      mode=result
      render()
    }
    if(!window.isSecureContext || !navigator.geolocation)return finish('unavailable')
    finish('pending')
    try {
      navigator.geolocation.getCurrentPosition(pos=>{
        if(token!==epoch)return
        const node=matchOrigin(pos.coords,verified)
        if(!node)return finish('uncertain')
        S.value=String(building.starts.indexOf(node))
        resetTrip()
        finish('matched')
      },err=>finish(err.code===1?'denied':'unavailable'),
      {enableHighAccuracy:true,timeout:8000,maximumAge:0})
    }catch{finish('unavailable')}
  }
  button.onclick=request
  async function auto(){
    if(!verified.length || !navigator.permissions)return
    const token=epoch
    try{
      const permission=await navigator.permissions.query({name:'geolocation'})
      if(token===epoch && permission.state==='granted')request()
    }catch{ /* The manual button still works without the Permissions API. */ }
  }
  return {render,auto,cancel}
}
if(typeof module!=='undefined')module.exports=matchOrigin
