// 灯下水巷. A world-space field of warm paper, vermilion silk, and aquarium light.
// [map x, map y, height, strength, cyan, vermilion]. Positions match the lamps
// and windows in houses.js, temple.js, river.js. Never projected in screen space.
export const STREET_LAMPS = [
  [1055,295,81,.98],[1245,295,81,.87],[1286,299,68,.86],[1424,299,68,.96],
  [1355,263,61,.8],[1196,281,69,.75],[1582,301,65,.94,1],
  [223,274,99,1,0,1],[397,274,99,1,0,1],[202,925,99,1,0,1],[350,925,99,1,0,1],
  [555,920,88,1,0,1],[813,920,88,1,0,1],[1246,945,108,.67,1],
  [1727,376,96,.89,0,1],[1727,550,96,.89,0,1],
  [1882,713,72,1,0,1],[2102,713,72,1,0,1],[1841,232,137,1,0,1],[2143,232,137,1,0,1],
  [1896,205,115,.56],[2088,205,115,.56],[1856,951,36,.58],[2128,951,36,.58],
  [1911,329,37,.62,0,1],[2073,329,37,.62,0,1],[1930,455,37,.7,0,1],[2054,455,37,.7,0,1],
  [1992,434,83,.36],[1230,1085,96,1],
  [1268,120,87,.72],[1400,120,87,.72],[184,745,74,.8],[394,745,74,.78],
  [856,763,74,.79],[1014,763,74,.76],[1217,768,74,.76],[1387,768,74,.78]
];

// Zenith, lower hemisphere, direct key and fog are independent of the hand lamps.
const THEMES = [
  {fog:0x8eacb5, density:.000094, sky:0xf5eee0, bounce:0xd2b793, ambient:1.98, sun:0xffd58b, key:4.35, fill:0xffd8a5, rim:.45, exposure:1.08, glow:.14, paper:0xffc582, silk:0xff944d, power:.09},
  {fog:0x354659, density:.000242, sky:0xe1e6e9, bounce:0x988d8d, ambient:1.16, sun:0xaaceda, key:1.62, fill:0xffcfac, rim:.18, exposure:.92, glow:1, paper:0xffb863, silk:0xff5820, power:1.34},
  {fog:0x4d3443, density:.000235, sky:0xdeb4c7, bounce:0x955875, ambient:.91, sun:0xbba8ce, key:1.18, fill:0xff6752, rim:.43, exposure:.91, glow:1.10, paper:0xff7f39, silk:0xff411a, power:1.46},
  {fog:0x46536e, density:.000358, sky:0xb3cbf4, bounce:0x5e547c, ambient:.8, sun:0x9ebcfa, key:1.18, fill:0xb7dcff, rim:.21, exposure:.84, glow:.065, paper:0x91b3d8, silk:0xa098c1, power:.025}
];

// One packed light field, in linear space. R,G,B are paper/silk/aquarium
// contributions, and A encodes mean source height so the roofs stay cool.
// A 4-world-unit texel is enough for the broad indirect terms. No readbacks.
function bakeLightField(T, z) {
  const w=560,h=315, field=new Uint8Array(w*h*4), ratio=z(1);
  for (const [x,y,elev,weight,cyan,silk] of STREET_LAMPS) {
    const radius=cyan?167:140*Math.sqrt(weight);
    const channel=cyan?2:silk?1:0;
    const lx=Math.max(0,Math.floor((x-radius)/4)),rx=Math.min(w-1,Math.ceil((x+radius)/4));
    const ly=Math.max(0,Math.floor((y-radius)/4)),ry=Math.min(h-1,Math.ceil((y+radius)/4));
    for (let v=ly;v<=ry;v++) for(let u=lx;u<=rx;u++) {
      const dx=u*4+2-x, dy=(v*4+2-y)*ratio;
      const d=(dx*dx + dy*dy)/(radius*radius);
      if(d>=1)continue;
      const strength=Math.round(246*weight*(1-d)*(1-d)/(1+9*d));
      if (!strength)continue;
      const i=(v*w+u)*4, prev=field[i]+field[i+1]+field[i+2];
      field[i+3]=Math.round((prev*field[i+3]+strength*elev)/(prev+strength));
      field[i+channel]=Math.min(255,field[i+channel]+strength);
    }
  }
  const tex=new T.DataTexture(field,w,h);
  tex.name='Yinwu · local irradiance';
  tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
  return tex;
}

function applyField(m,shared) {
  const previous=m.onBeforeCompile;
  const key=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+'|yinwu-irradiance-1';
  m.onBeforeCompile=function(shader,renderer) {
    previous.call(this,shader,renderer);
    Object.assign(shader.uniforms,shared);
    shader.vertexShader='varying vec3 alleyPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      alleyPos=(modelMatrix * vec4(transformed,1.)).xyz;`);
    shader.fragmentShader=`
      varying vec3 alleyPos;
      uniform sampler2D alleyField;
      uniform vec3 paperSpill, silkSpill, tankSpill;
      uniform vec2 alleyScale;
      uniform float alleyDay;
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec4 radiant = texture2D(alleyField, alleyPos.xz * alleyScale);
      float heightDelta=(alleyPos.y-radiant.a*255.)/61.;
      float local=1./(1.+heightDelta*heightDelta);
      vec3 candle=paperSpill*radiant.r+silkSpill*radiant.g+tankSpill*radiant.b;
      // Keep the stone, paper grain and painted wood visible through the glow.
      vec3 litSurface=diffuseColor.rgb+vec3(.045,.031,.023);
      vec2 g=alleyPos.xz+vec2(.47,.28)*alleyPos.y;
      // Broken skylight through the gap in the market roofs, in world coordinates.
      float gap=1.-smoothstep(32.,262.,abs(g.y-536.-sin(g.x*.012)*17.));
      float cloud=sin(dot(g,vec2(.013,-.007)))+.52*sin(dot(g,vec2(.018,.023)));
      float skyBreak=(.82+.21*gap+.085*cloud);
      // Lift the shadow toe before the lamp contribution, never in a full-screen bloom pass.
      vec3 ambientBoost=mix(vec3(1.24,1.13,1.09)*skyBreak,vec3(1.31,1.11,.98)*(.99+.13*cloud),alleyDay);
      outgoingLight+=(outgoingLight-totalEmissiveRadiance)*(ambientBoost-1.);
      outgoingLight+=litSurface*candle*local;
      outgoingLight+=mix(vec3(.0065,.0075,.0085),vec3(.008,.007,.006),alleyDay);
      #include <opaque_fragment>
    `);
  };
  m.needsUpdate=true;
}

