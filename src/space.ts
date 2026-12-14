import type { Point, View } from './town'

const width = 896,
  height = 504,
  size = width * height
export const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))
export const pictures = new Map<string, Promise<HTMLImageElement>>()
export function loadImage(url: string) {
  if (!pictures.has(url)) {
    const img = new Image()
    img.src = url
    pictures.set(
      url,
      img
        .decode()
        .then(() => img)
        .catch((error) => {
          pictures.delete(url)
          throw error
        }),
    )
  }
  return pictures.get(url)!
}
export function surface(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d')!
}

export class Field {
  depth: Uint16Array
  normals: Uint8Array
  near: number
  far: number
  constructor(buffer: ArrayBuffer) {
    this.depth = new Uint16Array(buffer, 0, size)
    this.normals = new Uint8Array(buffer, 2 * size)
    const sorted = this.depth.filter((_, i) => i % 37 === 0).sort()
    this.near = sorted[0] / 100
    this.far = sorted.at(-1)! / 100
  }
  read([x, y]: Point) {
    const i =
      clamp(Math.floor((y * height) / 288), 0, height - 1) * width +
      clamp(Math.floor((x * width) / 512), 0, width - 1)
    return { z: this.depth[i] / 100, n: [0, 1, 2].map((j) => this.normals[3 * i + j] / 127.5 - 1) }
  }
}
const cache = new Map<string, Promise<Field>>()
export function geometry(id: string) {
  if (!cache.has(id)) {
    if (cache.size >= 4) cache.delete(cache.keys().next().value!)
    cache.set(
      id,
      fetch('/assets/space/' + id + '.gz')
        .then(async (r) => {
          if (!r.ok || !r.body) throw new Error(id)
          let data = await r.arrayBuffer()
          if (new Uint8Array(data)[0] === 31 && new Uint8Array(data)[1] === 139) {
            const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))
            data = await new Response(stream).arrayBuffer()
          }
          if (data.byteLength !== size * 5) throw new Error(id)
          return new Field(data)
        })
        .catch((e) => {
          cache.delete(id)
          throw e
        }),
    )
  }
  return cache.get(id)!
}

