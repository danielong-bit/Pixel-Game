// Yinwu's repeatable material library. The little irregularities are in texture
// space, not screen space, so masonry remains fixed to the world as you walk.
// No network, DOM, baked scene images or random global state are required.
const SCALE = {
  paving:[414,401], roof:[224,112], plaster:[180,144], brick:[220,132],
  timber:[64,96], darkWood:[64,96], lacquer:[64,96], paper:[48,56],
  lantern:[48,64], water:[384,192], foliage:[84,42], plank:[112,128], stone:[123,118]
}
const WOOD = new Set(['timber','darkWood','lacquer','plank'])
const clamp = x => Math.min(255, Math.max(0, Math.round(x)))
const frac = x => x - Math.floor(x)
const mod = (x,n) => (x % n + n) % n
const sq = x => x*x
const tau = 2*Math.PI
function hash(x,y,s=0) {
  let h = Math.imul(x,0x2c1b3c6d)^Math.imul(y,0x297a2d39)^Math.imul(s,0x165667b1)
  h = Math.imul(h^(h>>>15),0x7feb352d)
  h = Math.imul(h^(h>>>12),0x846ca68b)
  return ((h^(h>>>16))>>>0) / 4294967296
}
// Smooth periodic noise. Frequencies are integers, including for grain across seams.
function noise(u,v,w,h,s) {
  const x=u*w,y=v*h,i=Math.floor(x),j=Math.floor(y)
  const a=frac(x), b=frac(y), tx=a*a*(3-2*a), ty=b*b*(3-2*b)
  const x0=mod(i,w),y0=mod(j,h),x1=(x0+1)%w,y1=(y0+1)%h
  return (hash(x0,y0,s)*(1-tx)+hash(x1,y0,s)*tx)*(1-ty)
       + (hash(x0,y1,s)*(1-tx)+hash(x1,y1,s)*tx)*ty - .5
}

