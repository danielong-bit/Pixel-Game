/**
 * Yinwu: north street, the two riverside residential blocks and the town arches.
 * Dimensions use getStreetZone's map pixels; [east, south, height] below becomes
 * [x, height, z(south)] exactly once. Geometry is static; one batch per material.
 * No town painting, DOM textures fetched from the network, or collision override.
 */
export function addHouses({T, scene, mat, z, registerLamp, tag}) {
  const batches = new Map();
  const group = new T.Group();
  group.name = 'street-houses';
  scene.add(group);
  const sides = [-1, 1];
  const dims = k => mat.size?.(k) || [128, 128];

  // Quad vertices run counter-clockwise from lower left as seen from outside.
  function panel(k,a,b,c,d,uw=1,vh=1,u=0,v=0) {
    let m = batches.get(k);
    if (!m) batches.set(k, m = {pos:[], uv:[], idx:[]});
    const n = m.pos.length/3;
    // Keep cut-stone sills and stairs away from the paving map's mortar seams.
    if(k==='paving' && vh<.1) { u=.014; v=.043; }
    for (const p of [a,b,c,d]) m.pos.push(p[0], p[2], z(p[1]));
    m.uv.push(u,v, u+uw,v, u+uw,v+vh, u,v+vh);
    m.idx.push(n,n+1,n+2,n,n+2,n+3);
  }
  // Boxes omit their hidden bottoms. Keep textured UVs at physical scale.
  function block(k,x,y,w,d,h,b=0) {
    const l=x-w/2,r=x+w/2,n=y-d/2,s=y+d/2,t=b+h, [U,V]=dims(k);
    panel(k,[l,s,b],[r,s,b],[r,s,t],[l,s,t],w/U,h/V);
    panel(k,[r,n,b],[l,n,b],[l,n,t],[r,n,t],w/U,h/V);
    panel(k,[r,s,b],[r,n,b],[r,n,t],[r,s,t],d/U,h/V);
    panel(k,[l,n,b],[l,s,b],[l,s,t],[l,n,t],d/U,h/V);
    panel(k,[l,s,t],[r,s,t],[r,n,t],[l,n,t],w/U,d/V);
  }
  // Turned balusters, lanterns and jars. Each ring is [height, radius].
  function lathe(k,x,y,rings,N=8) {
    for (let i=0;i<N;i++) {
      const v = (j,[h,r])=>[x+Math.sin(j*2*Math.PI/N)*r, y+Math.cos(j*2*Math.PI/N)*r*.82, h];
      for(let j=1;j<rings.length;j++) panel(k,v(i,rings[j-1]),v(i+1,rings[j-1]),v(i+1,rings[j]),v(i,rings[j]),1/N,1/(rings.length-1),i/N,(j-1)/(rings.length-1));
    }
  }
  function lantern(x,y,h,k='lantern',r=13) {
    block('darkWood',x,y-8,4,21,4,h+1.68*r);
    block('gold',x,y,1.8,1.8,r*.64,h+1.08*r);
    lathe(k,x,y,[[-1.08,.6],[-.73,.92],[.1,1],[.78,.92],[1.08,.6]].map(([a,b])=>[h+a*r,b*r]),10);
    for (const side of sides) {
      const top=h+side*r*1.05;
      lathe('gold',x,y,[[top-2,r*.68],[top+2,r*.68],[top+2,.1]]);
    }
    block('lacquer',x,y,r*.23,r*.22,r*.92,h-r*2);
    block('gold',x,y,r*.31,r*.31,3,h-r*1.4);
  }

  // One small, nearest-filtered atlas for hand-set shop signs. Their painted
  // physical plaques, frames and feet remain even in a headless geometry test.
  let labels;
  const names=['阴雾学堂','百草堂','子时茶面','纸扎铺','林宅','阴雾镇','水巷','水族馆'];
  if (typeof document!=='undefined') {
    const c=document.createElement('canvas');
    c.width=256;c.height=512;
    const g=c.getContext('2d');
    if (g) {
      g.fillStyle='#281718';g.fillRect(0,0,256,512);
      g.font='bold 52px "Kaiti SC",KaiTi,"Noto Serif CJK SC",serif';
      g.textAlign='center';g.textBaseline='middle';
      names.forEach((s,i)=>{
        const y=i*64+34;
        g.fillStyle='#edc782';
        for(let j=0;j<s.length;j++)g.fillText(s[j],128+(j-(s.length-1)/2)*54,y);
        g.fillStyle='#b33620';g.fillRect(237,y-6,11,14);
      });
      const tex=new T.CanvasTexture(c);
      tex.colorSpace=T.SRGBColorSpace;tex.magFilter=T.NearestFilter;
      labels=new T.MeshBasicMaterial({map:tex,toneMapped:false});
    }
  }
  function sign(x,y,h,w,id) {
    const t=w*.25;
    block('darkWood',x,y,w+7,8,t+7,h-t/2-3.5);
    block('gold',x,y+4,w+2,2,t+2,h-t/2-1);
    if(labels){
      const q=y+5.5,l=x-w/2,r=x+w/2,b=h-t/2,a=h+t/2;
      panel('signs',[l,q,b],[r,q,b],[r,q,a],[l,q,a],1,1/8,0,1-(id+1)/8);
    } else block('darkWood',x,y+5,w,2,t,h-t/2);
  }

  // Jiangnan claywork: grooves follow the pitch in real space, so they
  // catch the changing light and still read in the developer orbit camera.
  // Beam seats stay level with their existing walls, including arch caps.
  function roof(cx,cy,w,d,h,rise,alongY=false,gable=false) {
    const span=alongY?d:w, run=(alongY?w:d)/2;
    const [U,V]=dims('roof');
    const wall=run<21, gate=!gable&&rise>35;
    const age=.5+.5*Math.sin(cx*.073+cy*.19);
    const pitch=alongY?Math.min(rise,run*(.56+.082*age))
                     :rise*(wall?.70:gate?.91:.76+.12*age);
    const lift=wall?2.3:Math.min(gate?15:11,span*(alongY?.036:.05));
    const depth=wall?3.2:7.1, rows=wall?2:4;
    const count=Math.max(6,Math.round(span/(U/29)));
    const heightUV=Math.hypot(run,pitch)/V;
    const offsetU=((Math.floor(cx)%29)+.02)/29, offsetV=(Math.floor(cy)%14)/14;
    // Coordinates along the ridge, out to the eave, then upwards.
    const local=(a,b,z)=>alongY?[cx-b,cy+a,z]:[cx+a,cy+b,z];
    function pt(u,t,side,dh=0) {
      const tip=lift*(u**6)*(1-.70*t);
      const slope=t*(.37+.63*t);
      return local(u*span/2,side*(1-t)*run,h+pitch*slope+tip+dh);
    }
    for(const side of sides) {
      // Each roll has a narrow rounded crest centred on the painted tile.
      // Keep it inside the shared roof batch, rather than one mesh per tile.
      for(let i=0;i<count;i++) {
        const u=f=>side*(2*(i+f)/count-1);
        const crown=wall?.84:1.58+.24*Math.sin(i*1.783+cy);
        const profile=[[0,0],[.36,crown],[1,0]];
        for(let m=0;m<2;m++){
          const [a,A]=profile[m], [b,B]=profile[m+1];
          const p=(t,dh=0)=>pt(u(a),t,side,A+dh),q=(t,dh=0)=>pt(u(b),t,side,B+dh);
          for(let j=0;j<rows;j++) {
            const t=j/rows,f=(j+1)/rows;
            panel('roof',p(t),q(t),q(f),p(f),(b-a)/29,heightUV/rows,
              offsetU+(i+a)/29,offsetV+t*heightUV);
          }
          panel('stone',p(-.003,-2.2),q(-.003,-2.2),q(-.003),p(-.003),.06,.026,.06*i,.48);
        }
        const a=u(0),b=u(1);
        panel('darkWood',pt(a,0,side,-depth),pt(b,0,side,-depth),
          pt(b,0,side),pt(a,0,side),span/count/64,depth/96,i*span/count/64,.42);
      }
      // Front/rear infill follows the real wall, not 90% of the roof span:
      // a long shop used to bury its gable behind its own facade.
      for(const e of sides) {
        const inner=e*(1-(alongY?13.4:17.4)/span);
        const lip=e*(1-(wall?3.6:4.8)/span);
        const edge=(k,a,b,c,d,u,v,dx=0)=>side===e
          ?panel(k,a,b,c,d,u,v,dx,.21):panel(k,b,a,d,c,u,v,dx,.21);
        for(let j=0;j<rows;j++){
          const t=j/rows,f=(j+1)/rows;
          edge('stone',pt(lip,t,side,2.02),pt(e,t,side,2.02),
            pt(e,f,side,2.02),pt(lip,f,side,2.02),.033,heightUV/rows);
          edge('darkWood',pt(e,t,side,-depth),pt(e,f,side,-depth),
            pt(e,f,side,2.02),pt(e,t,side,2.02),heightUV/rows,.085,j*heightUV/rows);
          if(gable) {
            const a=pt(inner,t,side), b=pt(inner,f,side);
            const lo=[a[0],a[1],h-4],hi=[b[0],b[1],h-4];
            edge('plaster',lo,hi,b,a,run/(180*rows),Math.max(1,b[2]-h+4)/144,j*run/(180*rows));
          }
        }
        if(gable&&(!alongY||e<0)) {
          const [x,y]=pt(inner,1,side);
          if(side===1)block('darkWood',x,y,5,5,pitch+4,h-3);
        }
      }
    }
    // Low clay spine: continuous shoulder with a fine crest, drawn up only at
    // the last two courses. The cap follows every roof, even when pitches vary.
    const crown=wall?3.3:5.7;
    const cap=(u,v,k)=>local(u*(span*.5+1.5),v*crown*.57,h+pitch+k*crown+(u**8)*lift*.52);
    const hinges=wall?6:10;
    for(let i=0;i<hinges;i++) {
      const a=2*i/hinges-1,b=2*(i+1)/hinges-1;
      for(const side of sides) {
        const p=a*side,q=b*side;
        panel('roof',cap(p,side,-.8),cap(q,side,-.8),cap(q,side,.63),cap(p,side,.63),
          1/29,.074,i/29,.23);
        const bevel=(u,v)=>cap(u,v*side,.63+(1-v)*.37);
        panel('roof',bevel(p,1),bevel(q,1),bevel(q,.34),bevel(p,.34),
          .06,.032,i*.06,.34);
        panel('stone',bevel(p,.34),bevel(q,.34),bevel(q,0),bevel(p,0),
          .05,.018,i*.05,.61);
      }
    }
    for(const e of sides) {
      panel('roof',cap(e,e,-.78),cap(e,-e,-.78),cap(e,-e,.63),cap(e,e,.63),.064,.085);
      // Close the gable's small triangular ridge end without a degenerate quad.
      const m=cap(e,0,1),l=cap(e,e,.63),r=cap(e,-e,.63);
      panel('stone',l,r,r.map((v,i)=>.5*(v+m[i])),m,.063,.022);
    }
    return pitch;
  }

  function windowBay(x,y,b,w,h,glass='paper') {
    // Inset lattice, cap strip and deep wood sill. On the narrow bays there
    // is only room for one stile; on the larger ones use a framed transom.
    block('darkWood',x,y,w+8,6,h+8,b-4);
    block(glass,x,y+3.5,w,1.5,h,b);
    const bars=w<25?1:w<42?3:5;
    for(let i=1;i<=bars;i++)block('darkWood',x+w*(i/(bars+1)-.5),y+5,2.5,2,h,b);
    for(const f of (glass==='paper'?[.25,.72]:[.82]))block('timber',x,y+5.6,w+1,2,3.5,b+h*f);
    block('darkWood',x,y+4.5,w+12,10,4,b-5);
    block('timber',x,y+5,w+9,8,3,b+h+2);
  }
  // The doorway sits behind the front pair of posts in a shallow shadow box,
  // not a flat rectangle with a handful of crossed bars.
  function doubleDoor(x,y,w,h,finish='timber') {
    block('darkWood',x,y-1,w+16,5,h+9,5);
    for(const s of sides){
      const a=x+s*(w/2+4), cx=x+s*w*.25;
      block('darkWood',a,y+3,7,11,h+8,6);
      block('timber',a,y+9,3,1.5,h-5,13);
      block('stone',a,y+4,10,13,12);
      block(finish==='timber'?'plank':finish,cx,y+3,w*.5-2,4,h-3,8);
      for(const v of [.20,.80])block('darkWood',cx,y+5.5,w*.5-3,2,3.4,h*v+5);
      block('metal',x+s*6.5,y+6.5,6,2.5,8,h*.49+4);
      block('gold',x+s*6.5,y+8,3,2,3,h*.49+7);
    }
    block('darkWood',x,y+3.5,w+25,14,6,h+7);
    block('stone',x,y+4,w+18,16,8);
    block('timber',x,y+6,w-1,6,2,8);
  }
  function gableFrame(x,y,w,h,pitch) {
    // Short king post, collar tie and short infill studs. Different attic
    // openings belong to the shop, warehouse, and narrow side cottage.
    const half=w/2, yy=y+3.6;
    block('darkWood',x,yy,6.5,3.5,pitch+1,h-2);
    block('darkWood',x,yy,w-8,4,5,h-2);
    for(const s of sides){
      block('timber',x+s*half*.37,yy,4,3,pitch*.42,h+1);
      block('darkWood',x+s*half*.71,yy,4.6,3,pitch*.16,h+1);
    }
    if(x===1148||x===1302||x===1623) {
      block('darkWood',x,yy+1,w*.44,4,4,h+pitch*.31);
      for(const s of sides){
        const a=x+s*half*.186;
        if(x===1623 || (x===1302&&y>800)) {
          block('darkWood',a,yy+1,half*.245,4,pitch*.20,h+4);
          for(const side of sides)block('timber',a+side*.043*half,yy+3.5,2,2,pitch*.19,h+4);
        }
      }
    }
  }
  function hood(x,y,w,h,d,finish='roof') {
    // A little lean-to on bracket arms, restrained enough to expose the doorway.
    const l=x-w/2,r=x+w/2, lip=h-d*.41;
    for(const s of sides) {
      block('darkWood',x+s*(w*.5-9),y+d*.38,5,d*.84,5,lip-2);
      block('timber',x+s*(w*.5-9),y+d*.13,6,d*.47,9,lip-7);
    }
    panel(finish,[l,y+d,lip],[r,y+d,lip],[r,y,h],[l,y,h],w/224,d/112);
    block('darkWood',x,y+d,w+2,2.3,4,lip-4);
    block('timber',x,y,w,4,2,h-1);
  }
  function hall(x,y,w,d,h,wall='plaster',alongY=false) {
    block('brick',x,y-d/2,w+5,d+5,14);
    block(wall,x,y-d/2,w,d,h-12,12);
    for(const side of sides){
      block('darkWood',x+side*(w/2-4),y-d/2,6,d+6,9,h-12);
      block('darkWood',x+side*(w/2-5),y,9,13,h-10,10);
      block('paving',x+side*(w/2-5),y,13,15,16);
      // Two-piece timber brackets support the overhang on the front corners.
      block('timber',x+side*(w/2-5),y+6,17,14,8,h-17);
      block('darkWood',x+side*(w/2-5),y+8,28,20,7,h-11);
    }
    // Rear shutters + timbers remain visible in the orbit camera.
    block('darkWood',x,y-d,w+3,7,8,h-9);
    for(const s of sides) {
      const a=x+s*w*.29;
      block('darkWood',a,y-d-2,w*.24,5,38,36);
      block('metal',a,y-d-5,w*.21,3,31,39);
      for(let i=-1;i<=1;i++)block('timber',a+w*.052*i,y-d-7,3,3,32,39);
      block('darkWood',x+s*w*.47,y-d,7,8,h-11,9);
      block('darkWood',x+s*w*.5,y-d*.46,7,9,h-11,9);
    }
    block('darkWood',x,y,w+16,12,10,h-11);
    block('darkWood',x,y,w+6,8,6,19);
    const pitch=roof(x,y-d/2,w+21,d+17,h,Math.min(71,35+(alongY?w:d)*.2),alongY,true);
    if(alongY)gableFrame(x,y,w,h,pitch??Math.min(67,.28*(w+21)));
    // End walls are framed, not a single sheet of plaster. All tie beams
    // stay within the old overhang and entirely outside pedestrian strips.
    for(const side of sides) {
      const a=x+side*(w/2+.5);
      block('darkWood',a,y-d*.5,4,d,4,21);
      if(d>135)block('timber',a,y-d*.77,4,6,h-25,22);
      if(h>180)block('darkWood',a,y-d*.5,5,d,6,111);
    }
  }
  function courtyardDoor(x,y,w,id) {
    block('brick',x,y-19,w,42,125);
    doubleDoor(x,y+2,w*.55,97,'lacquer');
    for(const s of sides) {
      block('darkWood',x+s*(w*.36),y,12,24,127);
      block('paving',x+s*(w*.36),y+2,21,26,19);
      lantern(x+s*(w*.48),y+12,99);
    }
    sign(x,y+17,108,94,id);
    roof(x,y-18,w+33,75,135,41);
  }
  function fence(a,b,y) {
    const x=(a+b)/2,w=b-a;
    block('brick',x,y-10,w,20,82);
    block('paving',x,y-11,w+2,26,14);
    block('metal',x,y-10,w+4,28,5,79);
    roof(x,y-10,w+5,35,84,12);
  }

  function steps(x,y,w,n) {
    // A shallow apron only: no collider, 2–8px to match the existing floor z.
    for(let i=0;i<n;i++)block('paving',x,y+5+i*10,w+4*i,10,(n-i)*2);
  }
  function house(x,y,w,d,h,lit,sideRoof) {
    const small=w<150, plaster=lit||x===1623||x===697;
    hall(x,y,w,d,h,plaster?'plaster':'brick',sideRoof);
    if(y>800&&x===1623) {
      // In the painting this is a shuttered side wall, not a third shop.
      windowBay(x+19,y+1,40,43,32,'darkWood');
      block('timber',x-36,y+1,20,3,35,31);
      block('plaster',x-36,y+3,17,1.2,29,35);
      for(const i of [0,1,2])block('darkWood',x-36,y+4,12-i*2,1,1.6,55-i*5);
      block('lacquer',x-31,y+4,4,1,5,39);
    }else if(y>800&&(x===935||x===1302)){
      // Brewery and shipping house: loading doors on the *right*, just
      // past their barrels/crates, exactly where the painted lane opens.
      const dock=x===1302, dx=x+(dock?39:42), dw=dock?58:49;
      doubleDoor(dx,y+1.2,dw,dock?88:78);
      if(!dock)windowBay(x-54,y+1,46,25,32,'metal');
      else {
        block('darkWood',dx,y+4,69,6,15,99);
        for(let i=-3;i<=3;i++)block('plank',dx+i*9,y+7,6,3,11,101);
        hood(dx,y+6,88,125,19);
      }
    }else if(small) {
      windowBay(x-6,y+2,31,w*.38,39,'darkWood');
      block('darkWood',x+w*.29,y+2,6,6,h-25,21);
    }else {
      const off=x===697?-19:x===1334?7:0;
      doubleDoor(x+off,y+1.5,Math.min(57,w*.273),Math.min(89,h*.72));
      for(const s of sides){
        const centre=x+s*w*.324+off*.31;
        windowBay(centre,y+1,34,w*(s>0&&off<0?.223:.17),h*.35,lit?'paper':'metal');
        if(lit)lantern(x+s*(w/2-11),y+14,h-32,'paper',9);
      }
    }
  }
  function courtGate(x,y,w,id) {
    courtyardDoor(x,y,w,id);
    for(const s of sides){
      const u=x+s*(w/2+16);
      block('brick',u,y+11,28,28,22);
      block('paving',u,y+11,33,32,7,22);
      lathe('metal',u,y+11,[[29,11],[43,9],[46,12],[56,5],[61,.15]]);
    }
  }

  // School and the adjacent two-storey locked mansion. The gate sill and the
  // landing stop before the 295/280 interaction rows; no all-street plane here.
  hall(307,101,337,154,147);
  for(const s of sides) {
    hall(308+s*247,190,122,197,116,'brick',true);
    windowBay(307+s*108,103,29,79,70,'metal');
    fence(s<0?-8:395,s<0?225:660,262);
  }
  doubleDoor(307,104,90,102);
  courtGate(310,262,181,0);
  steps(310,281,126,4);
  hall(842,230,288,188,215,'timber');
  // The mansion has a deep second-storey gallery and a closed entry below.
  block('darkWood',842,233,304,20,11,111);
  block('timber',842,241,291,11,3,122);
  for(const x of [706,791,893,978]) {
    block('darkWood',x,235,8,11,91,119);
    block('timber',x,239,14,13,6,196);
    block('darkWood',x,238,19,12,6,202);
  }
  for(const u of [738,842,946]){
    windowBay(u,235,135,59,49,'metal');
    if(u!==842)windowBay(u,235,38,52,54,'metal');
  }
  for(let i=-8;i<=8;i++) block('darkWood',842+i*17,244,3,4,21,122);
  block('darkWood',842,244,285,5,4,142);
  doubleDoor(846,239,78,93);
  for(const s of sides)block('darkWood',846+s*58,246,10,12,113);
  roof(846,248,150,54,117,23);
  steps(846,252,128,4);

  // Street food block. Jars, bowl rims and red medicine drawers sit on shelves
  // in front of shadowed counters rather than being printed onto the ground.
  house(1334,106,153,121,119,true,false);
  house(1572,92,198,124,133,false,true);
  hall(1148,274,211,177,135,'plaster',true);
  block('darkWood',1149,277,181,7,6,109);
  sign(1152,283,126,91,1);
  doubleDoor(1120,277,62,93);
  windowBay(1196,276,48,62,51);
  // Separate the paper screens from the counter and give the shutters depth.
  for(const x of [1076,1160,1233])block('darkWood',x,278,5,10,99,14);
  for(const x of [1066,1159])block('timber',x,280,3,5,90,19);
  for(const x of [1089,1151])block('lacquer',x,288,4,2,62,25);
  hood(1197,279,79,102,13,'plank');
  block('timber',1197,294,73,25,43);
  block('darkWood',1197,295,80,29,6,42);
  for(let i=0;i<4;i++) {
    for(let j=0;j<2;j++){
      block('lacquer',1171+i*17,307,15,3,16,5+j*18);
      block('gold',1171+i*17,309,4,2,3,10+j*18);
    }
    const top=60+((i*3)%5)*2.3;
    lathe(i===1?'jade':i===2?'plank':'plaster',1174+i*15,300,[[48,4],[52,6],[top-5,5.8],[top-3,3],[top,3],[top,.1]]);
    block(i===2?'darkWood':'lacquer',1174+i*15,300,7,7,2.5,top);
  }
  for(const x of [1055,1245]){
    block('darkWood',x,282,4,20,4,101);
    lantern(x,295,81,'paper',12);
  }
  steps(1120,291,67,2);
  // Recessed kitchen with folding cloth awning. detail.js supplies the loose
  // hem at y=293; remove the former second set of overlapping rectangular flags.
  block('timber',1355,218,149,74,108);
  block('darkWood',1355,258,149,12,100,6);
  windowBay(1355,264,27,109,61);
  for(const x of [1286,1424]) {
    block('darkWood',x,277,9,11,109);
    block('stone',x,277,14,15,14);
    block('darkWood',x,276,5,39,5,89);
    lantern(x,299,68,'paper',11);
  }
  roof(1355,225,177,102,110,29,false,true);
  block('darkWood',1355,291,145,6,5,87);
  for(let i=0;i<7;i++) {
    const a=1296+i*16.9,b=a+16.95;
    panel('jade',[a,293,92],[b,293,92],[b,268,108],[a,268,108],1,.64);
    if(i%2===0)block('darkWood',a,292,2.4,4,4,89);
  }
  sign(1355,279,115,86,2);
  block('timber',1355,293,142,34,35);
  block('darkWood',1355,294,154,39,6,35);
  block('plank',1355,311,132,3,22,10);
  for(const x of [1290,1338,1419])block('darkWood',x,312,5,3,33,1);
  block('darkWood',1355,312,138,3,4,6);
  for(const x of [1325,1348]) {
    lathe('plaster',x,303,[[41,4],[48,9],[50,9],[50,7],[46,.1]]);
    lathe('plank',x,303,[[46,6],[47,6],[47,.1]]);
  }
  lathe('timber',1304,297,[[41,4],[55,5],[55,.1]]);
  for(let i=0;i<3;i++)block('gold',1301+3*i,297,1.6,1.8,12+i*3,54);
  lathe('metal',1395,296,[[41,12],[46,15],[60,15],[62,16],[63,16],[66,4],[66,.1]]);
  for(const x of [1378,1412])block('darkWood',x,296,8,5,4,58);
  block('timber',1395,296,10,7,4,66);
  // Recess for the game's live aquarium animation and its eastern stele.
  hall(1578,282,220,156,161,'plaster');
  for(const x of [1502,1658])windowBay(x,285,45,31,71,'metal');
  block('darkWood',1582,287,107,7,141);
  for(const x of [1527,1637]) {
    block('darkWood',x,289,7,9,143);
    block('stone',x,289,11,13,13);
  }
  block('timber',1582,290,116,8,6,134);
  sign(1582,294,151,87,7);
  block('brick',1680,310,35,28,77);block('paving',1680,310,41,31,9,77);

  // Southern shore: rooms face the water, so the long gable ends naturally
  // frame the backbone alleys. Retain all 124px/114px of the two passages.
  house(80,789,134,151,130,false,true);
  house(289,731,233,97,106,true,false);
  house(466,824,113,180,100,false,true);
  house(697,704,242,89,113,false,false);
  fence(-9,205,913); fence(349,548,913);
  courtGate(276,913,154,4);
  steps(276,929,94,2);
  hall(684,901,269,131,135,'lacquer');
  sign(684,912,116,91,3);
  doubleDoor(684,904,54,82);
  for(const s of sides){
    const x=684+s*85;
    block('darkWood',x,905,81,7,89,16);
    block('timber',x,912,87,21,6,22);
    block('gold',x,914,82,4,3,100);
    for(let j=-1;j<=1;j++){
      // Folded paper effigies, painted black hair and scarlet sashes.
      const p=x+j*24,b=28,h=j===0?42:33;
      const cloth=(s<0&&j===0)?'lacquer':'plaster';
      lathe(cloth,p,915,[[b,10],[b+h*.56,5],[b+h,7],[b+h,3]],5);
      block('lacquer',p,915,14,12,4,b+h*.55);
      block('plaster',p,915,13,11,14,b+h);
      block('darkWood',p,915,15,12,5,b+h+11);
      for(const k of sides) {
        block(cloth,p+k*8,915,5,7,h*.42,b+h*.55);
        block('darkWood',p+k*3,921,1.8,1,2,b+h+6);
      }
    }
    lantern(684+s*129,920,88,'lantern',14);
  }
  steps(684,919,65,2);
  // Each pair keeps its original parcel, but one has a lower warehouse
  // wing, one a taller dock-side loft and one a single shuttered wall.
  for(const [x,w,upperY,lowerY,h] of [[935,181,749,923,104],[1302,193,754,916,135],[1623,139,744,929,101]]){
    house(x,upperY,w,117,x===1623?119:x===935?116:104,x!==1623,true);
    house(x,lowerY,w,123,h,false,true);
  }
  // Crates by the old wine shop; the clear section of the lower lane begins at 976.
  for(const [x,y,b] of [[1222,946,0],[1255,950,0],[1234,943,27]]) {
    block('timber',x,y,31,23,26,b);
    for(const s of sides)block('darkWood',x+s*12,y,4,25,27,b);
    for(const k of [3,21])block('darkWood',x,y+12,30,3,3,b+k);
  }
  for(const x of [887,915,945]) {
    lathe('timber',x,947,[[1,11],[17,14],[32,12],[35,10],[35,.1]]);
    for(const b of [6,25])lathe('metal',x,947,[[b,14],[b+4,14]]);
    block('lacquer',x,947,15,12,3,36);
  }
  block('darkWood',1246,926,4,26,4,128);
  lantern(1246,945,108,'jade',12);

  // Stone paifang. Both supports and their masonry shoes sit outside every
  // walk rectangle. The elevated lintels bridge the avatar's passage.
  function arch(x,y,span,north) {
    const at=(k,u,w,d,h,b=0)=>block(k,x+(north?u:0),y+(north?0:u),north?w:d,north?d:w,h,b);
    for(const s of sides) {
      const u=s*span/2;
      for(const [w,h,b] of [[33,15,0],[26,12,15],[17,146,27],[24,8,136],[25,8,163],[20,11,171],[11,9,182]])at('paving',u,w,w,h,b);
      at('metal',u,22,22,5,126);
      at('brick',u,49,18,7,135);
      for(const f of sides)at('metal',u+f*15,10,13,9,126);
    }
    at('paving',0,span+58,14,14,140);
    at('paving',0,span+24,15,9,112);
    at('metal',0,span+39,17,4,154);
    for(let i=-5;i<=5;i++)at('brick',i*span/13,5,8,19,121);
    if(north)sign(x,y+11,137,88,6);
  }
  arch(1120,574,188,true);
  arch(64,448,245,false);

  for(const [key,{pos,uv,idx}] of batches) {
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(idx);
    geo.computeVertexNormals();geo.computeBoundingSphere();
    const mesh=new T.Mesh(geo,key==='signs'?labels:mat[key]);
    mesh.castShadow=key!=='signs';mesh.receiveShadow=key!=='signs';
    tag(mesh,'Yinwu architecture: '+key);
    if(key==='lantern')registerLamp(mesh);
    group.add(mesh);
  }
  return group;
}
