/**
 * Dedicated WebGL Real-Time 3D Light-Transport Renderer for the Temple Scene.
 * Uses paired Albedo + Surface Normal + Metric Depth textures so candlelight, hero lantern,
 * and interactive cursor light move physically through the room and across every decomposed object.
 */

export interface TemplePointLight3D {
  /** Normalized viewport X [0..1] */
  x: number;
  /** Normalized viewport Y [0..1] */
  y: number;
  /** Normalized metric depth [0..1]: 0 = near foreground, 1 = far sanctuary wall */
  depth: number;
  /** Height elevation offset above surface */
  z: number;
  r: number;
  g: number;
  b: number;
  radius: number;
  intensity: number;
}

export class TempleSpatialWebGLPass {
  public readonly canvas: HTMLCanvasElement;
  public readonly gl: WebGLRenderingContext | null;
  public ready = false;
  public shaderErrors: string[] = [];

  private prog: WebGLProgram | null = null;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  private texAlbedo: WebGLTexture | null = null;
  private texNormal: WebGLTexture | null = null;
  private texDepth: WebGLTexture | null = null;

  constructor(width = 1280, height = 720) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = width;
    this.canvas.height = height;
    this.gl = this.canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: false,
      antialias: false,
      preserveDrawingBuffer: true,
    });
    if (this.gl) {
      this.init();
    }
  }

  private init(): void {
    const gl = this.gl;
    if (!gl) return;

    const vs = `
      attribute vec2 aPos;
      varying vec2 vUv;
      void main() {
        vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
        gl_Position = vec4(aPos, 0.0, 1.0);
      }
    `;

    const fs = `
      precision mediump float;
      varying vec2 vUv;
      uniform sampler2D uAlbedo;
      uniform sampler2D uNormal;
      uniform sampler2D uDepth;
      uniform float uAspect;
      uniform float uSpecStrength;
      uniform vec3 uAmbient;
      uniform vec3 uGrade;
      uniform vec4 uLightPos[6];   // xy = uv, z = metricDepth, w = zLift
      uniform vec3 uLightCol[6];
      uniform float uLightRad[6];
      uniform float uLightInt[6];

      void main() {
        vec4 alb = texture2D(uAlbedo, vUv);
        if (alb.a < 0.02) discard;

        vec3 nTex = texture2D(uNormal, vUv).rgb;
        // Tangent-space normal: +X right, +Y up, +Z toward viewer
        vec3 N = normalize(vec3(nTex.r * 2.0 - 1.0, nTex.g * 2.0 - 1.0, max(0.16, nTex.b * 2.0 - 1.0)));

        // Metric depth: R = distance (0 near, 1 far), G = nearness (1 near, 0 far)
        vec2 dSample = texture2D(uDepth, vUv).rg;
        float fragDepth = dSample.r;

        vec3 lighting = uAmbient;
        vec3 specAccum = vec3(0.0);

        for (int i = 0; i < 6; i++) {
          float inten = uLightInt[i];
          if (inten <= 0.001) continue;

          vec4 lp = uLightPos[i];
          // Screen-space X right, Y up (+Y is upward on screen so lp.y - vUv.y inverted)
          float dx = (lp.x - vUv.x) * uAspect;
          float dy = (vUv.y - lp.y);
          // Metric depth delta: positive when light is closer to viewer than fragment
          float dz = (fragDepth - lp.z) * 1.15 + lp.w;
          vec3 L = vec3(dx, dy, dz);
          float dist = length(L);
          vec3 lDir = L / max(dist, 0.0001);

          float rad = max(0.06, uLightRad[i]);
          float atten = clamp(1.0 - dist / rad, 0.0, 1.0);
          atten = atten * atten;

          // 3D Metric-Depth raycast shadow for primary movable lights (hero lantern, cursor light, altar glow)
          float shadow = 1.0;
          if (i < 3 && atten > 0.02) {
            vec2 ray = lp.xy - vUv;
            float rLen = length(ray);
            if (rLen > 0.01) {
              vec2 stepUv = (ray / rLen) * min(rLen, 0.16) / 6.0;
              float occ = 0.0;
              for (int s = 1; s <= 6; s++) {
                float frac = float(s) / 6.0;
                vec2 sUv = clamp(vUv + stepUv * float(s), 0.0, 1.0);
                float sampleDepth = texture2D(uDepth, sUv).r;
                float rayDepth = mix(fragDepth, lp.z, frac);
                // Occluder sits strictly closer to camera (smaller metric depth) than the light ray
                float blocker = (rayDepth - 0.055) - sampleDepth;
                if (blocker > 0.0) {
                  occ = max(occ, smoothstep(0.0, 0.14, blocker));
                }
              }
              shadow = mix(1.0, 0.44, occ);
            }
          }

          float ndotl = max(dot(N, lDir), 0.0);
          vec3 H = normalize(lDir + vec3(0.0, 0.0, 1.0));
          float spec = pow(max(dot(N, H), 0.0), 22.0) * uSpecStrength;

          lighting += uLightCol[i] * inten * atten * shadow * (0.28 + 1.05 * ndotl);
          specAccum += uLightCol[i] * inten * atten * shadow * spec;
        }

        // Preserve dark ink outlines & rich carved contrast while letting light move freely across surfaces
        vec3 lit = alb.rgb * lighting * uGrade + specAccum * (0.35 + 0.65 * alb.rgb);
        // Gentle filmic shoulder so candle highlights gleam without clipping flat white
        lit = lit / (vec3(1.0) + lit * 0.24) * 1.18;

        gl_FragColor = vec4(clamp(lit, 0.0, 1.0), alb.a);
      }
    `;

    const compile = (type: number, src: string): WebGLShader | null => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        this.shaderErrors.push(gl.getShaderInfoLog(sh) || 'Shader compile error');
      }
      return sh;
    };

    const p = gl.createProgram();
    const vsh = compile(gl.VERTEX_SHADER, vs);
    const fsh = compile(gl.FRAGMENT_SHADER, fs);
    if (!p || !vsh || !fsh) return;

    gl.attachShader(p, vsh);
    gl.attachShader(p, fsh);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      this.shaderErrors.push(gl.getProgramInfoLog(p) || 'Program link error');
      return;
    }

    this.prog = p;
    gl.useProgram(p);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(p, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const names = [
      'uAlbedo',
      'uNormal',
      'uDepth',
      'uAspect',
      'uSpecStrength',
      'uAmbient',
      'uGrade',
      'uLightPos',
      'uLightCol',
      'uLightRad',
      'uLightInt',
    ];
    for (const n of names) {
      this.uniforms[n] = gl.getUniformLocation(p, n);
    }

    const mkTex = () => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return t;
    };
    this.texAlbedo = mkTex();
    this.texNormal = mkTex();
    this.texDepth = mkTex();
    this.ready = true;
  }

  public renderLitSurface(
    albedo: TexImageSource,
    normal: TexImageSource,
    depthGray: TexImageSource,
    lights: TemplePointLight3D[],
    ambient: [number, number, number],
    grade: [number, number, number],
    specStrength = 0.24,
  ): boolean {
    const gl = this.gl;
    if (!this.ready || !gl || !this.prog || !this.texAlbedo || !this.texNormal || !this.texDepth) {
      return false;
    }

    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.prog);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texAlbedo);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, albedo);
    gl.uniform1i(this.uniforms.uAlbedo, 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.texNormal);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, normal);
    gl.uniform1i(this.uniforms.uNormal, 1);

    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.texDepth);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, depthGray);
    gl.uniform1i(this.uniforms.uDepth, 2);

    gl.uniform1f(this.uniforms.uAspect, this.canvas.width / this.canvas.height);
    gl.uniform1f(this.uniforms.uSpecStrength, specStrength);
    gl.uniform3fv(this.uniforms.uAmbient, new Float32Array(ambient));
    gl.uniform3fv(this.uniforms.uGrade, new Float32Array(grade));

    const pos = new Float32Array(24);
    const col = new Float32Array(18);
    const rad = new Float32Array(6);
    const inten = new Float32Array(6);

    for (let i = 0; i < 6; i++) {
      const l = lights[i];
      if (l) {
        pos[i * 4] = l.x;
        pos[i * 4 + 1] = l.y;
        pos[i * 4 + 2] = l.depth;
        pos[i * 4 + 3] = l.z;
        col[i * 3] = l.r;
        col[i * 3 + 1] = l.g;
        col[i * 3 + 2] = l.b;
        rad[i] = l.radius;
        inten[i] = l.intensity;
      } else {
        rad[i] = 0.2;
        inten[i] = 0;
      }
    }

    gl.uniform4fv(this.uniforms.uLightPos, pos);
    gl.uniform3fv(this.uniforms.uLightCol, col);
    gl.uniform1fv(this.uniforms.uLightRad, rad);
    gl.uniform1fv(this.uniforms.uLightInt, inten);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return true;
  }
}
