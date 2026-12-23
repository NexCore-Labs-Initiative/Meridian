// MAB sign reader: segment a single line, then match each glyph to the
// bundled typeface. No network, barcode, file name or location metadata.
const SignReader = (() => {
  const W=560,H=160
  const codes=[...building.points.keys()].filter(k=>/^(A|LAB)-\d{3}$/.test(k))
  function canvas(w=W,h=H){
    const c=document.createElement('canvas')
    c.width=w;c.height=h
    return c.getContext('2d',{willReadFrequently:true})
  }
  async function plate(code){
    await document.fonts.load('80px "IBM Plex Mono"')
    const ctx=canvas()
    ctx.fillStyle='#eceae4';ctx.fillRect(0,0,W,H)
    ctx.fillStyle='#0c0d10';ctx.textAlign='center'
    ctx.font='106px "IBM Plex Mono"'
    ctx.fillText(code,W/2,118)
    return ctx.canvas
  }
  function glyphs(ctx){
    const {width:w,height:h}=ctx.canvas
    const pixels=ctx.getImageData(0,0,w,h).data
    const lum=new Uint8Array(w*h),hist=new Uint32Array(256)
    let sum=0
    for(let i=0;i<lum.length;i++){
      const v=(pixels[4*i]+2*pixels[4*i+1]+pixels[4*i+2])>>2
      lum[i]=v;hist[v]++;sum+=v
    }
    // Otsu split adapts to variations in light on the sign.
    let total=0,num=0,best=0,cut=0
    for(let v=0;v<255;v++){
      total+=hist[v]*v;num+=hist[v]
      if(!num||num===lum.length)continue
      const diff=total/num-(sum-total)/(lum.length-num)
      const score=num*(lum.length-num)*diff*diff
      if(score>best){best=score;cut=v}
    }
    if(best<100*lum.length**2)return []
    const stack=new Int32Array(w*h),out=[]
    const mask=lum.map(v=>v<=cut?1:0)
    function visit(k){if(mask[k]){mask[k]=0;stack[end++]=k}}
    let end
    for(let i=0;i<mask.length;i++){
      if(!mask[i])continue
      let x0=w,x1=0,y0=h,y1=0
      end=0;visit(i)
      for(let j=0;j<end;j++){
        const k=stack[j],x=k%w,y=Math.floor(k/w)
        x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1)
        if(x)visit(k-1)
        if(x<w-1)visit(k+1)
        if(y)visit(k-w)
        if(y<h-1)visit(k+w)
      }
      const width=x1-x0+1,height=y1-y0+1
      if(end<25||width<6||height<3||!x0||!y0||x1===w-1||y1===h-1)continue
      const bits=[]
      for(let j=0;j<32;j++)for(let k=0;k<24;k++){
        const x=x0+Math.floor((k+.5)*width/24),y=y0+Math.floor((j+.5)*height/32)
        bits.push(lum[y*w+x]<=cut?1:0)
      }
      out.push({x:(x0+x1)/2,y:(y0+y1)/2,width,height,bits})
    }
    return out.sort((a,b)=>a.x-b.x)
  }
  let templates
  async function read(source){
    if(!templates){
      const chars='LAB0123456789'
      templates=await Promise.all([...chars].map(async char=>{
        const plateCanvas=await plate(char)
        return {char,...glyphs(plateCanvas.getContext('2d'))[0]}
      }))
    }
    const w=source.videoWidth||source.naturalWidth||source.width
    const h=source.videoHeight||source.naturalHeight||source.height
    if(!w||!h)return null
    const scale=Math.max(W/w,H/h)
    const ctx=canvas()
    ctx.drawImage(source,(W-w*scale)/2,(H-h*scale)/2,w*scale,h*scale)
    const parts=glyphs(ctx)
    const letters=parts.filter(g=>g.height>=24&&g.height<145&&g.width<110)
    if(![4,6].includes(letters.length))return null
    const first=letters[0],last=letters.at(-1)
    const angle=Math.atan2(last.y-first.y,last.x-first.x)
    if(Math.abs(angle)>.22)return null
    if(Math.abs(angle)>.015){
      const rotated=canvas()
      rotated.fillStyle='white';rotated.fillRect(0,0,W,H)
      rotated.translate(W/2,H/2);rotated.rotate(-angle);rotated.drawImage(ctx.canvas,-W/2,-H/2)
      return decode(glyphs(rotated))
    }
    return decode(parts)
  }
  function decode(parts){
    const chars=parts.filter(g=>g.height>=24&&g.height<145&&g.width<110)
    if(![4,6].includes(chars.length))return null
    const h=chars[0].height
    let text=''
    for(const g of chars){
      if(Math.abs(g.y-chars[0].y)>h*.24||Math.abs(g.height-h)>h*.28)return null
      const scores=templates.map(t=>{
        let diff=0
        for(let j=0;j<g.bits.length;j++)diff+=g.bits[j]^t.bits[j]
        return {char:t.char,error:diff/g.bits.length+Math.abs(g.width/g.height-t.width/t.height)*.18}
      }).sort((a,b)=>a.error-b.error)
      if(scores[0].error>.19||scores[1].error-scores[0].error<.025)return null
      text+=scores[0].char
    }
    const code=text.slice(0,-3)+'-'+text.slice(-3)
    return codes.includes(code)?code:null
  }
  return {codes,plate,read}
})()
