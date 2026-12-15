// 阴雾古寺, viewed from the playable street. Positions use the original
// street's x,y plane (south = +y); elevations are real Three.js world units.
export function addTemple({T, scene, mat, z, registerLamp}) {
  const sides = [-1, 1], mid = 1992;
  const F = new T.Group();
  F.name = '阴雾古寺 · 山门与西阶';
  scene.add(F);
  const {paving, roof, brick, timber, darkWood, lacquer, gold, metal, foliage, lantern} = mat;
  const ink = new T.MeshLambertMaterial({color:0x17212d});
  const ridge = new T.MeshLambertMaterial({color:0x596878});
  const stone = new T.MeshLambertMaterial({color:0x918d81});
  const jade = new T.MeshLambertMaterial({color:0x43716a});
  const coal = new T.MeshBasicMaterial({color:0xffb55d});
  const light = new T.MeshBasicMaterial({color:0xffca7c});
  const veins = new T.MeshLambertMaterial({color:0x5e172c, emissive:0x23020a});
  const pupil = new T.MeshBasicMaterial({color:0xff483b});
  const batches = new Map();
  const v = (x,y,h) => new T.Vector3(x,h,z(y));
  // All immovable pieces, including the small architecture, share one
  // indexed buffer per material. They are never rebuilt in the frame loop.
  function append(geometry, m) {
    if (!batches.has(m)) batches.set(m,{p:[],n:[],uv:[],i:[]});
    const a=batches.get(m), start=a.p.length/3;
    const {position,normal,uv}=geometry.attributes;
    a.p.push(...position.array); a.n.push(...normal.array); a.uv.push(...uv.array);
    if(geometry.index) for (const i of geometry.index.array) a.i.push(start+i);
    else for(let i=0;i<position.count;i++) a.i.push(start+i);
    geometry.dispose();
  }
  function block(x,y,w,d,h,m,b=0) {
    const g=new T.BoxGeometry(w,h,z(d));
    if (m.name?.startsWith('yinwu/')) mat.uvBox?.(g,w,h,z(d),m.name.split('/')[1]);
    // Use the unbroken centre of a single granite slab for each tread:
    // otherwise a row of mortar seams repeats along the stair like a ladder.
    if (m===paving && Math.min(d,w)<14 && Math.max(d,w)>100) {
      const uv=g.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setXY(i,.018+.09*uv.getX(i)*256/w,.05+.038*uv.getY(i)*256/z(d));
    }
    if (m===roof && d>w) {
      const {uv,normal}=g.attributes;
      for(let i=0;i<uv.count;i++) if(Math.abs(normal.getY(i))>.5)
        uv.setXY(i,uv.getY(i)*.5,uv.getX(i)*2);
    }
    append(g.translate(x,b+h/2,z(y)),m);
  }
  function pole(x,y,r1,r2,b,h,m,n=8) {
    append(new T.CylinderGeometry(r2,r1,h,n).translate(x,b+h/2,z(y)),m);
  }
  function orb(x,y,h,w,d,l,m,segments=8) {
    append(new T.SphereGeometry(1,segments,5).scale(w,l,z(d)).translate(x,h,z(y)),m);
  }
  function beam(a,b,r,m,r2=r,n=5) {
    const axis=b.clone().sub(a);
    const p=a.clone().add(b).multiplyScalar(.5);
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.clone().normalize());
    append(new T.CylinderGeometry(r2,r,axis.length(),n,1,true).applyQuaternion(q).translate(p.x,p.y,p.z),m);
  }
  // Curved tiled roof. The ridge is shorter than the eaves; its hips and the
  // wings of the flying eaves turn up in two axes, not a rotated flat plane.
  function canopy(x,y,width,depth,bottom,rise,wing,turn=false) {
    const cols=24, rows=7;
    const at=(dx,dy,h)=>turn?v(x-dy,y+dx,h):v(x+dx,y+dy,h);
    const P=(u,t,side,dy=0)=>at(u*width*(.397+.103*t),side*depth*.5*t,
      bottom+rise*(1-t)**1.65+wing*u**4*(.46+.54*t*t)+dy);
    for(const side of sides){
      const xyz=[],uv=[],indices=[];
      for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++){
        const u=i/cols*2-1,t=j/rows;
        xyz.push(...P(u,t,side).toArray()); uv.push(i/cols*(width>350?2:1),1-t);
        if(i<cols&&j<rows) {
          const k=j*(cols+1)+i, l=k+cols+1;
          indices.push(...(side===1?[k,l,k+1, k+1,l,l+1]:[k,k+1,l, k+1,l+1,l]));
        }
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setIndex(indices);g.computeVertexNormals();append(g,roof);
      for(let i=0;i<cols;i++){
        const u=i/12-1;
        beam(P(u,1,side,-3),P(u+1/12,1,side,-3),5,ink);
        beam(P(u,1,side,1),P(u+1/12,1,side,1),1.7,ridge);
        if(side===1) {
          beam(P(u,0,1),P(u+1/12,0,1),5,ridge);
          beam(P(u,0,1,4),P(u+1/12,0,1,4),1.3,gold);
        }
      }
      for(const edge of sides){
        for(let j=0;j<rows;j++) beam(P(edge,j/rows,side,1),P(edge,(j+1)/rows,side,1),4,ridge);
        // Enclose the end gables for the freely rotating model viewer.
        const pos=[],tex=[],faces=[];
        for(let j=0;j<=rows;j++){
          const t=j/rows,a=P(edge,t,side), b=a.clone(); b.y=bottom-6;
          pos.push(...a.toArray(),...b.toArray());tex.push(t,(a.y-bottom+6)/80,t,0);
          const k=j*2;
          if(j<rows)faces.push(k,k+1,k+2,k+2,k+1,k+3);
        }
        const gable=new T.BufferGeometry();
        gable.setAttribute('position',new T.Float32BufferAttribute(pos,3));
        gable.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
        gable.setIndex(faces);gable.computeVertexNormals();append(gable,roof);
        const a=P(edge,1,side,1), b=at(edge*(width/2+9),side*(depth/2+3),a.y+14);
        beam(a,b,4,ridge,.8);
        if(side===1){
          const c=P(edge,0,1),d=at(edge*(width*.397+11),0,c.y+14);
          beam(c,d,7,ridge,3);beam(d,at(edge*(width*.397+6),0,d.y+8),3,gold,.8);
          // Bronze corner bells sit below each upturned wing.
          const hook=at(edge*(width/2-10),depth/2,0), bx=hook.x,by=hook.z/z(1);
          const h=P(edge*.94,1,1,-4).y;
          pole(bx,by,1,1,h-16,16,gold);
          pole(bx,by,5,2,h-22,6,gold);
          pole(bx,by,1,1,h-27,5,ink);
        }
      }
    }
  }
  function plaque(x,y,h,w,label){
    block(x,y,w+6,6,33,gold,h-16.5);
    block(x,y+2,w+2,5,30,ink,h-15);
    if(typeof document==='undefined') return;
    const c=document.createElement('canvas'); c.width=480;c.height=112;
    const g=c.getContext('2d');
    if(!g)return;
    g.fillStyle='#1b1518';g.fillRect(0,0,c.width,c.height);
    g.strokeStyle='#c5995f';g.lineWidth=4;g.strokeRect(6,6,468,100);
    g.font='bold 76px "Noto Serif CJK SC","Songti SC","SimSun",serif';
    g.textBaseline='middle';g.textAlign='center';g.fillStyle='#ffd583';
    Array.from(label).forEach((s,i)=>g.fillText(s,240+(i-(label.length-1)/2)*100,56));
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    const plaque=new T.Mesh(new T.PlaneGeometry(w,29),new T.MeshBasicMaterial({map}));
    plaque.position.copy(v(x,y+5,h));plaque.rotation.x=-.42;
    plaque.position.z+=6;F.add(plaque);
  }
  function lamp(x,y,h) {
    pole(x,y,.85,.85,h+12,25,ink);
    orb(x,y,h,11,9,14,lantern,10);
    for(const sign of sides)pole(x,y,7,7,h+sign*13-1.6,3.2,gold);
    pole(x,y,2.4,.5,h-30,16,lacquer);
    pole(x,y,2,2,h-19,2,gold);
  }
  function post(x,y,b,h,m=lacquer) {
    block(x,y,26,21,5,paving,b);
    pole(x,y,12,9,b+5,8,stone);
    pole(x,y,8.5,7,b+12,h-12,m,12);
    for(const dy of [14,h-7])pole(x,y,9,9,b+dy,3,gold);
    block(x,y,24,23,8,darkWood,b+h);
    block(x,y,37,17,5,lacquer,b+h+8);
    block(x,y,17,36,5,jade,b+h+13);
  }
  function doors(x,y,b,w,h) {
    block(x,y,w+10,7,h+5,ink,b);
    for(const sign of sides){
      const dx=x+sign*w/4;
      block(dx,y+4,w/2-3,5,h-2,lacquer,b);
      for(const dy of [4,h-10])block(dx,y+7,w/2-3,4,5,darkWood,b+dy);
      for(let j=0;j<4;j++)for(let i=0;i<3;i++){
        const p=x+sign*w*(.078+i*.162),q=b+h*(.18+.205*j);
        orb(p,y+7,q,1.8,1.4,1.8,gold,5);
      }
      const ringX=x+sign*w*.115;
      orb(ringX,y+8,b+h*.48,5,2,5,metal);
      append(new T.TorusGeometry(4,1,4,9).translate(ringX,b+h*.43,z(y+10)),gold);
    }
  }
  // Enclosure and approach. The street controller draws the traveller at the
  // original screen coordinates, so these two walkable runs rise by only 5.
  block(1996,350,474,710,9,paving,-4);
  block(mid,12,464,20,83,lacquer,5);
  block(mid,12,470,24,9,roof,88);
  for (const x of [1761,2222]) {
    const runs=x===1761?[[184,368],[629,161]]:[[350,710]];
    for(const [y,d] of runs){
      block(x,y,25,d,20,brick,5);block(x,y,21,d,65,lacquer,25);
      block(x,y,35,d+4,7,ink,90);block(x,y,39,d+4,8,roof,97);
      block(x,y,7,d+4,4,ridge,105);
    }
  }
  for(const side of sides){
    const x=mid+side*162;
    block(x,689,161,27,23,brick,5);
    block(x,689,161,21,70,lacquer,28);
    block(x,689,161,34,7,darkWood,98);block(x,689,161,42,9,roof,105);
    block(x,688,161,7,6,ridge,114);
    for(const dx of [109,231])block(mid+side*dx,692,11,25,87,darkWood,12);
  }
  // West opening at (1700,462), not a second decorative wall across the route.
  for(let i=0;i<8;i++){
    const x=1689+9*i,b=.7+.58*i;
    block(x,459,9,157,b+1,paving,-1);
    block(x-3.8,459,1.3,157,.6,ridge,b);
  }
  for(const y of [373,547]){
    post(1761,y,2,92);
    block(1720,y,76,10,8,stone,4);
    block(1741,y,45,6,6,darkWood,121);
    lamp(1727,y+3,96);
  }
  block(1761,460,14,192,11,darkWood,99);
  block(1761,460,24,205,8,jade,110);
  canopy(1762,460,220,45,119,27,13,true);
  // Two flights on the south approach open on to the lower riverside lane.
  block(1999,823,470,251,3.35,paving,-3);
  for(const [x,y,d,w,b] of [[1992,704,99,171,3],[2004,869,102,181,.65]]) {
    for(let i=0;i<8;i++){
      const sh=b+(7-i)*.29,sy=y+(i+.5)*d/8;
      block(x,sy,w,d/8,sh+1,paving,-1);
      block(x,sy+d/16-1.4,w,2,.65,ridge,sh);
      for(const side of sides){
        // Keep raised masonry outside both overlapping walk boxes.
        const edge=side<0?1901:(x===1992?2085:2102);
        block(edge,sy,12,d/8,12+(7-i)*1.3,stone,sh);
      }
    }
  }
  for(const side of sides){
    block(2004+side*164,927,124,43,14,brick,1);
    block(2004+side*164,927,129,45,4,stone,15);
    post(mid+side*77,695,5,116);
    lamp(mid+side*110,713,72);
  }
  doors(mid,681,5,131,90);
  block(mid,694,194,24,31,lacquer,94);
  block(mid,695,209,35,7,jade,125);
  block(mid,675,187,58,11,darkWood,132);
  block(mid,667,169,10,30,darkWood,102);
  for(const a of sides) {
    block(mid+a*75,663,18,38,94,lacquer,8);
    block(mid+a*75,655,24,22,10,stone,5);
  }
  plaque(mid,711,108,103,'阴雾古寺');
  canopy(mid,671,254,94,146,43,26);
  // Main hall on a deeply raised, non-walkable foundation.
  block(mid,134,323,190,40,brick,4);
  block(mid,134,337,193,8,stone,44);
  block(mid,115,292,153,130,lacquer,52);
  block(mid,127,307,185,11,darkWood,182);
  block(mid,127,319,185,6,jade,188);
  for(const a of sides){
    for(let j=0;j<4;j++)block(mid+a*146,45+j*47,8,11,130,darkWood,52);
    for(const h of [57,76,150,171])block(mid+a*146,115,8,156,5,timber,h);
    for(const dx of [46,133])block(mid+a*dx,36,12,8,130,darkWood,52);
  }
  for(const h of [57,76,150,171])block(mid,35,290,8,5,timber,h);
  block(mid,194,292,11,8,darkWood,57);
  for(const side of sides){
    const x=mid+side*96;
    block(x,194,63,12,78,darkWood,76);
    block(x,201,55,4,68,light,81);
    for(let j=-3;j<=3;j++)block(x+7*j,205,3,4,70,timber,80);
    for(let j=0;j<=4;j++)block(x,205,57,5,3,timber,83+16*j);
    for (const offset of [56,139]) post(mid+side*offset,215,52,118);
    lamp(mid+side*151,232,137);
  }
  doors(mid,198,52,94,96);
  block(mid,212,330,30,19,darkWood,155);
  block(mid,212,348,39,7,jade,174);
  plaque(mid,233,157,125,'大雄宝殿');
  canopy(mid,138,414,206,192,94,39);
  for(let i=0;i<9;i++){
    block(mid,236+i*10,122,10,47-5*i,paving,4);
    block(mid,240+i*10,126,2.5,2,ridge,49-5*i);
  }
  for(const side of sides){
    beam(v(mid+side*68,226,56),v(mid+side*68,326,10),8,stone);
  }
  // Pair of crouching carved guardians; square plinths at the stair flanks.
  for(const side of sides) {
    const x=mid+side*117, y=303;
    block(x,y,51,42,8,paving,5);block(x,y,39,32,15,brick,13);
    block(x,y,47,39,5,stone,28);
    orb(x,y-5,47,14,12,18,stone);
    for(const a of sides) {
      orb(x+8*a,y+8,37,6,7,5,stone);
      pole(x+8*a,y+6,4,5,35,17,stone);
      orb(x+9*a,y-7,70,6,6,6,stone);
    }
    orb(x,y,63,16,11,14,paving);
    orb(x,y+7,61,12,9,12,stone);
    for (const a of sides)orb(x+5*a,y+14,64,2.4,1.7,2,ink,6);
    orb(x,y+15,59,4,3,3,ink,6);
    for(let i=0;i<6;i++)orb(x+14*Math.cos(i*1.2),y+2,64+12*Math.sin(i*1.2),5,6,4,stone,6);
  }
  // Raised bronze censer, paired ears and ember sticks.
  const cy=434;
  pole(mid,cy,45,45,5,4,stone,12);
  pole(mid,cy,38,35,9,4,paving,12);
  for(const dx of [-17,0,17])pole(mid+dx,cy+(dx?-6:12),4,5,13,14,metal);
  pole(mid,cy,18,29,25,18,jade,16);
  pole(mid,cy,29,25,43,8,jade,16);
  pole(mid,cy,31,31,50,5,gold,16);
  pole(mid,cy,26,26,55,1,ink,16);
  for(const side of sides){
    const a=v(mid+side*24,cy,39),b=v(mid+side*37,cy,49),c=v(mid+side*36,cy,64);
    beam(a,b,2.8,gold);beam(b,c,2.5,gold);beam(c,v(mid+side*30,cy,64),2.5,gold);
  }
  for(let i=-2;i<=2;i++){
    const end=v(mid+i*6,cy+Math.cos(i*3)*4,85-i*i*2);
    beam(v(mid+i*4,cy,54),end,.95,lacquer);
    orb(end.x,end.z/z(1),end.y,1.4,1.3,1.8,coal,5);
  }
  for(const a of sides)for(const [x,y] of [[62,451],[81,325]]){
    block(mid+a*x,y,30,21,5,metal,5);
    for(let i=0;i<3;i++){
      const h=15+i*6, dx=mid+a*(x+9*(i-1)), dy=y+(i%2)*6;
      pole(dx,dy,3.8,3.5,10,h,lacquer);
      pole(dx,dy,2.5,.1,10+h,7,coal,6);
    }
  }
  // Twin windswept pines and old stone lanterns frame the south landings.
  for(const a of sides){
    const x=mid+169*a,y=836;
    block(x,y,84,67,17,brick,1);block(x,y,89,70,5,stone,18);
    block(x,y,76,59,3,foliage,23);
    const knots=[v(x,y,23),v(x+14*a,y,50),v(x-9*a,y,86),v(x+8*a,y-5,119)];
    for(let k=0;k<3;k++)beam(knots[k],knots[k+1],9-2*k,darkWood,7-2*k);
    for(let i=0;i<3;i++) {
      const tx=x+[-39,34,6][i]*a, ty=y+[8,-7,-11][i],th=78+23*i;
      beam(knots[i+1],v(tx,ty,th),5,timber,2);
      for(let j=0;j<5;j++){
        const g=new T.IcosahedronGeometry(1,0).scale(25,12,20);
        append(g.translate(tx+21*Math.cos(j*2.39),th+(j===0?9:0),z(ty+Math.sin(j*2.39)*11)),foliage);
      }
    }
    const sx=mid+a*136,sy=951;
    block(sx,sy,32,26,5,stone);pole(sx,sy,10,6,5,20,paving);
    block(sx,sy,25,24,4,stone,25);block(sx,sy,17,15,14,light,29);
    for(const i of sides)for(const j of sides)block(sx+i*9,sy+j*8,3,3,15,paving,29);
    pole(sx,sy,22,4,43,11,ridge,8);orb(sx,sy,56,4,4,4,stone);
  }
  // The upper roof grows curved, ink-dark vines in phases three and four.
  // They are set into the roof, never into the pedestrian or interaction zones.
  for (const a of sides)for(let j=0;j<3;j++) {
    const x=mid+a*(72+29*j);
    const path=new T.CatmullRomCurve3([
      v(x,233,202),v(x+9*a,250,184),v(x-7*a,248,161-j*9),
      v(x+17*a,257,124-j*8),v(x+22*a,244,135-j*8)
    ]);
    append(new T.TubeGeometry(path,16,3+j*.5,6,false),veins);
    orb(x+22*a,244,135-j*8,3,2,6,pupil,6);
  }
  for(const [m,{p,n,uv,i}] of batches) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(i);
    const mesh=new T.Mesh(g,m);
    mesh.castShadow=!m.isMeshBasicMaterial;mesh.receiveShadow=true;
    mesh.name='Ancient temple · '+(m.name||'carved detail');
    if(m===lantern)registerLamp?.(mesh);
    if(m===veins || m===pupil)mesh.visible=false;
    F.add(mesh);
  }
  batches.clear();
  const shades=F.children.filter(o=>o.material===veins||o.material===pupil);
  const smoke=new T.BufferGeometry(),positions=new T.BufferAttribute(new Float32Array(36*3),3);
  positions.setUsage(T.DynamicDrawUsage);
  smoke.setAttribute('position',positions);
  const vapor=new T.Points(smoke,new T.PointsMaterial({
    size:3.4, color:0xeee9dc, transparent:true, opacity:.38, depthWrite:false, sizeAttenuation:false
  }));
  vapor.position.copy(v(mid,cy,86)); vapor.frustumCulled=false;
  F.add(vapor);
  let current=-1;
  return (time,stage)=>{
    if(stage!==current) {
      current=stage;
      for(const o of shades)o.visible=stage>=2;
      light.color.setHex([0xdcb98a,0xffc374,0xe04a35,0x56556b][stage]);
      coal.color.setHex([0xffad44,0xffc96b,0xff5544,0x54485b][stage]);
      vapor.material.color.setHex([0xdcd2c3,0xcef1e4,0xff8877,0x9889c1][stage]);
      vapor.visible=stage!==3;
    }
    if(stage>=2)pupil.color.setRGB(1,.08+.04*Math.sin(time*2),.05);
    if(stage===3)return;
    for(let i=0;i<positions.count;i++){
      const u=(time*.27+(i%18)/18)%1, d=i<18?-1:1;
      positions.setXYZ(i,d*5+u*(10+8*Math.sin(11*u+time*1.5+d)),u*74,3*Math.sin(u*6+d));
    }
    positions.needsUpdate=true;
  };
}