// Each painter returns sRGB, micro-relief height, perceptual roughness (0..1).
// Repeating UV tile, but no repeated rectangular stencil: dams rock, lengths
// vary for each course and the grout line approaches and leaves the next seam.
function masonry(u,v,n,f,grain,brick) {
  const columns=brick?12:15, rows=brick?11:12
  const a=(brick?v:u)*columns+n*.29+f*.115
  let ic=Math.floor(a)
  const w=(i)=>.36*(hash(mod(i,columns),2,91)-.5)
  if(frac(a)<w(ic))ic--
  if(a>=ic+1+w(ic+1))ic++
  const i=mod(ic,columns), a0=ic+w(ic), a1=ic+1+w(ic+1)
  const da=Math.min(a-a0,a1-a)*(brick?10:24)
  const tilt=.072*Math.sin(v*tau*4+hash(i,0,43)*tau)
  const b=(brick?u:v)*rows+hash(i,17,39)*.92 + f*.11 + n*.08+tilt
  let jc=Math.floor(b)
  const L=(j)=>(brick ? .24 : .68)*(hash(i,mod(j,rows),73)-.5)
  if(frac(b)<L(jc))jc--
  if(b>=jc+1+L(jc+1))jc++
  const j=mod(jc,rows), b0=jc+L(jc), b1=jc+1+L(jc+1)
  const db=Math.min(b-b0,b1-b)*(brick?19:28)
  const A=(a-a0)/(a1-a0),B=(b-b0)/(b1-b0)
  const salt=hash(i,j,23), cold=hash(i,j,31)-.5
  const cut=hash(i,j,12)
  const corner=Math.max(0,2.9+cut*2.1-da-db)
  const d=Math.min(da,db)-corner*.33+grain*.27
  const crystals=noise(u+n*.041,v+f*.058,76,61,33)
  const lamina=grain*10 + crystals*27+n*26+f*20
  const lichen=Math.max(0,-n*1.3-f*.84)*(d<2.8?1:.45)
  const mortar=brick?1.05:.88
  if(d<mortar) {
    const m=(brick?63:53)+lamina*.68
    return [m,m+6+lichen*16,m+8-lichen*8,-.36+crystals*.12,.92]
  }
  const bevel=Math.max(0,1-(d-mortar)/1.75)
  const flake=Math.abs(Math.sin((A*25-B*17)+f*4.0+cut*2.4))
  const exposed=flake>.94 && crystals>.31 ? 10 : 0
  const crack=cut<.30 && (A*.7+B*.55)>cut && d<8.0 &&
    Math.abs((cut<.12?1-B:B)*10-A*(7.2+cut*12)-f*.61-.92)<.12
  const sand=(salt-.5)*(brick?22:20)+lamina-bevel*6+exposed-(crack?15:0)
  const z=-.06+.44*(1-bevel)+salt*.20+crystals*.30+f*.22+(crack?-.31:0)
  if(brick) return [108+sand,83+sand+lichen*6,72+sand+lichen,z,.92+f*.11]
  const dusty=5*Math.max(0,f*2.3-n*2)
  const patina=(crystals<-.12?lichen*12:lichen*4)
  return [95+sand-cold*10+dusty,106+sand+patina,114+sand+cold*11-patina*.9,z,.56+n*.41+f*.22+bevel*.3]
}
// Small hand-coloured blocks, painted in groups so changes in hue travel
// across joints. Keep relief almost flat: the key light is still 3D, but
// narrow bright bevels and black mortar must not outline every single slab.
const soften = (lo,hi,x) => {
  const t = Math.max(0,Math.min(1,(x-lo)/(hi-lo)));
  return t*t*(3-2*t);
};
function paintedPaving(u,v,n,f) {
  const cols=21, rows=11;
  const ix=u*cols+n*.16+f*.14+noise(u,v,7,9,313)*.16;
  const i=Math.floor(ix), col=mod(i,cols), dx=frac(ix);
  const iy=v*rows+hash(col,4,522)*.94+n*.18+f*.11;
  const course=k=>(hash(col,mod(k,rows),728)-.5)*.53;
  let j=Math.floor(iy);
  if(iy<j+course(j))j--;
  else if(iy>=j+1+course(j+1))j++;
  const bottom=j+course(j), top=j+1+course(j+1);
  const row=mod(j,rows), dy=(iy-bottom)/(top-bottom);
  const dye=(hash(col,row,83)-.5)*.13;
  const eY=Math.min(iy-bottom,top-iy)*1.25;
  const eX=Math.min(dx,1-dx)+dye*.3;
  const corner=Math.max(0,.13-eX-eY)*.53;
  const edge=Math.min(eX,eY)-corner;
  const value=hash(col,row,92)-.5, mineral=hash(col,row,132)-.5;
  const x=Math.floor(u*131)/131, y=Math.floor(v*137)/137;
  // Quantized soft pigment dabs instead of sensor-like grain or a hard normal.
  const dab=noise(x+f*.023,y+n*.014,139,87,843);
  const stroke=noise(x-n*.011,y+f*.027,55,92,41);
  const broad=noise(u,v,9,4,87);
  const cloud=n*14+broad*17+f*6;
  const wash=value*11+cloud+Math.round((stroke*10+dab*7)/2)*2;
  // Some edges go quiet beneath damp dirt; no continuous black grid.
  const colorCarry=.59+.35*soften(-.25,.28,stroke+n*.35);
  const ink=(1-soften(.010,.063,edge))*(16.2*colorCarry);
  const rim=soften(.028,.080,dy)*(1-soften(.095,.17,dy))*
            soften(-.09,.22,stroke+mineral*.44)*2.8;
  const algae=soften(.10,.40,-f-n*.5)*2.7;
  // Broken pigment, not a stronger normal map. Keep most joints quiet.
  const age=hash(col,row,172);
  const fleck=noise(x+f*.022,y-n*.013,73,79,77);
  const bite=soften(.045,.088,edge)*(1-soften(.12,.19,edge));
  const moss=bite*soften(.56,.81,age)*soften(-.18,.21,stroke+fleck*.55-n*.31);
  const seam=Math.min(dx,1-dx), west=dy-hash(col,row,617)*.56-.14;
  const chip=bite*soften(.59,.91,1-age)*
    (1-soften(.064,.110,Math.abs(west+seam*.79+fleck*.082)))*
    soften(-.28,-.03,dab-stroke*.41);
  const a=wash-ink+rim+chip*4.4;
  return [94+a-mineral*4.6-moss*1.4,105+a+algae+moss*6,116+a+mineral*4.4-algae*.46-moss*4,
    stroke*.09+n*.055+ink*-.004, .90+n*.055+f*.045];
}

