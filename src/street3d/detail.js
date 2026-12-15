// 阴雾镇 · street-life pass. Coordinates are [east, south, above paving].
// Three static buffers cover the district. No physics objects or network assets.
export function addStreetDetail({T,scene,z}) {
  const group=new T.Group();
  group.name='街角 · 松影和烟火';scene.add(group);
  let seed=0x73ce8;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(rnd()*a.length)],tau=2*Math.PI;
  const solids=[],leaves=[],stains=[],ink=new T.Color();
  const xyz=([x,y,h])=>new T.Vector3(x,h,z(y));
  function vertex(bin,p,c,k=1,u=0,v=0,alpha=1) {
    ink.setHex(c);
    bin.push(p[0],p[2],z(p[1]),ink.r*k,ink.g*k,ink.b*k,alpha,u,v);
  }
  function tri(a,b,c,col,d=1) {
    vertex(solids,a,col,d);vertex(solids,b,col,d);vertex(solids,c,col,d);
  }
  function face(a,b,c,d,col,g=1) {
    tri(a,b,c,col,g);tri(a,c,d,col,g);
  }
  function block(x,y,w,d,h,b,col) {
    const x0=x-w/2,x1=x+w/2,y0=y-d/2,y1=y+d/2,t=b+h;
    const q=[[x0,y1,b],[x1,y1,b],[x1,y0,b],[x0,y0,b]],r=q.map(([x,y])=>[x,y,t]);
    for(let i=0;i<4;i++)face(q[i],q[(i+1)%4],r[(i+1)%4],r[i],col,.86);
    face(...r,col);
  }
  // Tapered segments in true 3D, for angled rafters and old twisted trunks.
  function branch(a,b,r,s,col,n=6) {
    const A=xyz(a),B=xyz(b),v=B.clone().sub(A).normalize();
    const u=new T.Vector3(0,0,1).cross(v).normalize(),w=u.clone().cross(v);
    function point(at,rad,i) {
      const t=tau*(i/n),p=at.clone().addScaledVector(u,rad*Math.cos(t)).addScaledVector(w,rad*Math.sin(t));
      return [p.x,p.z/z(1),p.y];
    }
    for(let j=0;j<n;j++) face(point(A,r,j),point(A,r,j+1),point(B,s,j+1),point(B,s,j),col,.85+rnd()*.28);
  }
  // Blurred contact edge with irregular perimeter; never an upright obstacle.
  function shade(x,y,r,d,a=.54,color=0x111718,h=.28) {
    const ring=Array.from({length:12},(_,i)=>{
      const t=tau*i/12,k=.82+rnd()*.29;
      return [x+Math.cos(t)*r*k,y+Math.sin(t)*d*k,h];
    });
    for(let i=0;i<12;i++){
      vertex(stains,[x,y,h],color,1,0,0,a);
      vertex(stains,ring[i],color,1,0,0,0);
      vertex(stains,ring[(i+1)%12],color,1,0,0,0);
    }
  }
  // A single 64² stippled leaf stamp is draped over small faceted shoots.
  // The hard irregular fringe breaks the silhouette without alpha sorting.
  const mask=new Uint8Array(64*64*4);
  for(let j=0;j<126;j++) {
    const a=rnd()*tau,r=Math.sqrt(rnd())*25,cx=32+r*Math.sin(a),cy=32+r*Math.cos(a);
    const w=3+5*rnd(),d=2+4*rnd(),brightness=.45+.51*j/125;
    for(let y=Math.max(0,Math.floor(cy-d));y<Math.min(64,cy+d);y++)
    for(let x=Math.max(0,Math.floor(cx-w));x<Math.min(64,cx+w);x++) {
      const dist=((x-cx)/w)**2+((y-cy)/d)**2;
      if(dist>.8+.44*rnd())continue;
      const i=(x+64*y)*4,c=255*Math.min(1,brightness*(.78+.23*rnd()+.15*(y-cy)/d));
      mask[i]=mask[i+1]=mask[i+2]=c;mask[i+3]=255;
    }
  }
  const tex=new T.DataTexture(mask,64,64);
  tex.magFilter=tex.minFilter=T.NearestFilter;tex.needsUpdate=true;
  function tuft(x,y,h,w,d,l,c,slant=0) {
    const corners=[[-1,1],[1,1],[1,-1],[-1,-1]];
    const at=([u,v])=>vertex(leaves,[x+u*w,y+v*d,h+(u===0?l:slant*u)-.32*l*v],
      c,(u===0?1.18:.71)-.21*v,(u+1)/2,(1-v)/2);
    for(let j=0;j<4;j++){at(corners[j]);at(corners[(j+1)%4]);at([0,0])}
  }
  const greens=[0x475f41,0x61764a,0x3c624f,0x78904f,0x36523c];
  function crown(x,y,h,r) {
    tuft(x,y,h-4,r,r*.62,r*.24,0x234237);
    for(let i=0;i<8;i++) {
      const t=tau*i/8,k=(.37+.38*rnd())*r;
      tuft(x+Math.cos(t)*k,y+Math.sin(t)*k*.55,h+9*rnd(),r*(.36+.27*rnd()),r*.35,
        r*.20,pick(greens),rnd()*6-3);
    }
    tuft(x-3,y-3,h+8,r*.69,r*.43,r*.27,0x70864f);
  }
  // Elliptic ceramic profiles share the same batch as their metal bands.
  function vessel(x,y,profile,col,n=10){
    for(let i=0;i<n;i++) {
      const p=(j,[h,r])=>[x+r*Math.sin(tau*j/n),y+r*.82*Math.cos(tau*j/n),h];
      for(let k=1;k<profile.length;k++){
        const a=profile[k-1],b=profile[k];
        face(p(i,a),p(i+1,a),p(i+1,b),p(i,b),b[2]||col);
      }
    }
  }
  function tree(x,y,h,dir) {
    shade(x,y,68,39);shade(x,y,47,27,.65,0x202519);
    vessel(x,y,[[0,18],[4,20],[14,22],[17,24,0x7e8078],[18,19],[17,.01,0x323628]],0x495253,8);
    const v=(dx,dy,f)=>[x+dir*dx,y+dy,16+h*f];
    const knots=[v(0,0,0),v(-8,-3,.23),v(7,0,.51),v(-6,-7,.79),v(5,-7,1)];
    for(let i=0;i<4;i++)branch(knots[i],knots[i+1],8-i*1.48,6.8-i*1.45,0x50382a);
    for(const [i,d,k,f,r] of [[1,-36,4,.47,31],[2,33,3,.69,31],[3,-26,-7,.88,24],[4,4,-10,1.04,35]]){
      const base=v(d*.76,k,.10*i+.43*f),end=v(d,k,f);
      branch(knots[i],base,4.7,3.6,0x443127);branch(base,end,3.6,1.6,0x564131);
      crown(...end,r);
    }
  }
  // Replace the stand-in opaque spheres, not any architect-authored pine.
  for(const obj of scene.children) if(obj.name==='Camphor courtyard planter')obj.visible=false;
  for(const t of [[136,297,94,1],[389,797,78,-1],[994,286,86,-1],[1715,763,84,1],
    [1709,934,76,1],[55,841,104,-1],[651,225,126,1],[1711,122,128,1],[421,584,69,-1]])tree(...t);
  // Soften the existing silhouette of the pair framing the temple stairs.
  for(const side of [-1,1])for(let i=0;i<3;i++) {
    crown(1992+(169+[-39,34,6][i])*side,836+[8,-7,-11][i],85+23*i,38);
  }

  function fern(x,y,h,r,n=10){
    for(let i=0;i<n;i++) {
      const t=tau*i/n,l=r*(.28+rnd()*.72),dx=l*Math.cos(t),dy=.78*l*Math.sin(t);
      const a=[x,y,h],tip=[x+dx,y+dy,h+(r-l*.74)*(.8+rnd()*.42)];
      const shoulder=[x+.49*dx-.15*dy,y+.49*dy+.15*dx,h+.64*r];
      const mid=[x+.5*dx,y+.5*dy,h+.68*r],c=pick(greens);
      tri(a,shoulder,mid,c,.68);tri(mid,shoulder,tip,c);
      tri(a,mid,tip,c,1.12);
    }
  }
  function pot(x,y,r,lush=true) {
    shade(x,y,r*2,r*1.36);
    const clay=pick([0x864931,0x884835,0x45625c,0x754534]);
    vessel(x,y,[[0,.64*r],[r*.24,.8*r],[r,.98*r],[1.19*r,.95*r],[1.22*r,1.05*r],
      [1.41*r,1.05*r],[1.43*r,.81*r,0x9e7254],[1.32*r,.78*r],[1.29*r,.01,0x302619]],clay);
    if(lush){fern(x,y,r*1.28,r*1.43,18);fern(x,y,r*1.3,r*.89,9)}
  }
  for(const p of [[181,766,13],[207,769,9,false],[344,762,16],[385,773,8],[542,948,11],
    [831,947,12],[982,946,10],[1368,949,14],[1392,950,9,false],[1579,953,12],
    [460,293,13],[486,290,8,false],[732,277,12],[752,275,9],[1065,316,13],[1248,316,11],
    [1264,319,8,false],[1451,305,13],[1500,309,9],[1716,309,13]])pot(...p);
  // Worn stone runoff strips sit under eaves, not out in the street.
  // They are almost flush, broken at doors and catch only a sliver of light.
  function runOff(x,y,length,along=false) {
    const at=(i,w,d,h,b,col)=>along?block(x,y+i,d,w,h,b,col):block(x+i,y,w,d,h,b,col);
    at(length*.5,length,3.4,.09,.16,0x353c3a);
    const lips=[0x4c5553,0x555c56,0x5d635e,0x49514f];
    for(let i=1,j=0;i<length-6;j++) {
      const len=Math.min(length-i,8+6*rnd());
      at(i+len*.5,len-.55,1.7,.16,.25,pick(lips));
      if(j%3===1)at(i+.5,1.1,4.3,.06,.27,0x383e3a);
      i+=len;
    }
  }
  for(const g of [[462,278,126],[920,254,64],[1462,303,36],[46,928,92],[409,929,89],
    [1031,715,208,true],[1199,672,227,true],[1549,668,239,true],[1558,941,110]])runOff(...g);
  // Weathering follows eaves and curb seams, instead of speckling the road.
  for(const [x0,x1,y] of [[10,191,265],[439,646,264],[689,768,235],[925,1020,240],
    [1043,1080,301],[1445,1525,297],[20,128,811],[31,166,918],[353,539,918],[543,595,912],
    [781,834,918],[948,1026,932],[1307,1397,922],[1560,1681,934],[587,807,606],[1280,1360,624]]){
    const w=x1-x0;
    shade((x0+x1)/2,y,w*.64,32,.59,0x1d261b);
    for(let i=0;i<w/10;i++) {
      const x=x0+7+rnd()*(w-14),a=y+rnd()*9;
      shade(x,a,10+rnd()*24,4+rnd()*11,.46,0x35472d);
      tuft(x,a,.65,9+11*rnd(),3+5*rnd(),.61,pick([0x445838,0x555f40,0x44513c]));
      if(rnd()>.5)fern(x,a,1,5+8*rnd(),6);
    }
  }
  // Dripping ivy, broken ivy shadows and faded red prayers at the school and Lin gates.
  for(const [x,y,h] of [[28,267,84],[173,267,82],[472,267,84],[525,267,81],[637,267,85],
    [27,917,83],[70,917,84],[383,917,84],[502,917,82]]) {
    for(let i=0;i<4;i++){
      const dx=x+(i-2)*8,len=12+rnd()*39;
      for(let j=0;j<len;j+=6)tuft(dx+3*Math.sin(j*.16+i),y-3.7, h-j,7+rnd()*4,2.4,4,pick(greens),3);
    }
  }
  for(const [x,y,h] of [[108,263,42],[548,263,47],[565,263,47],[115,913.15,46],[435,913.15,47],
    [628,263,39],[1007,924,48],[1646,930,46]]) {
    block(x,y,14,1,28,h-12,0x9f8961);
    block(x,y+1,8,.6,2,h+10,0x874437);
    for(let i=0;i<4;i++)block(x,y+1,4+rnd()*6,.7,1.4,h+5-i*3,0x49362e);
    block(x+3,y+1,3,.5,3,h-8,0x813123);
  }
  // An open produce stand: woven trays, persimmons and leafy vegetables.
  function basket(x,y,r,fruit) {
    shade(x,y,r*1.86,r*1.4);
    vessel(x,y,[[0,r*.8],[r*.45,r*.98],[r*.56,r],[r*.61,r*.90,0xae8457],[r*.43,.01,0x55341f]],0x976432);
    for(let i=0;i<7;i++){
      const t=tau*i/6,k=i===6?0:r*.61;
      const a=x+k*Math.cos(t),b=y+k*.81*Math.sin(t),h=r*(i===6?.8:.64);
      if(fruit){
        vessel(a,b,[[h-3,2.7],[h,4.8],[h+3,3.2],[h+3.4,.1,0x69532e]],pick([0xb64c22,0xdd7627,0xba5715]),6);
      }else fern(a,b,h-3,8,6);
    }
  }
  basket(1046,302,12,false);basket(1439,304,11,true);
  basket(367,936,12,false);
  // Ragged cloth valance over the noodle counter. Gold braid at the handsewn hem.
  for(let i=0;i<7;i++) {
    const x=1297+i*16.6,h=86+rnd()*3,col=i===3?0x743531:0x39594e;
    const a=[x,293,92],b=[x+16.5,293,92],c=[x+16,298,h],d=[x+.5,298,h];
    face(a,b,c,d,col);face(d,c,[x+16,299,h-9],[x+.5,299,h-8],col);
    block(x+8,299.5,15,.75,1.1,h-6,0xc3a56e);
  }
  // Rounded shadow and chipped, cool edge on each entrance tread. These
  // follow the existing two-unit risers; nothing protrudes above the sill.
  for(const [x,y,w,n] of [[310,281,126,4],[846,252,128,4],[1120,291,67,2],
    [276,929,94,2],[684,919,65,2]]) {
    for(let i=0;i<n;i++){
      const lip=y+9.7+i*10,b=(n-i)*2,j=w+i*4;
      shade(x,lip-.5,j*.59,3,.65,0x101c22,b+.085);
      for(let k=0;k<5;k++){
        const dx=x+(rnd()-.5)*(j-14);
        tri([dx,lip,b+.16],[dx+2,lip-1-rnd()*4,b+.16],[dx+5,lip,b+.16],0x474843);
      }
    }
  }
  // Short foundation plates darken contact at the alley walls. The small shaded
  // side vents are inset in a frame; only some walls have them.
  for(const [x0,y,w,d,h,vent] of [[935,749,181,117,106,0],[935,923,181,123,117,1],
      [1302,754,193,117,106,-1],[1302,916,193,123,135,0],[1623,744,139,117,117,-1],
      [1623,929,139,123,101,0],[1148,274,211,177,135,1],[1578,282,220,156,161,0]]) {
    for(const side of [-1,1]) {
      const x=x0+side*(w/2+.06), cy=y-d*.40;
      block(x,y-d/2,1.7,d-1,8,12.3,0x39352d);
      if(vent===side) {
        const b=h*.44, a=w>193?28:22;
        block(x+side*.52,cy,2.1,a+6,22,b,0x493830);
        block(x+side*1.85,cy,.6,a,16,b+3,0x262a28);
        for(let j=-1;j<=1;j++)block(x+side*2.42,cy+j*a*.26,1,2.1,16,b+3,0x654a38);
        block(x+side*1.9,cy,4.5,a+8,1.65,b-.7,0x453832);
      }
    }
  }
  // Existing stair cheek walls and the two open stone arches have long
  // unbroken pale caps. Seat individual bluestones directly on those tops.
  const caps=[0x525c62,0x555d5d,0x4a5458,0x566263,0x596064];
  for(const side of [-1,1]) {
    const x=2004+164*side;
    for(let i=0;i<6;i++) {
      const u=x+(i-2.5)*21.35;
      block(u,927,20.9,44.5,1.6+rnd()*.8,19,pick(caps));
      block(u,949.4,20.7,1.4,3.5,16.8,0x41494a);
    }
    for(const dx of [-44,-24,38]){
      const u=x+side*dx;
      tuft(u,909,21.5,12,4.6,2.3,0x455539);
      fern(u,909,21.7,7,7);
    }
    for(const y of [916,943])fern(x+side*60,y,.4,7,7);
    for(const [x0,y0] of [[1026,574],[1214,574],[64,448+side*122.5]]) {
      if(x0!==64&&side===1)continue;
      shade(x0,y0,41,28,.5);
      fern(x0-13,y0+18,.3,7,6);
      vessel(x0,y0,[[191,6],[193,7],[199,5],[203,1]],0x515a5d,8);
    }
  }
  for(const [cx,cy,count,along] of [[1120,574,13,false],[64,448,16,true]]) {
    for(let j=0;j<count;j++) {
      const n=(j-(count-1)/2)*18.8;
      block(cx+(along?0:n),cy+(along?n:0),along?13.6:18.4,along?18.4:13.6,
        1.3+rnd()*.8,154,pick(caps));
    }
  }
  function batch(name,data,material,shadow){
    const g=new T.BufferGeometry(),arr=new T.InterleavedBuffer(new Float32Array(data),9);
    for(const [k,count,offset] of [['position',3,0],['color',shadow?3:4,3],['uv',2,7]])g.setAttribute(k,new T.InterleavedBufferAttribute(arr,count,offset));
    if(shadow)g.computeVertexNormals();g.computeBoundingSphere();
    const mesh=new T.Mesh(g,material);
    mesh.name=name;mesh.receiveShadow=mesh.castShadow=shadow;
    if(!shadow)mesh.renderOrder=1;
    group.add(mesh);
  }
  batch('茶面 · 街檐与花钵',solids,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),true);
  batch('松荫 · 藤蔓与苔',leaves,new T.MeshLambertMaterial({map:tex,vertexColors:true,alphaTest:.48,side:T.DoubleSide}),true);
  batch('墙脚 · 湿痕',stains,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}),false);
}
