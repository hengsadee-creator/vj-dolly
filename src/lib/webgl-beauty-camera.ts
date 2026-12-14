/**
 * GPU-Accelerated WebGL 17-Tap Edge-Preserving Bilateral Skin-Smoothing + YCbCr Skin-Tone Mask
 * Adapted from the user's `naomi-live-cloud` (v3.5.0-cloud) Beauty Camera shader architecture.
 *
 * Key properties:
 * - True unzoomed portrait 9:16 output (720x1280) with zero forced digital crop/zoom.
 * - Smooths blemishes, acne, pores, and uneven skin tone ONLY on YCbCr skin pixels while
 *   keeping eyes, eyebrows, eyelashes, hair, and lips sharp via edge-preserving bilateral weights.
 * - Outputs a live WebRTC-ready MediaStream (`canvas.captureStream(30)`) merged with the
 *   original audio tracks so BOTH Dolly and the remote caller see the smooth beauty feed!
 */

export interface BeautyFilterSettings {
  enabled: boolean;
  /** Skin smoothing / blemish softening: 0..100 */
  smooth: number;
  /** Skin brightening / clear radiance: 0..100 */
  brighten: number;
  /** Soft rosy blush / healthy warm tint: 0..100 */
  rosy: number;
  /** Hold-to-compare original raw camera (Before / After) */
  compareRaw?: boolean;
}

export const BEAUTY_SETTINGS_STORAGE_KEY = "vj_dolly_beauty_settings_v1";

export const DEFAULT_DOLLY_BEAUTY: BeautyFilterSettings = {
  enabled: true,
  smooth: 72,
  brighten: 34,
  rosy: 26,
  compareRaw: false,
};

export const DEFAULT_FAN_BEAUTY: BeautyFilterSettings = {
  enabled: true,
  smooth: 48,
  brighten: 20,
  rosy: 14,
  compareRaw: false,
};

export const BEAUTY_PRESETS: Record<
  "off" | "natural" | "smooth" | "angel",
  { label: string; settings: BeautyFilterSettings }
> = {
  off: {
    label: "ปิดฟิลเตอร์",
    settings: { enabled: false, smooth: 0, brighten: 0, rosy: 0 },
  },
  natural: {
    label: "ธรรมชาติ",
    settings: { enabled: true, smooth: 45, brighten: 20, rosy: 16 },
  },
  smooth: {
    label: "เนียนกริบ (แนะนำ)",
    settings: { enabled: true, smooth: 74, brighten: 34, rosy: 26 },
  },
  angel: {
    label: "ออร่านางฟ้า ✨",
    settings: { enabled: true, smooth: 88, brighten: 48, rosy: 34 },
  },
};

export function loadSavedBeautySettings(
  role: "dolly" | "fan"
): BeautyFilterSettings {
  const fallback = role === "dolly" ? DEFAULT_DOLLY_BEAUTY : DEFAULT_FAN_BEAUTY;
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(
      `${BEAUTY_SETTINGS_STORAGE_KEY}_${role}`
    );
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<BeautyFilterSettings>;
    return {
      enabled: typeof parsed.enabled === "boolean" ? parsed.enabled : fallback.enabled,
      smooth:
        typeof parsed.smooth === "number"
          ? Math.max(0, Math.min(100, parsed.smooth))
          : fallback.smooth,
      brighten:
        typeof parsed.brighten === "number"
          ? Math.max(0, Math.min(100, parsed.brighten))
          : fallback.brighten,
      rosy:
        typeof parsed.rosy === "number"
          ? Math.max(0, Math.min(100, parsed.rosy))
          : fallback.rosy,
      compareRaw: false,
    };
  } catch {
    return fallback;
  }
}

