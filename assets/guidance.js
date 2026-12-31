let trip=null, state, notice=''
function place(key){
 const [level,k]=key.split(':')
 const names={
   parking:L('المواقف','parking'),south:L('بوابة الجنوب','south gate'),west:L('المدخل الغربي','west entrance'),
   stairs:L('الدرج الغربي','west stairs'),lift:L('المصعد الشرقي','east lift')
 }
 if(!k)return names[key]||roomLabel(key)
 if(names[k])return names[k]
 const labels=[L('زاوية الدرج','stair corner'),'A-#01','A-#02','A-#03',L('زاوية المصعد','lift corner'),'A-#04',
   L('طرف رواق الفسيفساء','mosaic corner'),'A-#05',L('رواق البوابة','gate arcade'),'A-#06',
   L('طرف رواق النخيل','palm corner'),L('رواق النخيل','palm arcade'),'LAB-#01']
 return roomLabel(labels[k].replace('#',Number(level)+1))
}
function cue(prev,a,b,edge){
 const k=Navigation.turn(prev,a,b)
 if(k==='transfer')return place(a)+' → '+(building.points.get(b).floor?L('الأول','First'):L('الأرضي','Ground'))
 const verb={north:L('شمالاً','North'),east:L('شرقاً','East'),south:L('جنوباً','South'),west:L('غرباً','West'),
 straight:L('تابع','Continue'),left:L('يساراً','Turn left'),right:L('يميناً','Turn right'),back:L('ارجع','Turn back')}[k]
 const door=/^(A|LAB)-/.test(b)
 const landmark = b==='0:8' ? L('رواق البوابة مقابل النافورة','gate arcade facing the fountain') :
   b.endsWith(':5') ? L('رواق الفسيفساء عند ','mosaic arcade by ')+place(b) :
   b.endsWith(':9') ? L('رواق البوابة عند ','gate arcade by ')+place(b) : place(b)
 const label=door?L('باب ','door ')+roomLabel(b):landmark
 return verb+' · '+edge.horizontal/10+' m · '+label
}
function resetTrip(){trip=null;notice='';f=building.points.get(origin).floor;on=true;draw()}
function walk(to){
 locator.cancel()
 if(!trip)trip=Navigation.create(origin,room(n))
 if(to){
   const next=trip.move(to)
   navigationPulse(next.arrived)
   notice=next.changed?'reroute':''
 }
 f=building.points.get(trip.update().here).floor
 on=true
 setSheet('medium')
 $('panel').scrollTop=0
 draw()
}
function guidance(){
 const {here,prev,path,choices,arrived,eta}=state
 const next=path?.nodes[1]
 const steps=path?.links.map((e,j)=>cue(j?path.nodes[j-1]:prev,path.nodes[j],path.nodes[j+1],e))||[]
 const alert=!path?L('لا يوجد طريق متاح بهذه الخيارات','No route with these settings'):
   arrived?L('وصلت إلى باب ','Arrived at door ')+roomLabel(room(n)):notice==='reroute'?L('أعدنا حساب الطريق من موقعك','Rerouted from here'):notice==='update'?L('تحدّث المسار','Route updated'):''
 $('status').textContent=alert
 $('eta').textContent=eta===null?'—':displayDigits(Math.floor(eta/60)+':'+String(eta%60).padStart(2,'0'))
 $('timeLabel').textContent=L('وقت تقديري · د:ث','Estimate · min:sec')
 $('instruction').textContent=steps[0]||''
 const upcoming=steps[1]||(steps.length===1?L('الوصول إلى باب ','Arrive at door ')+roomLabel(room(n)):'')
 $('nextCue').textContent=trip&&upcoming?displayDigits(L('بعدها · ','Next · ')+upcoming.replace(' m · ',L(' م · ',' m · '))):''
 $('position').textContent=(trip?L('موقعك الافتراضي · ','Virtual position · '):L('البداية · ','From · '))+place(here)
 $('from').textContent=trip?L('إعادة البدء من','Restart from'):L('نقطة البداية','Start from')
 $('action').textContent=arrived?L('إعادة الرحلة','Restart'):trip?L('الخطوة التالية','Next step'):L('ابدأ الرحلة','Start walk')
 $('action').disabled=!path
 $('action').onclick=()=>arrived?resetTrip():walk(trip?next:null)
 $('other').hidden=!trip||arrived||!path
 $('other').innerHTML='<option value="">'+L('اختر اتجاهاً آخر','Take another turn')+'</option>'
 for(const {to,edge} of choices)if(to!==next)$('other').add(new Option(cue(prev,here,to,edge),to))
 $('other').disabled=$('other').options.length===1
 $('other').onchange=()=>{if($('other').value)walk($('other').value)}
 $('restart').hidden=!trip||arrived
 $('restart').textContent=L('إعادة','Reset')
 $('restart').onclick=resetTrip
 $('steps').innerHTML=steps.map((t,j)=>'<li><span>'+displayDigits(String(j+1).padStart(2,'0'))+'</span>'+t+'</li>').join('')
 $('pathLabel').hidden=!steps.length
 $('panel').classList.toggle('walking',!!trip)
 $('note').textContent=L('تقدير تجريبي بسرعة ١٫٢ م/ث، مع ١٨ ثانية للدرج أو ٢٥ للمصعد.','Estimate at 1.2 m/s plus 18 s for stairs or 25 s for the lift.')
}