function stone(u,v,n,f,grain){
  // Solid dressed stone (stairs & carved supports), not miniature paving.
  const crystal=noise(u,v,51,48,61), scale=noise(u,v,13,16,66)
  const mineral=(crystal>.32?17:crystal<-.32?-13:0)+grain*15+scale*13
  const weather=n*31+f*18
  const moss=Math.max(0,-n*.9-f*.7+scale*.8-.24)*31
  const q=mineral+weather
  return [105+q,111+q+moss,110+q-moss*.6,crystal*.36+scale*.18+f*.26,.89]
}
function roof(u,v,n,f,grain) {
  // Low-contrast Jiangnan clay tiles. Paint thin parallel strokes and
  // overlapping lips, not contrasting squares. Soft clay remains readable
  // by day, while long cool rows follow the slope under rain.
  const x=u*29+n*.055+f*.042;
  const col=mod(Math.floor(x),29), a=frac(x);
  const bowed=.16*Math.cos(6.283*(a-.40));
  const y=v*14+bowed+hash(col,3,43)*.26+f*.085;
  const row=mod(Math.floor(y),14), b=frac(y);
  const age=hash(col,row,183);
  const ridge=Math.max(0,1-((a-.38)/(.24+age*.029))**2);
  const gutter=soften(.60,.93,a)*(1-soften(.95,.998,a));
  const lip=soften(.019,.045,b)*(1-soften(.106,.17,b));
  const edge=soften(.85,.98,b);
  const flecks=noise(u+f*.04,v,91,61,76);
  const glaze=soften(.13,.36,age*.2+flecks*.8+n*.22);
  const patina=soften(.10,.34,-f*.56-n*.9+flecks*.2)*(4+flecks*7);
  const chalk=3.2*ridge+6.7*lip-3*gutter-edge*3.1+3.5*glaze;
  const wear=n*13+f*10+grain*4+(age-.5)*6;
  const tone=chalk+wear;
  return [51+tone+patina*.49,58+tone+patina,66+tone-patina*.31,
    .47*ridge+.08*lip-.11*edge+f*.11,.83-ridge*.03+n*.12];
}
function foliage(u,v,n,f,grain) {
  // Clumps of short, overlapping leaves; preserve crisp, dappled edges.
  const brush=noise(u+f*.015,v+n*.03,29,17,74)
  const value=n*.7+f*.58+brush*.66+grain*.16
  const k=(value<-.19?-63:value<-.04?-41:value<.13?-11:8)+grain*16
  const gold=value>.23?15:0
  return [216+k*1.3+gold,225+k,205+k-gold,.72*brush+.32*f+.07*grain,.9]
}
function plaster(u,v,n,f,grain) {
  const streak=noise(u+.02*n,v,44,2,51), scale=noise(u,v,37,34,91)
  const damp=Math.max(0,-n*.92-f*.61+streak*.86)
  const peel=f+scale*.46-n*.55>.27
  const chalk=grain*8+n*23+f*13-damp*43 + (peel?9:0)
  return [152+chalk,145+chalk+damp*6,130+chalk+damp*15,grain*.14+f*.22+(peel?.21:0),.92]
}
function wood(u,v,n,f,grain) {
  const knot=noise(u,v,4,3,44)
  const ring=u*15+.88*knot+.34*f
  const fibre=Math.abs(Math.sin(tau*ring))
  const saw=hash(Math.floor(u*96),4,31)
  const worn=Math.max(0,n*.38+f*.67+knot*.48)
  const k=grain*8+n*20+f*10+11*fibre+saw*8-(fibre<.16?11:0)
  return [97+k+worn*10,75+k*.98+worn*16,62+k*.91+worn*21,
    .23*fibre+.18*saw+grain*.09,.80+.12*f]
}
function plank(u,v,n,f,grain){
  const [r,g,b,z,rough]=wood(u,v,n,f,grain)
  const p=frac(u*7+n*.025)
  const seam=Math.min(p,1-p)<.032
  const k=(hash(mod(Math.floor(u*7),7),1,81)-.5)*11-(seam?31:0)
  return [r+10+k,g+8+k,b+8+k,z-(seam?.38:0),rough]
}
function lantern(u,v,n,f,grain) {
  const rib=Math.abs(Math.sin(8*Math.PI*u)), band=frac(v*12)<.17
  const light=ringGlow(v)*.72+rib*.23+n*.12+grain*.06
  return [158+light*88-(band?17:0),42+light*77,27+light*38,rib*.28+(band?-.12:0),.86]
}
function ringGlow(v) { return 1-Math.abs(2*v-1)**2 }
function paper(u,v,n,f,grain) {
  const k=n*24+grain*13+f*12
  return [230+k,199+k,155+k,grain*.08,.94]
}
function water(u,v,n,f,grain) {
  const wave=Math.sin(tau*(v*12+n*.46+f*.20))
  const flow=noise(u+.03*f,v+.04*n,8,40,62)
  const crest=(flow>.27 && wave>.68)?11:0
  const k=f*11+wave*4+n*8+flow*25+grain*4+crest
  return [39+k*.86,67+k,68+k*1.13,flow*.29+wave*.09+f*.13,.34+.15*n-.004*crest]
}

