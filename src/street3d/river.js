// The street's southern edge only. All horizontal coordinates here are map
// coordinates unless inside a model builder, where they are Three world units.
export function addRiver({T, scene, mat, z}) {
  const quay = new T.Group();
  quay.name = 'street:canal';
  scene.add(quay);
  const waterLevel = -23;
  const up = new T.Vector3(0, 1, 0);
  const P = (x, y, h) => [x, h, z(y)];
  const plankMaterial=mat.plank||mat.timber, stoneMaterial=mat.stone||mat.paving;
  const planks=plankMaterial.clone();
  const edges=stoneMaterial.clone();
  edges.color.setHex(0x9aa9ad);
  const dampBrick=mat.brick.clone();
  dampBrick.color.setHex(0x818781);
  const moss=new T.MeshStandardMaterial({color:0x3a4e35,roughness:1});
  const rope=new T.MeshStandardMaterial({color:0x987452,roughness:.95});
  const aliases={dampPlank:mat.plank?'plank':'timber',edgeStone:mat.stone?'stone':'paving',dampBrick:'brick'};
  const overrides={dampPlank:planks,edgeStone:edges,dampBrick,moss,rope};
  const stageUniform={value:0};
  const clones=[[planks,plankMaterial],[edges,stoneMaterial],[dampBrick,mat.brick]];
  function refreshLocalTextures() {
    for (const [local,source] of clones) for (const key of ['map','normalMap','roughnessMap']) {
      if(local[key]!==source[key]) { local[key]=source[key]; local.needsUpdate=true; }
    }
  }
  planks.onBeforeCompile=shader=>{
    shader.uniforms.landingStage=stageUniform;
    shader.vertexShader='varying vec3 landingPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n landingPosition=position;');
    shader.fragmentShader='varying vec3 landingPosition;\n uniform float landingStage;\n'+shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        vec2 wood=landingPosition.xz;
        float blackEdge=smoothstep(1410.0,1445.0,wood.y)+1.0-smoothstep(1341.0,1355.0,wood.y);
        float board=sin(wood.x*.231+sin(wood.x*.12)*2.6);
        diffuseColor.rgb*=1.0-blackEdge*.31+board*.061;
        float pool=1.0-smoothstep(7.0,97.0,length((wood-vec2(1232.0,1344.0))*vec2(.59,1.05)));
        float dark=step(.5,landingStage)*(1.0-.74*step(2.5,landingStage));
        totalEmissiveRadiance+=vec3(.26,.086,.019)*pool*pool*dark*(.91+.09*board);
      `);
  };
  planks.customProgramCacheKey=()=> 'ink-damp-landing';


  // Each movable object owns one draw per material, not one per plank/rib.
  function builder(parent) {
    const chunks = new Map();
    function target(key) {
      if (!chunks.has(key)) chunks.set(key, {pos: [], uv: []});
      return chunks.get(key);
    }
    function put(key, geo) {
      const {pos,uv} = target(key);
      const {position:p,uv:t} = geo.attributes;
      const n = geo.index ? geo.index.count : p.count;
      for (let i=0;i<n;i++) {
        const j=geo.index ? geo.index.getX(i) : i;
        pos.push(p.getX(j), p.getY(j), p.getZ(j));
        uv.push(t.getX(j), t.getY(j));
      }
      geo.dispose();
    }
    function block(key, [x,h,s], w, height, d, q) {
      const geo = new T.BoxGeometry(w,height,d);
      if (mat.uvBox) mat.uvBox(geo,w,height,d,aliases[key]||key);
      // Continue the stone pattern between successive risers; sample a
      // different stretch of the grain on each sawn board.
      const uv = geo.attributes.uv;
      const isStone=key==='paving'||key==='edgeStone';
      if (isStone||key==='timber'||key==='darkWood'||key==='dampPlank') {
        const [u,v]=mat.size?.(aliases[key]||key)||[256,256];
        const a=isStone?(x-w/2)/u:Math.sin(x*1.3);
        const b=isStone?(z(1076)-s-d/2)/v:Math.cos(x*1.9);
        for (let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)+a,uv.getY(i)+b);
      }
      if (q) geo.applyQuaternion(q);
      put(key,geo.translate(x,h,s));
    }
    function beam(key,a,b,size,depth=size) {
      const axis = new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a));
      const length=axis.length();
      if (length<.001) return;
      block(key,a.map((v,i)=>(v+b[i])*.5),size,length,depth,
        new T.Quaternion().setFromUnitVectors(up,axis.normalize()));
    }
    function post(key, [x,h,s], radius, height, top=radius) {
      put(key,new T.CylinderGeometry(top,radius,height,10).translate(x,h,s));
    }
    function quad(key,a,b,c,d) {
      const {pos,uv}=target(key);
      const [u,v]=mat.size?.(aliases[key]||key) || [100,100];
      for (const p of [a,b,c,a,c,d]) {
        pos.push(...p);
        uv.push((p[0]+170)/u,(p[2]+p[1]*.75+80)/v);
      }
    }
    function finish() {
      for (const [key,{pos,uv}] of chunks) {
        const g = new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
        g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
        g.computeVertexNormals();
        const m = new T.Mesh(g,overrides[key]||mat[key]);
        m.name = parent.name+':'+key;
        m.receiveShadow = true;
        parent.add(m);
      }
      chunks.clear();
    }
    return {block,beam,post,quad,finish};
  }

  function lantern(b,[x,h,s],r) {
    const anchor = dy => [x,h+r*dy,s];
    b.post('lantern',anchor(0),r,1.52*r);
    b.post('lantern',anchor(.89),r,.32*r,.62*r);
    b.post('lantern',anchor(-.89),.62*r,.32*r,r);
    for (const dir of [-1,1]) {
      b.post('darkWood',anchor(dir*1.11),.66*r,.18*r);
      b.post('gold',anchor(dir*.74),r*1.02,.08*r);
    }
    b.post('lacquer',anchor(-1.64),.16*r,.92*r,.07*r);
    for (let i=0;i<8;i++) {
      const a=i*Math.PI/4;
      b.block('lacquer',[x+Math.sin(a)*r*.99,h,s+Math.cos(a)*r*.99],.5,1.56*r,.5);
    }
  }

  // Three entry intervals coincide with STREET_WALK_RECTS, including the two
  // narrow side connections. Neither posts nor rails close the ferry exit.
  function buildQuay() {
    const b = builder(quay);
    const slab=(key,x1,x2,y1,y2,bottom,top)=>
      b.block(key,P((x1+x2)/2,(y1+y2)/2,(top+bottom)/2),x2-x1,top-bottom,z(y2-y1));
    slab('dampBrick',-360,2600,1054,1076,-38,-.3);
    for (const [a,c] of [[-360,1142],[1245,1410],[1558,1758],[1860,2600]]) {
      const n=Math.ceil((c-a)/67);
      for(let i=0;i<n;i++){
        const x=a+(c-a)*i/n, w=(c-a)/n;
        slab('edgeStone',x+.45,x+w-.45,1065,1079,-5,2+(i%3)*.27);
        const chips=Math.abs(Math.sin(i*3.81+x));
        slab('dampBrick',x+chips*19,x+chips*19+12,1075,1078.5,-15,-10-chips);
        if(chips>.39) {
          for (let k=0;k<5;k++) {
            const lo=x+k*5+2*Math.sin(chips*9+k*4.1), height=Math.abs(Math.cos(lo*1.18))*2.5;
            slab('moss',lo,lo+4+chips*2,1077.4,1079.4,-22.8,-20+height);
          }
          slab('moss',x+21,x+27+chips*21,1076.8,1078,-14,-13.4);
        }
      }
      slab('darkWood',a,c,1075,1076.6,-22,-19);
      for (let x=a+22;x<c-12;x+=137) {
        b.post('dampBrick',P(x,1080,-8),7.8,31,6.9);
        b.post('edgeStone',P(x,1080,8),8,3.5);
        b.post('metal',P(x,1080,1),7.6,1.8);
      }
    }
    // Thin risers give a readable scalloped edge from above; the deck surface
    // itself stays on the player's ground plane, rather than sinking the feet.
    for(const [a,c,end] of [[1142,1245,1126],[1410,1558,1098],[1758,1860,1126]]){
      const n=end===1098 ? 4:6;
      const start=1076, rise=5/n;
      slab('dampBrick',a,c,start,end,-34,-.8);
      for(let i=0;i<n;i++){
        const y=start+(end-start)*i/n, d=(end-start)/n, h=(n-i)*rise;
        slab('edgeStone',a+.6,c-.6,y,y+d-.45,-1,h);
        slab('brick',a+.6,c-.6,y+d-.45,y+d,-1,h-.3);
      }
      for(const side of [a-3.5,c+3.5]) {
        if ((side>1245&&side<1250)||(side>1750&&side<1758)) continue;
        b.beam('paving',P(side,1075,8),P(side,end,2),7);
      }
    }
    slab('darkWood',1228,1770,1096,1184,-9,-.8);
    // Vary board widths, nail patterns and grain direction, but keep their
    // edges level. The round-topped posts sit outside the walkable boundary.
    const end=1770;
    for(let i=0,x=1228;x<end;i++) {
      let w=14+(i*13%7);
      if(end-x<w+8) w=end-x;
      slab('dampPlank',x+.7,x+w-.7,1096,1184,-2,.2+(i%3)*.06);
      for(const y of [1102,1178]) b.post('metal',P(x+w*.37,y,.48),.92,.32);
      x+=w;
    }
    for(const y of [1102,1179]) slab('darkWood',1222,1775,y-4,y+4,-15,-7);
    for(const x of [1236,1402,1573,1763]) {
      b.post('darkWood',P(x,1187,-9),8.4,46,7.8);
      b.post('timber',P(x,1187,14),7.8,1.6);
      for(const h of [3,5.1,7.2]) b.post('rope',P(x,1187,h),8.4,1.45);
      b.beam('darkWood',P(x+(x===1236?35:-35),1180,-9),P(x,1186,-24),6);
    }
    // Wrapped fishing gear at the back of the landing, in the recessed
    // strip between the walkable thoroughfare and planks.
    slab('darkWood',1626,1741,1076,1097,-10,-.2);
    for (const [x,r,h] of [[1641,8,17],[1663,9,20],[1708,9,14],[1729,8,17]]) {
      b.post('timber',P(x,1087,h/2),r,h,r*.82);
      for(const f of [.18,.83]) b.post('metal',P(x,1087,h*f),r*(1.05-.16*f),1.45);
      b.post('gold',P(x,1087,h+.5),r*.85,1);
      b.post('darkWood',P(x,1087,h+1.1),r*.62,.42);
    }
    const mast=P(1259,1085,0);
    b.post('brick',[mast[0],-11,mast[2]],10,38,9);
    // High enough for the full-size explorer to pass below the tassel.
    b.post('darkWood',[mast[0],66,mast[2]],5.1,127,4.2);
    b.post('gold',[mast[0],126,mast[2]],5,3.1);
    b.beam('timber',P(1219,1085,120),P(1269,1085,120),5);
    b.beam('darkWood',P(1259,1085,95),P(1238,1085,119),3.7);
    b.beam('metal',P(1230,1085,119),P(1230,1085,108),1.3);
    lantern(b,P(1230,1085,96),10);
    // The east boat is tied to a bollard; a sagging line trails to its stern.
    b.beam('rope',P(1763,1187,5),P(1783,1195,-7),1.6);
    b.beam('rope',P(1783,1195,-7),P(1804,1193,-4),1.6);
    b.finish();
  }

  // A hull made from curved strakes, a gold trim, cross-seats, and a ribbed
  // bamboo awning. It can be viewed end-on during a turn, not a flat sprite.
  function buildSkiff(name) {
    const hull = new T.Group();
    hull.name=name;
    quay.add(hull);
    const b=builder(hull);
    const shape=[[-94,1.4,11],[-75,13,5],[-47,21,1],[-8,23,0],[31,22,0],[60,17,2],[82,9,7],[96,1.4,14]];
    const rail=([x,w,h],side,f)=>[x, h+f*18-4,side*w*(.64+.36*f)];
    for(let i=1;i<shape.length;i++){
      const a=shape[i-1], c=shape[i];
      for(const side of [-1,1]) {
        for(let j=0;j<3;j++) {
          const u=j/3,v=(j+1)/3;
          const points=[rail(a,side,u),rail(c,side,u),rail(c,side,v),rail(a,side,v)];
          if(side<0) points.reverse();
          b.quad(j===1?'timber':'darkWood',...points);
          b.beam(j===2?'timber':'darkWood',rail(a,side,v),rail(c,side,v),j===2?1.7:1);
        }
      }
      b.quad('timber',rail(a,-1,.7),rail(a,1,.7),rail(c,1,.7),rail(c,-1,.7));
    }
    for(const x of [-62,-22,17,51,70]) b.block('darkWood',[x,14.8,0],7,2.4,Math.abs(x)>60?25:36);
    for(const x of [-43,34]) for(const side of [-1,1]) {
      b.block('timber',[x,17,19*side],2.5,17,2.5);
    }
    const curve=(x,i)=>{
      const theta=Math.PI*(i/12-.5);
      return [x,23+21*Math.cos(theta),21*Math.sin(theta)];
    };
    for(let i=0;i<12;i++){
      b.quad('roof',curve(-47,i),curve(-47,i+1),curve(38,i+1),curve(38,i));
      for(const x of [-47,-25,-4,17,38])
        b.beam(x===-47||x===38?'timber':'darkWood',curve(x,i),curve(x,i+1),1.75);
    }
    for(const side of [-1,1]) b.block('darkWood',[-4.5,22,21*side],88,3,3);
    b.beam('timber',[61,14,-9],[61,45,-9],2.2);
    b.beam('timber',[59,43,-9],[77,43,-9],2.3);
    b.beam('metal',[72,43,-9],[72,40,-9],1.2);
    lantern(b,[72,34,-9],5.3);
    b.beam('timber',[-66,17,5],[-110,1,38],2.6);
    b.beam('darkWood',[-105,3,34],[-115,-1,43],4.8);
    b.finish();
    return hull;
  }

  buildQuay();
  const ferry=buildSkiff('street:ferry');
  const moored=ferry.clone();
  moored.name='street:east-boat';
  moored.rotation.y=.13;
  moored.position.set(1896,waterLevel,z(1182));
  quay.add(moored);
  ferry.scale.setScalar(.84);


  // Keep this surface driven by the same water texture object as the other
  // materials; a runtime replacement is picked up on the next frame.
  const water=new T.PlaneGeometry(3000,z(440),32,9);
  water.rotateX(-Math.PI/2);
  water.translate(1120,waterLevel-.62,z(1292));
  const u={
    clock:{value:0}, phase:stageUniform, 
    punt:{value:new T.Vector4()}, mooring:{value:new T.Vector4(1896,z(1182),Math.cos(.13),-Math.sin(.13))},
    speed:{value:0}, waterGrain:{value:mat.water.map}
  };
  const plane=new T.Mesh(water,new T.ShaderMaterial({
    uniforms:u,fog:false,
    vertexShader:`
      varying vec2 p;
      uniform float clock;
      void main() {
        vec3 v=position;
        p=v.xz;
        v.y+=.36*sin(v.z*.095+clock*1.1+sin(v.x*.044))+.31*sin(v.x*.077-clock*.79);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
      }
    `,
    fragmentShader:`
      varying vec2 p;
      uniform float clock, phase, speed;
      uniform vec4 punt, mooring;
      uniform sampler2D waterGrain;
      float hash(vec2 x) {
        vec3 q=fract(x.xyx*vec3(.1031,.103,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise2(vec2 x) {
        vec2 uv=fract(x), i=floor(x);
        uv=uv*uv*(3.-2.*uv);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),uv.x),
                   mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),uv.x),uv.y);
      }
      float ellipse(vec2 v,vec2 origin,vec2 radii) {
        return 1.-smoothstep(.11,1.,length((v-origin)/radii));
      }
      // Shape glints on the plane at and beyond each light's position.
      float lightColumn(vec2 v,vec2 origin,float width,float len,float wave,float chips) {
        vec2 q=v-origin;
        float along=q.y/len;
        float x=q.x+wave*(.24+clamp(along,0.,1.)*.8);
        float taper=mix(.62,1.35,clamp(along,0.,1.));
        float column=exp(-abs(x)/(width*taper));
        float flakes=pow(max(0.,chips*.66+.25+.095*wave),3.1);
        float strength=smoothstep(-.14,.11,along)*(1.-smoothstep(.2,1.18,along));
        return column*strength*(.10+flakes*.85);
      }
      // Local boat space: wake is trailing in heading, with a finer parallel
      // rib that fades out as the skiff slows at either end of the canal.
      vec2 boat(vec2 v,vec4 b,float scale,float strength,float wave,float chips) {
        vec2 q=(v-b.xy)/scale;
        vec2 nw=vec2(-b.w,b.z);
        vec2 f=vec2(dot(q,b.zw),dot(q,nw));
        float along=clamp((-f.x-35.)/178.,0.,1.);
        float d=abs(f.y)-(13.+along*58.+wave*.47);
        float primary=1.-smoothstep(.8,2.1,abs(d));
        float second=1.-smoothstep(.6,1.45,abs(d-3.6));
        float foam=(primary+second*.36)*sin(3.141593*along)*strength*(.15+.85*chips);
        float curl=ellipse(vec2(f.x,f.y-wave*.28),vec2(-87.,0.),vec2(28.,12.))*max(0.,chips-.21)*.35*strength;
        float shadow=ellipse(vec2(f.x,f.y),vec2(-2.,0.),vec2(103.,27.));
        return vec2(foam+curl,shadow);
      }
      void main() {
        vec2 v=floor(p*1.16)/1.16;
        float t=clock, dusk=step(.5,phase), curse=step(1.5,phase)*(1.-step(2.5,phase)), silence=step(2.5,phase);
        float swell=noise2(v*vec2(.014,.058)+vec2(t*.07,-t*.1));
        float swell2=noise2(v*vec2(.008,.104)+vec2(-t*.14,t*.11));
        float sweep=sin(v.y*.25-t*.79+5.2*swell2)*3.7+sin(v.y*.41+t*.91+v.x*.017)*2.65;
        float wave=sweep+(swell-.5)*11.;
        float chips=noise2(vec2((v.x+wave)*.046,v.y*.46)+vec2(t*.18,.11*t));
        float wavescale=noise2(vec2((v.x+wave*.66)*.031,v.y*.085)+vec2(-t*.042,t*.084));
        float grain=dot(texture2D(waterGrain,(v+vec2(t*2.+wave*.58,wave*.24))/vec2(384.,192.)).rgb,vec3(.24,.56,.20));
        vec2 a=boat(v,punt,.84,speed,wave,chips)+boat(v,mooring,1.,0.,wave,chips);
        float bankY=1316.+swell*4.4;
        float falloff=max(0.,v.y-bankY);
        float shore=exp(-falloff*.039);
        float dock=ellipse(v,vec2(1499.,1405.),vec2(333.,92.));
        float stepShade=ellipse(v,vec2(1191.,1368.),vec2(86.,30.))+
                        ellipse(v,vec2(1807.,1368.),vec2(86.,30.));
        float murky=min(1.,shore*.89+dock*.85+stepShade*.72+a.y*.78);
        vec3 blue=mix(vec3(.012,.039,.039),vec3(.0046,.010,.019),dusk);
        blue=mix(blue,vec3(.012,.009,.022),curse);
        blue=mix(blue,vec3(.006,.012,.019),silence);
        vec3 sky=mix(vec3(.037,.076,.060),vec3(.009,.029,.044),dusk);
        sky=mix(sky,vec3(.026,.025,.053),curse);
        float surface=swell*.53+swell2*.28+chips*.08+grain*.61;
        vec3 color=(blue+sky*surface)*(1.-murky*.56);
        // A cool, low shore reflection, then soft painterly bands of drifting
        // haze. Neither wipes out the contrast of the tiny near-field crests.
        float glint=clamp((chips-.56)*1.1,0.,1.)*smoothstep(.52,.76,swell2)*(1.-murky);
        float wavelet=1.-smoothstep(.74,1.,abs(sin(v.y*.306-t*.94+5.2*swell2)));
        float fleck=max(0.,chips-.43)*pow(wavescale,2.)*wavelet;
        color+=sky*(glint*.58+fleck*.71);
        color+=vec3(.015,.049,.042)*shore*max(0.,chips-.1)*.11;
        float mistA=noise2(vec2(v.x*.013+t*.067,v.y*.032-t*.024));
        float mistB=noise2(vec2(v.x*.0057-t*.026,v.y*.019+t*.047));
        float fog=pow(mistA,.88)*smoothstep(.26,.81,mistB)*(1.-smoothstep(42.,215.,falloff))*dusk;
        color=mix(color,mix(vec3(.036,.057,.074),vec3(.064,.046,.071),curse),fog*.51);
        vec2 boatLamp=punt.xy+.84*(72.*punt.zw-9.*vec2(-punt.w,punt.z));
        vec2 mooredLamp=mooring.xy+72.*mooring.zw-9.*vec2(-mooring.w,mooring.z);
        float lamps=2.3*lightColumn(v,vec2(1228.,1351.),12.,186.,wave,chips);
        lamps+=.94*lightColumn(v,vec2(678.,1312.),13.,99.,wave,chips);
        lamps+=.56*lightColumn(v,vec2(289.,1312.),10.,88.,wave,chips);
        lamps+=.67*lightColumn(v,boatLamp+vec2(0.,5.),7.,91.,wave,chips);
        lamps+=.79*lightColumn(v,mooredLamp+vec2(0.,5.),8.,111.,wave,chips);
        lamps+=.46*lightColumn(v,vec2(2095.,1316.),9.,84.,wave,chips);
        color+=lamps*mix(vec3(.83,.36,.097),vec3(.62,.20,.088),curse)*(mix(.13,1.,dusk)-silence*.64);
        vec2 cell=floor(v/49.);
        float age=fract(t*.73+hash(cell));
        vec2 ring=mod(v,49.)-vec2(12.,12.)-vec2(hash(cell+1.),hash(cell+3.))*23.;
        float rainOn=step(.49,hash(cell+floor(t*.73+hash(cell))));
        float splash=(1.-smoothstep(.38,1.1,abs(length(ring*vec2(1.,1.09))-(age*11.+.5))))*(1.-age)*rainOn;
        vec3 foam=mix(vec3(.08,.155,.135),vec3(.079,.149,.178),dusk);
        color+=foam*(a.x+.32*splash*dusk)*(1.-fog*.35);
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  }));
  plane.name='street:ink-water';
  quay.add(plane);

  function update(time,stage) {
    const theta=time*.105+.6;
    const x=541+482*Math.sin(theta), y=1178-28*Math.cos(theta);
    const heading=Math.atan2(z(28)*Math.sin(theta),482*Math.cos(theta));
    const bob=Math.sin(2.17*time);
    ferry.position.set(x,waterLevel+.83*bob,z(y));
    ferry.rotation.set(.024*Math.sin(1.47*time),-heading,.011*bob,'YXZ');
    moored.position.y=waterLevel+.55*Math.sin(time*1.9);
    moored.rotation.x=.016*bob;
    u.clock.value=time;
    stageUniform.value=stage;
    u.waterGrain.value=mat.water.map;
    if (planks.map!==plankMaterial.map || edges.map!==stoneMaterial.map || dampBrick.map!==mat.brick.map) refreshLocalTextures();
    u.speed.value=Math.abs(Math.cos(theta));
    u.punt.value.set(x,z(y),Math.cos(heading),Math.sin(heading));
  }
  update(0,0);
  return update;
}
