// Subtle scene-space contact and broken wet reflections on the real ground.
export function addStreetSurface({T,scene,z}){
  const c=document.createElement('canvas');c.width=1120;c.height=538;const g=c.getContext('2d');g.scale(.5,.5);
  for(const [x,y,w,h] of [[209,320,121,48],[423,306,60,30],[825,320,148,46],[1125,330,119,50],[1356,339,112,49],
      [1584,337,110,38],[1905,341,116,50],[2002,800,160,48],[298,974,153,45],[660,978,144,45],[929,950,107,42],
      [1311,923,99,42],[1634,938,142,47],[1141,563,57,41],[52,433,39,110],[1752,520,64,106]]){
    g.save();g.translate(x,y);g.scale(w,h);
    const a=g.createRadialGradient(0,0,.04,0,0,1);a.addColorStop(0,'#00000091');a.addColorStop(.45,'#00000042');a.addColorStop(1,'#00000000');
    g.fillStyle=a;g.fillRect(-1,-1,2,2);g.restore();
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;
  const plane=new T.PlaneGeometry(2240,z(1076));
  const place=(material,height,order,name)=>{const o=new T.Mesh(plane,material);o.name=name;o.position.set(1120,height,z(538));o.rotation.x=-Math.PI/2;o.renderOrder=order;scene.add(o);return o;};
  const ao=place(new T.MeshBasicMaterial({map:tex,transparent:true,opacity:.6,depthWrite:false}),.14,1,'Scene-space contact shadow');
  const u={clock:{value:0},phase:{value:0}};
  place(new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 t;void main(){t=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      precision highp float;varying vec2 t;uniform float clock,phase;
      float rnd(vec2 p){return fract(sin(dot(floor(p),vec2(127.1,311.7)))*43758.5453);}
      float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(rnd(i),rnd(i+vec2(1,0)),f.x),mix(rnd(i+vec2(0,1)),rnd(i+vec2(1)),f.x),f.y);}
      float glow(vec2 p,vec2 c,vec2 r){vec2 d=(p-c)/r;return pow(max(0.,1.-dot(d,d)),2.4);}
      void main(){
        vec2 p=vec2(t.x*2240.,(1.-t.y)*1076.);
        vec2 brush=floor(p*.45)/.45;
        float noise=n2(p*.028)*.72+n2(vec2(brush.x*.055,brush.y*.125))*.28;
        float patches=smoothstep(.35,.82,noise);
        float flow=.85+.10*sin(p.y*.46+p.x*.096+clock*.45);
        float a=glow(p,vec2(1128,360),vec2(170,47))+glow(p,vec2(1352,383),vec2(147,70))
            +.70*glow(p,vec2(263,369),vec2(125,64))+.87*glow(p,vec2(675,1008),vec2(165,48))
            +.52*glow(p,vec2(1310,1034),vec2(106,65))+.55*glow(p,vec2(1978,846),vec2(103,82));
        float blue=glow(p,vec2(1584,384),vec2(101,75))+.57*glow(p,vec2(1246,920),vec2(77,70));
        float red=glow(p,vec2(1908,733),vec2(105,99))+glow(p,vec2(2080,800),vec2(106,89));
        float dim=phase<.5?.095:(phase>2.5?.24:1.);
        vec3 warm=phase>1.5?vec3(.75,.17,.09):vec3(.88,.51,.20);
        vec3 col=(a*warm+blue*vec3(.09,.48,.55)+red*vec3(.67,.09,.09))*patches*flow*dim;
        if(phase>.5)col+=smoothstep(.61,.85,noise)*vec3(.007,.013,.023);
        gl_FragColor=vec4(col,.41);
      }`
  }),.28,2,'Irregular wet-stone reflections');
  const smoke=document.createElement('canvas');smoke.width=smoke.height=64;
  const sg=smoke.getContext('2d');
  for(const [x,y,r] of [[31,31,24],[24,24,17],[40,36,14]]){
    const q=sg.createRadialGradient(x,y,0,x,y,r);
    q.addColorStop(0,'rgba(255,241,222,.46)');q.addColorStop(.57,'rgba(255,241,222,.23)');q.addColorStop(1,'rgba(255,241,222,0)');
    sg.fillStyle=q;sg.fillRect(0,0,64,64);
  }
  const vapor=new T.CanvasTexture(smoke);vapor.colorSpace=T.SRGBColorSpace;
  const vents=[[1350,314,51,1.0],[1971,423,32,.80],[1342,327,48,.55]];
  const clouds=vents.flatMap(([x,y,h,k])=>Array.from({length:3},(_,i)=>{
    const m=new T.SpriteMaterial({map:vapor,transparent:true,depthWrite:false,opacity:0,toneMapped:false});
    const s=new T.Sprite(m);s.name='Slow rising steam';s.renderOrder=5;scene.add(s);return [s,x,y,h,k,i];
  }));
  return (time,phase)=>{
    u.clock.value=time;u.phase.value=phase;ao.material.opacity=[.55,.68,.74,.61][phase];
    for(const [cloud,x,y,h,k,i] of clouds){
      const life=(time*(.40+i*.042)+i*.34+x*.007)%1;
      cloud.position.set(x+10*life+Math.sin(life*8+i)*3,h+life*52,z(y+life*4));
      cloud.scale.set(16+life*42,16+life*34,1);
      cloud.material.opacity=[.25,.32,.26,.11][phase]*k*Math.sin(Math.PI*life);
      cloud.material.color.setHex([0xf7dfc1,0xe7e4d0,0xcc9a8c,0xa4adc2][phase]);
    }
  };
}

// The walk renderer already animates the original 2D vending machine. This
// small mesh lives in the inspection camera only, so its facade isn't doubled.
export function addOrbitVending({T,scene,mat,z}){
  const g=new T.Group();g.name='Vending aquarium • orbit model';g.position.set(1584,1,z(332));g.visible=false;scene.add(g);
  const frame=new T.MeshStandardMaterial({color:0x355754,roughness:.75,metalness:.14});
  const glass=new T.MeshStandardMaterial({color:0x29666c,emissive:0x183b42,emissiveIntensity:.67,roughness:.24});
  const brass=mat.gold;
  function pack(w,h,d,x,y,zz,m){const q=new T.Mesh(new T.BoxGeometry(w,h,d),m);q.position.set(x,y,zz);q.castShadow=false;q.receiveShadow=true;g.add(q);return q;}
  pack(76,100,34,0,50,0,frame);pack(81,5,37,0,100,0,frame);
  pack(55,49,2,0,63,17.6,glass);pack(55,3,3,0,88,18,brass);
  pack(55,3,3,0,37,18,brass);pack(3,50,3,-28,63,18,brass);pack(3,50,3,28,63,18,brass);
  pack(36,10,2,1,15,18.5,mat.darkWood);pack(5,11,2,25,26,18.6,brass);
  const fish=[0xfbc181,0xff7d57,0xb6dedf,0x69d3c4].map((c,i)=>{
    const m=new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.24});
    return pack(7+(i%2)*2,3,1,0,0,19.6+i*.25,m);
  });
  return {group:g,tick(time,phase){
    glass.emissiveIntensity=[.30,.77,.62,.25][phase];
    fish.forEach((f,i)=>{f.position.x=20*Math.sin(time*(.85+i*.14)+i*1.9);f.position.y=47+i*9+Math.sin(time*2+i)*2;});
  }};
}