function configure(T,tex,color) {
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.NearestFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true
  tex.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace
  tex.needsUpdate=true
  return tex
}
function tile(T,name,w,h,paint) {
  const albedo=new Uint8Array(w*h*4), normal=new Uint8Array(w*h*4)
  const height=new Float32Array(w*h)
  // Only the polished paving and moving water need a separate roughness sampler.
  const rough=(name==='paving'||name==='water')?new Uint8Array(w*h*4):null
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const p=y*w+x, i=p*4, u=(x+.5)/w, v=(y+.5)/h
    const n=noise(u,v,5,5,31), f=noise(u,v,21,19,11), grain=hash(x,y,79)-.5
    const [r,g,b,z,k]=paint(u,v,n,f,grain)
    albedo[i]=clamp(r);albedo[i+1]=clamp(g);albedo[i+2]=clamp(b);albedo[i+3]=255
    height[p]=z
    if(rough) {rough[i+1]=clamp(k*255);rough[i+3]=255}
  }
  // Periodic central differences; no dark borders at repeat boundaries.
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const i=4*(y*w+x)
    const dx=(height[y*w+(x+w-1)%w]-height[y*w+(x+1)%w])*.5
    const dy=(height[((y+h-1)%h)*w+x]-height[((y+1)%h)*w+x])*.5
    const scale=127/Math.hypot(dx,dy,1)
    normal[i]=clamp(128+scale*dx); normal[i+1]=clamp(128+scale*dy)
    normal[i+2]=clamp(128+scale); normal[i+3]=255
  }
  const map=(pixels,kind)=>{
    const tex=configure(T,new T.DataTexture(pixels,w,h),kind==='color')
    if(kind==='color'&&name!=='water')tex.minFilter=T.NearestMipmapLinearFilter
    tex.name='yinwu/'+name+'/'+kind
    return tex
  }
  return {map:map(albedo,'color'),normalMap:map(normal,'normal'),roughnessMap:rough?map(rough,'roughness'):null}
}

const size = key => Object.hasOwn(SCALE,key) ? [...SCALE[key]] : [128,128]
// Apply once to newly created Three PlaneGeometry/BoxGeometry before merging.
function uvPlane(geo,width,depth,key='paving') {
  const uv=geo.attributes.uv, [u,v]=size(key)
  if(!uv)return geo
  for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*width/u,uv.getY(i)*depth/v)
  uv.needsUpdate=true
  return geo
}
function uvBox(geo,width,height,depth,key='timber') {
  const {uv,normal}=geo.attributes, [u,v]=size(key)
  if(!uv||!normal)return geo
  for(let i=0;i<uv.count;i++) {
    const w=Math.abs(normal.getX(i))>.5?depth:width
    const h=Math.abs(normal.getY(i))>.5?depth:height
    const x=uv.getX(i),y=uv.getY(i)
    if(WOOD.has(key)&&w>h)uv.setXY(i,(1-y)*h/u,x*w/v)
    else uv.setXY(i,x*w/u,y*h/v)
  }
  uv.needsUpdate=true
  return geo
}