const vertex = `#version 300 es
out vec2 uv;
void main(){
  vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  uv=vec2(p.x,1.-p.y);
  gl_Position=vec4(p*2.-1.,0.,1.);
}`
const fragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D art;
uniform sampler2D surfaceMap;
uniform sampler2D distances;
uniform vec3 light;
uniform vec2 bounds;
uniform float time, shift, slice;
uniform int view;
uniform bool ghost, atlas;
float depth(vec2 p){
  vec2 d=texture(distances,p).rg;
  return dot(d, vec2(2.55,652.8));
}
float normalizedZ(vec2 p){
  return log(max(depth(p),bounds.x)/bounds.x)/log(bounds.y/bounds.x);
}
vec3 palette(float f){
  vec3 c=mix(vec3(.99,.88,.62),vec3(.86,.34,.19),smoothstep(.0,.34,f));
  c=mix(c,vec3(.14,.54,.64),smoothstep(.28,.64,f));
  return mix(c,vec3(.018,.055,.13),smoothstep(.57,1.,f));
}
void main(){
  vec2 p=uv;
  float z=normalizedZ(p);
  p.x+=shift*(.52-z);
  vec3 n=normalize(texture(surfaceMap,p).rgb*2.-1.);
  vec3 c=texture(art,p).rgb;
  float meters=depth(p);
  if(view==1){
    float edge=abs(fract(meters)-.5);
    c=palette(z)*(.81+.19*n.z)+.09*smoothstep(.45,.5,edge);
  } else if(view==2){
    c=n*.5+.5;
  } else if(view==3){
    vec3 base=c;
    c=vec3(dot(c,vec3(.2,.7,.1)))*.30;
    for(int i=0;i<3;i++){
      float layer=float(i);
      vec2 coord=p+vec2((1.-layer)*.018,(layer-1.)*.043);
      float d=normalizedZ(coord);
      if(clamp(floor(d*3.),0.,2.)==layer && (slice<0. || layer==slice)){
        vec3 tint=i==0?vec3(1.,.51,.25):i==1?vec3(.25,.86,.8):vec3(.36,.59,1.);
        c=texture(art,coord).rgb*1.22+tint*.23;
      }
    }
  } else {
    vec3 delta=vec3((light.xy-p)*vec2(1.,-.5625)*max(4.,meters)*1.3,meters-light.z+.53);
    float falloff=max(dot(n,normalize(delta)),0.)/(1.+dot(delta,delta)*1.7);
    vec3 lamp=ghost?vec3(.16,1.,.83):vec3(1.,.47,.13);
    c=pow(c,vec3(.89))*(1.04+.12*dot(n,vec3(-.5,.75,.35)));
    c+=lamp*falloff*(.14+c)*(.95+.07*sin(time*6.));
    c+=vec3(.035,.073,.092)*smoothstep(.25,1.,z);
    if(ghost){
      float gray=dot(c,vec3(.28,.59,.13));
      c=mix(vec3(.01,.035,.05),vec3(.53,1.,.88),gray*1.5);
      c+=vec3(.08,.32,.26)*min(1.,fwidth(z)*10.);
      c.r+=.12*pow(abs(sin(z*12.-time)),27.);
    }
    if(!atlas) c*=1.-.51*pow(length((p-.5)*1.45),2.);
  }
  color=vec4(c,1.);
}`

// Albedo, camera normals and centimetres use independent samplers. Z is
// split over two channels to preserve precision on mobile WebGL devices.
export class Lighting {
  private gl: WebGL2RenderingContext | null
  private program?: WebGLProgram
  private textures: WebGLTexture[] = []
  private locations = new Map<string, WebGLUniformLocation | null>()
  private fallback?: CanvasRenderingContext2D
  private last = ''
  field!: Field
  art!: HTMLImageElement
  constructor(canvas: HTMLCanvasElement) {
    const gl = (this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false }))
    if (!gl) {
      this.fallback = canvas.getContext('2d')!
      return
    }
    const program = (this.program = gl.createProgram()!)
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, src)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader)!)
      gl.attachShader(program, shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program)!)
    gl.useProgram(program)
    for (const [i, name] of ['art', 'surfaceMap', 'distances'].entries()) {
      const texture = gl.createTexture()!
      this.textures.push(texture)
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.uniform1i(this.location(name), i)
    }
    canvas.addEventListener('webglcontextrestored', () => location.reload())
  }
  private location(name: string) {
    if (!this.locations.has(name))
      this.locations.set(name, this.gl!.getUniformLocation(this.program!, name))
    return this.locations.get(name)!
  }
  set(art: HTMLImageElement, field: Field) {
    this.art = art
    this.field = field
    this.last = ''
    const gl = this.gl
    if (!gl) return
    gl.activeTexture(gl.TEXTURE0)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, art)
    gl.activeTexture(gl.TEXTURE1)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, width, height, 0, gl.RGB, gl.UNSIGNED_BYTE, field.normals)
    gl.activeTexture(gl.TEXTURE2)
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RG8,
      width,
      height,
      0,
      gl.RG,
      gl.UNSIGNED_BYTE,
      new Uint8Array(field.depth.buffer, 0, size * 2),
    )
  }
  draw(view: View, ghost: boolean, atlas: boolean, point: Point, time: number, slice: number) {
    const gl = this.gl
    if (!gl) {
      this.software(view, ghost, slice)
      return
    }
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
    gl.uniform1f(this.location('time'), time)
    gl.uniform1f(this.location('shift'), atlas ? 0 : (point[0] - 256) * 0.000035)
    gl.uniform1f(this.location('slice'), slice)
    gl.uniform1i(this.location('view'), ['lit', 'depth', 'normal', 'layers'].indexOf(view))
    gl.uniform1i(this.location('ghost'), +ghost)
    gl.uniform1i(this.location('atlas'), +atlas)
    gl.uniform2f(this.location('bounds'), this.field.near, this.field.far)
    gl.uniform3f(this.location('light'), point[0] / 512, (point[1] - 21) / 288, this.field.read(point).z)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  private software(view: View, ghost: boolean, slice: number) {
    const key = view + ghost + slice
    if (this.last === key) return
    this.last = key
    const ctx = this.fallback!,
      { depth, normals, near, far } = this.field
    const pixels = surface(width, height)
    pixels.drawImage(this.art, 0, 0, width, height)
    const frame = pixels.getImageData(0, 0, width, height)
    for (let i = 0; i < size; i++) {
      const z = Math.log(depth[i] / 100 / near) / Math.log(far / near)
      const band = Math.min(2, Math.floor(z * 3))
      for (let j = 0; j < 3; j++) {
        const k = i * 4 + j
        if (view === 'normal') frame.data[k] = normals[i * 3 + j]
        else if (view === 'depth')
          frame.data[k] =
            j === 0 ? 255 * (1 - z) : j === 1 ? 184 * (1 - z * z) : 65 + 175 * Math.sin(Math.PI * z)
        else if (view === 'layers')
          frame.data[k] =
            slice < 0 || slice === band ? frame.data[k] + (j === band ? 100 : 20) : frame.data[k] * 0.2
        else frame.data[k] *= (0.94 + normals[i * 3 + 1] / 700) * (ghost ? [0.42, 1.6, 1.5][j] : 1)
      }
    }
    pixels.putImageData(frame, 0, 0)
    ctx.drawImage(pixels.canvas, 0, 0, ctx.canvas.width, ctx.canvas.height)
  }
}