// Depth-tested mist confined to the lamps. Batching these view-facing quads
// avoids a draw per light, and the near-camera offset never moves their centres.
function makeHalos(T,z,time,intensity,red) {
  const vertices=[],uv=[],data=[],indices=[];
  for(const [x,y,h,w,cyan,silk] of STREET_LAMPS) {
    const base=vertices.length/3;
    const r=(cyan?100:silk?85:68)*Math.sqrt(w);
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      vertices.push(x,h,z(y));uv.push(u,v);data.push(r,w,cyan||0,silk||0);
    }
    indices.push(base,base+1,base+2,base,base+2,base+3);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('lamp',new T.Float32BufferAttribute(data,4));geo.setIndex(indices);
  const mat=new T.ShaderMaterial({
    uniforms:{clock:time,gain:intensity,omen:red},
    transparent:true,depthWrite:false,depthTest:true,blending:T.AdditiveBlending,toneMapped:false,
    vertexShader:`
      attribute vec4 lamp;
      uniform float clock, gain, omen;
      varying vec2 local;
      varying vec3 lit;
      void main(){
        local=uv;
        vec4 eye=modelViewMatrix*vec4(position,1.);
        eye.xy+=uv*lamp.x;
        eye.z+=lamp.x*.18;
        gl_Position=projectionMatrix*eye;
        vec3 amber=mix(vec3(1.,.55,.15),vec3(1.,.24,.08),omen);
        vec3 col=mix(mix(amber,vec3(1.,.16,.055),lamp.w),vec3(.12,.78,.86),lamp.z);
        float shimmer=.97+.038*sin(clock*2.7+position.x)+.018*sin(clock*4.3+position.z);
        lit=gain*col*lamp.y*shimmer;
      }`,
    fragmentShader:`
      varying vec2 local;
      varying vec3 lit;
      void main(){
        float d=dot(local,local);
        float scatter=max(0.,1.-d);
        gl_FragColor=vec4(lit,scatter*scatter*(.26/(1.+d*13.)+.14/(1.+d*80.)));
      }`
  });
  const mesh=new T.Mesh(geo,mat);
  mesh.name='Thin mist around lamp wicks';mesh.renderOrder=14;mesh.frustumCulled=false;
  return mesh;
}

export function createStreetLighting({T,world,model,materials,z,renderer,areaLight,keyLight,fillLight}) {
  const time={value:0}, intensity={value:1}, red={value:0};
  const shared={
    alleyField:{value:bakeLightField(T,z)},alleyScale:{value:new T.Vector2(1/2240,1/z(1260))},
    paperSpill:{value:new T.Color()},silkSpill:{value:new T.Color()},tankSpill:{value:new T.Color()},alleyDay:{value:0}
  };
  const painted=new Set();
  model.traverse(obj=>{
    const m=obj.material;
    if (!(m?.isMeshStandardMaterial||m?.isMeshLambertMaterial)||painted.has(m)||obj.isInstancedMesh) return;
    applyField(m,shared);painted.add(m);
  });
  const halos=makeHalos(T,z,time,intensity,red);
  model.add(halos);
  const fog=new T.FogExp2(0x283b52,.0002);
  world.fog=fog;world.background=new T.Color();
  let last=-1;
  function tick(t,phase) {
    time.value=Number.isFinite(t)?t:0;
    if(phase===last)return;
    last=phase;
    const p=THEMES[phase];
    world.background.setHex(p.fog); fog.color.setHex(p.fog); fog.density=p.density;
    areaLight.color.setHex(p.sky);areaLight.groundColor.setHex(p.bounce);areaLight.intensity=p.ambient;
    keyLight.color.setHex(p.sun);keyLight.intensity=p.key;
    keyLight.position.set(phase===0?270:590,phase===0?975:1100,z(phase===0?912:772));
    keyLight.shadow.normalBias=1.25;keyLight.shadow.radius=2.15;
    fillLight.color.setHex(p.fill);fillLight.intensity=p.rim;
    renderer.toneMappingExposure=p.exposure;
    renderer.shadowMap.needsUpdate=true;
    materials.paper.emissive.setHex(p.paper);
    materials.paper.emissiveIntensity=p.power*.60;
    materials.lantern.emissive.setHex(p.silk);
    materials.lantern.emissiveIntensity=p.power*1.28;
    red.value=phase===2?1:0;intensity.value=p.glow;
    shared.alleyDay.value=phase===0?1:0;
    shared.paperSpill.value.setHex(phase===2?0xff7c51:0xffb466).multiplyScalar(1.48*p.glow);
    shared.silkSpill.value.setHex(0xff5025).multiplyScalar(1.94*p.glow);
    shared.tankSpill.value.setHex(0x69deee).multiplyScalar([.43,.84,.53,.28][phase]);
  }
  return {tick};
}