export function createMaterials(T) {
  const woodTile=tile(T,'timber',96,128,wood)
  const tiles={
    paving:tile(T,'paving',304,304,paintedPaving),
    roof:tile(T,'roof',336,176,roof),
    plaster:tile(T,'plaster',180,144,plaster),
    brick:tile(T,'brick',220,144,(u,v,n,f,g)=>masonry(u,v,n,f,g,true)),
    timber:woodTile, darkWood:woodTile, lacquer:woodTile, plank:tile(T,'plank',112,128,plank),
    stone:tile(T,'stone',144,128,stone),
    paper:tile(T,'paper',48,56,paper), lantern:tile(T,'lantern',48,72,lantern),
    water:tile(T,'water',192,96,water), foliage:tile(T,'foliage',128,64,foliage)
  }
  const base={},custom=new Map(),mat={}
  function add(key,color,roughness,metalness=0,extras={}) {
    const maps=tiles[key]||{}
    const m=new T.MeshStandardMaterial({color,roughness,metalness,...maps,...extras})
    m.name='yinwu/'+key
    if(extras.emissive)m.emissiveMap=maps.map
    base[key]={roughness,color}
    mat[key]=m
  }
  add('paving',0xffffff,1)
  add('roof',0xffffff,.83,.015,{side:T.DoubleSide})
  add('plaster',0xffffff,.94)
  add('brick',0xffffff,.88)
  add('timber',0xffffff,.77)
  add('darkWood',0x968b82,.87)
  add('lacquer',0xf58d87,.52)
  add('plank',0xffffff,.86)
  add('stone',0xffffff,.87)
  add('metal',0x687171,.57,.38)
  add('gold',0xc5a07d,.57,.28)
  add('paper',0xffffff,.88,0,{emissive:0xffab5b})
  add('lantern',0xffffff,.81,0,{emissive:0xff8842})
  add('jade',0x6b9185,.47,.045)
  add('foliage',0x536b56,.94)
  add('water',0xffffff,1,.05)
  mat.water.normalScale.setScalar(1.5)
  mat.roof.normalScale.setScalar(.39)
  mat.paving.normalScale.setScalar(.16)
  let phase=-1
  function theme(p) {
    phase=p
    mat.paper.emissiveIntensity=[.065,.68,.33,.015][p]
    mat.lantern.emissiveIntensity=[.08,1.2,1.45,.12][p]
    mat.paper.emissive.setHex([0xffbf80,0xffac5b,0xff7248,0xa5becf][p])
    mat.lantern.emissive.setHex([0xff9f50,0xff8741,0xff5125,0xb56751][p])
    mat.foliage.color.setHex([0x63795a,0x606f5d,0x776d58,0x5c6570][p])
    mat.paving.roughness=[1.11,1.01,.99,1.09][p]*(mat.paving.roughnessMap?1:.91)
    mat.paving.color.setHex(p===0?0xe3ecff:0xffffff)
    mat.roof.color.setHex(p===0?0xe3efff:0xffffff)
    mat.water.color.setHex([0xe3eee8,0xe4ebf2,0xe6c4cf,0xc3d1ed][p])
  }
  function setPhase(value) {
    const p=Math.max(0,Math.min(3,Math.trunc(Number(value)||0)))
    if(p!==phase)theme(p)
  }
  function tick(seconds,p=phase) {
    setPhase(p)
    if(!Number.isFinite(seconds))return
    const {map,normalMap,roughnessMap}=mat.water
    map.offset.set(frac(seconds*.022),frac(seconds*.003))
    if(normalMap)normalMap.offset.set(frac(seconds*.031),frac(seconds*.005))
    if(roughnessMap)roughnessMap.offset.copy(map.offset)
  }
  // Supply a decoded local, seamless albedo tile (e.g. ImageBitmap), optionally
  // accompanied by linear normal / roughness images. Null restores the built-in
  // tile. Never apply relief from old artwork to an unrelated new texture.
  function setTexture(key,image,detail={}) {
    if(!Object.prototype.hasOwnProperty.call(tiles,key))return false
    detail=detail??{}
    const valid=v=>v && (v.isTexture || ((v.naturalWidth??v.width)>0&&(v.naturalHeight??v.height)>0))
    if(image!==null && (!valid(image) || (detail.normal && !valid(detail.normal)) ||
       (detail.roughness && !valid(detail.roughness))))return false
    const take=(img,srgb=false)=>img?configure(T,img.isTexture?img.clone():new T.Texture(img),srgb):null
    const replacement=image===null?tiles[key]:{
      map:take(image,true),normalMap:take(detail.normal),roughnessMap:take(detail.roughness)
    }
    const m=mat[key]
    for(const tex of custom.get(key)||[])tex.dispose()
    if(image===null)custom.delete(key)
    else custom.set(key,Object.values(replacement).filter(Boolean))
    Object.assign(m,replacement)
    if(WOOD.has(key))m.color.setHex(image===null?base[key].color:0xffffff)
    if(key==='paper'||key==='lantern')m.emissiveMap=m.map
    m.roughness=key==='paving'
      ? [1.68,.92,.82,1.24][phase]*(m.roughnessMap?1:.48)
      : m.roughnessMap?1:key==='water' ? .30 : base[key].roughness
    m.needsUpdate=true
    return true
  }
  function dispose() {
    const tex=new Set(Object.values(tiles).flatMap(t=>Object.values(t)))
    for(const maps of custom.values())for(const t of maps)tex.add(t)
    for(const t of tex)if(t)t.dispose()
    for(const key in base)mat[key].dispose()
    custom.clear()
  }
  theme(0)
  for(const [k,value] of Object.entries({size,uvPlane,uvBox,setPhase,tick,setTexture,dispose}))
    Object.defineProperty(mat,k,{value})
  return mat
}