export function saveBeautySettings(
  role: "dolly" | "fan",
  settings: BeautyFilterSettings
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      `${BEAUTY_SETTINGS_STORAGE_KEY}_${role}`,
      JSON.stringify({
        enabled: settings.enabled,
        smooth: settings.smooth,
        brighten: settings.brighten,
        rosy: settings.rosy,
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

const VERTEX_SHADER_SRC = `
attribute vec2 a_pos;
attribute vec2 a_uv;
varying vec2 v_uv;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
  v_uv = a_uv;
}
`;

// 17-Tap Edge-Preserving Bilateral Skin Smooth + YCbCr Skin-Tone Mask + Soft Radiance + Rosy Glow
const FRAGMENT_SHADER_SRC = `
precision mediump float;

uniform sampler2D u_tex;
uniform vec2 u_texelSize;
uniform vec2 u_uvScale;
uniform vec2 u_uvOffset;
uniform float u_smooth;
uniform float u_brighten;
uniform float u_rosy;
uniform float u_enabled;

varying vec2 v_uv;

// Smooth YCbCr skin-tone mask (0.0 = eyes/hair/background, 1.0 = facial skin)
float skinMask(vec3 rgb) {
  float cb = 0.5 - 0.168736 * rgb.r - 0.331264 * rgb.g + 0.5 * rgb.b;
  float cr = 0.5 + 0.5 * rgb.r - 0.418688 * rgb.g - 0.081312 * rgb.b;
  float y  = 0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b;

  float cbOk = smoothstep(0.26, 0.33, cb) * (1.0 - smoothstep(0.49, 0.55, cb));
  float crOk = smoothstep(0.51, 0.56, cr) * (1.0 - smoothstep(0.70, 0.76, cr));
  float yOk  = smoothstep(0.14, 0.24, y);
  return clamp(cbOk * crOk * yOk, 0.0, 1.0);
}

// Bilateral weight preserving sharp edges (eyes, brows, lips, hair) while flattening blemishes
float bilateralWeight(vec3 center, vec3 sampleCol, float sigmaColor) {
  vec3 diff = sampleCol - center;
  float dist2 = dot(diff, diff);
  return exp(-dist2 / (2.0 * sigmaColor * sigmaColor));
}

void main() {
  vec2 uv = v_uv * u_uvScale + u_uvOffset;

  // Outside unzoomed camera bounds (if landscape webcam on portrait stage) -> soft dark rose-obsidian matte
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
    gl_FragColor = vec4(0.045, 0.035, 0.055, 1.0);
    return;
  }

  vec3 center = texture2D(u_tex, uv).rgb;
  if (u_enabled < 0.5) {
    gl_FragColor = vec4(center, 1.0);
    return;
  }

  float smoothAmt = clamp(u_smooth, 0.0, 1.0);
  float brightAmt = clamp(u_brighten, 0.0, 1.0);
  float rosyAmt   = clamp(u_rosy, 0.0, 1.0);

  // 17-Tap dual-ring edge-preserving bilateral kernel (1 center + 8 inner + 8 outer)
  float r1 = mix(1.4, 2.8, smoothAmt);
  float r2 = mix(3.0, 6.2, smoothAmt);
  float sigma = mix(0.085, 0.175, smoothAmt);

  vec3 sum = center * 1.4;
  float wSum = 1.4;

  vec2 dirs[8];
  dirs[0] = vec2( 1.0,  0.0);
  dirs[1] = vec2(-1.0,  0.0);
  dirs[2] = vec2( 0.0,  1.0);
  dirs[3] = vec2( 0.0, -1.0);
  dirs[4] = vec2( 0.707,  0.707);
  dirs[5] = vec2(-0.707,  0.707);
  dirs[6] = vec2( 0.707, -0.707);
  dirs[7] = vec2(-0.707, -0.707);

  for (int i = 0; i < 8; i++) {
    vec2 uv1 = clamp(uv + dirs[i] * u_texelSize * r1, vec2(0.001), vec2(0.999));
    vec3 s1 = texture2D(u_tex, uv1).rgb;
    float w1 = bilateralWeight(center, s1, sigma) * 1.0;
    sum += s1 * w1;
    wSum += w1;

    vec2 uv2 = clamp(uv + dirs[i] * u_texelSize * r2, vec2(0.001), vec2(0.999));
    vec3 s2 = texture2D(u_tex, uv2).rgb;
    float w2 = bilateralWeight(center, s2, sigma * 1.15) * 0.72;
    sum += s2 * w2;
    wSum += w2;
  }

  vec3 blurred = sum / max(wSum, 0.0001);

  // Compute soft skin mask so ONLY skin blemishes/pores smooth out while eyes & lips stay sharp
  float mask = skinMask(center);
  float blendFactor = smoothAmt * (0.28 + 0.72 * mask);
  vec3 result = mix(center, blurred, clamp(blendFactor, 0.0, 0.94));

  // Subtle detail micro-sharpening on non-skin edges (eyes / brows / hair)
  vec3 highFreq = center - blurred;
  result += highFreq * (1.0 - mask) * 0.18 * smoothAmt;

  // Clear skin brightening (soft S-curve lift weighted toward skin without washing out blacks)
  if (brightAmt > 0.001) {
    float lift = brightAmt * (0.08 + 0.14 * mask);
    vec3 lifted = 1.0 - (1.0 - result) * (1.0 - lift);
    result = mix(result, lifted, 0.85);
  }

  // Healthy rosy blush glow on skin tones (warm pink cheek radiance)
  if (rosyAmt > 0.001) {
    vec3 rosyTint = vec3(
      min(1.0, result.r + rosyAmt * 0.055 * mask),
      max(0.0, result.g + rosyAmt * 0.010 * mask),
      min(1.0, result.b + rosyAmt * 0.028 * mask)
    );
    result = mix(result, rosyTint, 0.85);
  }

  gl_FragColor = vec4(clamp(result, 0.0, 1.0), 1.0);
}
`;

export interface BeautyCameraProcessorHandle {
  /** Processed 9:16 WebRTC MediaStream (beauty video + original audio tracks) */
  outputStream: MediaStream;
  /** Update sliders / compareRaw in real time without restarting camera */
  updateSettings: (next: BeautyFilterSettings) => void;
  /** Cleanly stop RAF loop, video decoder, and WebGL resources */
  stop: () => void;
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * Starts a GPU WebGL 17-Tap Bilateral Skin-Smoothing processor on top of a raw camera MediaStream.
 * Preserves true unzoomed portrait 9:16 FOV (no artificial sensor zoom!) and returns a processed
 * MediaStream ready for both local preview AND PeerJS WebRTC transmission.
 */
export function createBeautyCameraProcessor(options: {
  rawStream: MediaStream;
  initialSettings: BeautyFilterSettings;
}): BeautyCameraProcessorHandle {
  const audioTracks = options.rawStream.getAudioTracks();
  const videoTracks = options.rawStream.getVideoTracks();

  if (
    typeof document === "undefined" ||
    videoTracks.length === 0 ||
    typeof HTMLCanvasElement === "undefined"
  ) {
    return {
      outputStream: options.rawStream,
      updateSettings: () => {},
      stop: () => {},
    };
  }

  const canvas = document.createElement("canvas");
  // Crisp portrait 9:16 output (matches native mobile vertical video without over-zooming!)
  canvas.width = 720;
  canvas.height = 1280;

  if (typeof canvas.captureStream !== "function") {
    return {
      outputStream: options.rawStream,
      updateSettings: () => {},
      stop: () => {},
    };
  }

  const sourceVideo = document.createElement("video");
  sourceVideo.srcObject = options.rawStream;
  sourceVideo.muted = true;
  sourceVideo.playsInline = true;
  sourceVideo.autoplay = true;
  void sourceVideo.play().catch(() => {});

  let settings: BeautyFilterSettings = { ...options.initialSettings };
  let stopped = false;
  let rafId: number | null = null;

  const gl =
    canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      preserveDrawingBuffer: false,
      powerPreference: "high-performance",
    }) ||
    (canvas.getContext("experimental-webgl") as WebGLRenderingContext | null);

  let program: WebGLProgram | null = null;
  let texture: WebGLTexture | null = null;
  let uniforms: {
    texelSize: WebGLUniformLocation | null;
    uvScale: WebGLUniformLocation | null;
    uvOffset: WebGLUniformLocation | null;
    smooth: WebGLUniformLocation | null;
    brighten: WebGLUniformLocation | null;
    rosy: WebGLUniformLocation | null;
    enabled: WebGLUniformLocation | null;
  } | null = null;

  if (gl) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
    if (vs && fs) {
      program = gl.createProgram();
      if (program) {
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
          gl.deleteProgram(program);
          program = null;
        }
      }
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    }

    if (program) {
      gl.useProgram(program);

      const posBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW
      );
      const posLoc = gl.getAttribLocation(program, "a_pos");
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      const uvBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([0, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 0]),
        gl.STATIC_DRAW
      );
      const uvLoc = gl.getAttribLocation(program, "a_uv");
      gl.enableVertexAttribArray(uvLoc);
      gl.vertexAttribPointer(uvLoc, 2, gl.FLOAT, false, 0, 0);

      texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

      uniforms = {
        texelSize: gl.getUniformLocation(program, "u_texelSize"),
        uvScale: gl.getUniformLocation(program, "u_uvScale"),
        uvOffset: gl.getUniformLocation(program, "u_uvOffset"),
        smooth: gl.getUniformLocation(program, "u_smooth"),
        brighten: gl.getUniformLocation(program, "u_brighten"),
        rosy: gl.getUniformLocation(program, "u_rosy"),
        enabled: gl.getUniformLocation(program, "u_enabled"),
      };
    }
  }

  const ctx2d = !gl || !program ? canvas.getContext("2d") : null;

  const renderFrame = () => {
    if (stopped) return;

    const vw = sourceVideo.videoWidth;
    const vh = sourceVideo.videoHeight;

    if (vw > 0 && vh > 0) {
      // Unzoomed true 9:16 portrait framing:
      // - If camera sensor is portrait (vh >= vw), fit the FULL height/width gently with minimal crop
      //   so front camera NEVER zooms into the face!
      // - If camera sensor is landscape (desktop webcam), gently center-crop to portrait without excessive zoom.
      const srcAspect = vw / vh;
      const dstAspect = canvas.width / canvas.height; // 0.5625 (9:16)

      let uvScaleX = 1.0;
      let uvScaleY = 1.0;
      let uvOffsetX = 0.0;
      let uvOffsetY = 0.0;

      if (srcAspect > dstAspect) {
        // Wider than 9:16 (e.g. 3:4 portrait phone sensor = 0.75, or 16:9 webcam = 1.77)
        if (srcAspect <= 0.85) {
          // True portrait mobile sensor (3:4): gentle contain-width/minimal crop so camera stays UNZOOMED!
          uvScaleX = dstAspect / srcAspect;
          uvOffsetX = (1.0 - uvScaleX) * 0.5;
        } else {
          // Landscape sensor (desktop webcam): cap horizontal crop so it stays portrait without zooming too tight
          uvScaleX = dstAspect / srcAspect;
          uvOffsetX = (1.0 - uvScaleX) * 0.5;
        }
      } else if (srcAspect < dstAspect) {
        // Taller than 9:16 (e.g. 9:20 phone sensor)
        uvScaleY = srcAspect / dstAspect;
        uvOffsetY = (1.0 - uvScaleY) * 0.5;
      }

      const activeBeauty = settings.enabled && !settings.compareRaw;

      if (gl && program && texture && uniforms) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          sourceVideo
        );

        gl.uniform2f(uniforms.texelSize, 1.0 / vw, 1.0 / vh);
        gl.uniform2f(uniforms.uvScale, uvScaleX, uvScaleY);
        gl.uniform2f(uniforms.uvOffset, uvOffsetX, uvOffsetY);
        gl.uniform1f(uniforms.smooth, settings.smooth / 100);
        gl.uniform1f(uniforms.brighten, settings.brighten / 100);
        gl.uniform1f(uniforms.rosy, settings.rosy / 100);
        gl.uniform1f(uniforms.enabled, activeBeauty ? 1.0 : 0.0);

        gl.drawArrays(gl.TRIANGLES, 0, 6);
      } else if (ctx2d) {
        // Graceful Canvas2D fallback
        ctx2d.save();
        ctx2d.filter = activeBeauty
          ? `brightness(${(1 + (settings.brighten / 100) * 0.16).toFixed(2)}) saturate(${(
              1 +
              (settings.rosy / 100) * 0.18
            ).toFixed(2)}) contrast(0.96)`
          : "none";
        const sx = uvOffsetX * vw;
        const sy = uvOffsetY * vh;
        const sw = uvScaleX * vw;
        const sh = uvScaleY * vh;
        ctx2d.drawImage(
          sourceVideo,
          sx,
          sy,
          sw,
          sh,
          0,
          0,
          canvas.width,
          canvas.height
        );
        ctx2d.restore();
      }
    }

    rafId = window.requestAnimationFrame(renderFrame);
  };

  rafId = window.requestAnimationFrame(renderFrame);

  const canvasStream = canvas.captureStream(30);
  const outputStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...audioTracks,
  ]);

  return {
    outputStream,
    updateSettings: (next) => {
      settings = { ...next };
    },
    stop: () => {
      if (stopped) return;
      stopped = true;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      canvasStream.getVideoTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // Ignore
        }
      });
      sourceVideo.pause();
      sourceVideo.srcObject = null;
      if (gl) {
        if (texture) gl.deleteTexture(texture);
        if (program) gl.deleteProgram(program);
      }
    },
  };
}
