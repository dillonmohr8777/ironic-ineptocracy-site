// Procedural volumetric atmosphere rig for the full-viewport reading stage.
// Pure deterministic Three.js / WebGL2 shaders: no DOM, no textures, worker-safe.
import * as T from 'three';

const TAU = Math.PI * 2;
const clamp = (n, min, max) => (n < min ? min : n > max ? max : n);

function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function setPremultiplied(mat) {
  mat.transparent = true;
  mat.depthWrite = false;
  mat.blending = T.CustomBlending;
  mat.blendEquation = T.AddEquation;
  mat.blendSrc = T.OneFactor;
  mat.blendDst = T.OneMinusSrcAlphaFactor;
  mat.blendEquationAlpha = T.AddEquation;
  mat.blendSrcAlpha = T.OneFactor;
  mat.blendDstAlpha = T.OneMinusSrcAlphaFactor;
  return mat;
}

const NOISE_GLSL = `
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
`;

// Layer 1: Full-viewport clip-space backdrop anchored at world z = -4.
// Guarantees zero visible edges at any aspect ratio, camera shift, or scroll.
function createBackdrop(shared) {
  const geometry = new T.PlaneGeometry(2, 2, 1, 1);
  const material = new T.ShaderMaterial({
    uniforms: shared,
    depthWrite: false,
    depthTest: true,
    transparent: false,
    fog: false,
    vertexShader: `
      varying vec2 vNdc;
      varying float vAspect;

      void main() {
        vNdc = position.xy;
        vAspect = clamp(projectionMatrix[1][1] / max(abs(projectionMatrix[0][0]), 0.0001), 0.45, 3.2);
        vec4 refClip = projectionMatrix * modelViewMatrix * vec4(0.0, 0.0, -4.0, 1.0);
        float ndcZ = clamp(refClip.z / max(refClip.w, 0.0001), -0.99, 0.999);
        gl_Position = vec4(position.xy, ndcZ, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uProgress;
      uniform float uEngraving;
      uniform vec2 uPointer;
      uniform vec3 uMode;

      varying vec2 vNdc;
      varying float vAspect;

      ${NOISE_GLSL}

      void main() {
        vec2 ndc = vNdc;
        float aspect = vAspect;
        float dusk = uMode.x;
        float night = uMode.y;
        float day = uMode.z;

        // Subtle scroll choreography: horizon rises and atmospheric mood breathes.
        float p = clamp(uProgress, 0.0, 1.5);
        float scrollDrift = uProgress * 0.44;
        vec2 par = uPointer * vec2(0.072, 0.046);

        // Aspect-corrected coordinates for isotropic mist and radial fields.
        vec2 q = vec2(ndc.x * min(aspect, 2.35), ndc.y);
        float t = uTime * 0.046;

        // Two-octave domain-warped vapor field (cheap on phones, non-periodic).
        vec2 flow = vec2(
          q.x * 0.74 + par.x * 1.15 - t * 0.85,
          q.y * 0.94 + par.y * 0.95 - scrollDrift * 0.65 + t * 0.42
        );
        float n1 = vnoise(flow * 1.32 + vec2(3.1, 1.7));
        vec2 warp = vec2(n1 - 0.5, vnoise(flow * 1.12 + vec2(8.4, 5.2)) - 0.5);
        float n2 = vnoise(flow * 2.40 + warp * 1.18 + vec2(-t * 0.55, t * 0.35));
        float vapor = clamp(0.55 * n1 + 0.45 * n2, 0.0, 1.0);

        // Portrait-aware reading axis avoids any vertical seam on narrow mobile screens.
        float narrow = 1.0 - smoothstep(0.75, 1.32, aspect);
        float readAxis = mix(ndc.x, ndc.x * 0.60 + ndc.y * 0.38, narrow);
        float rightBias = smoothstep(-0.56 - 0.14 * narrow, 0.84, readAxis + par.x * 0.32);
        float subjectPool = smoothstep(-0.34 - 0.16 * narrow, 0.90, readAxis + par.x * 0.28);

        // Three-mode linear base palette (calibrated for warm-white dark / charcoal daylight text).
        vec3 baseLeft =
          vec3(0.0033, 0.0046, 0.0068) * dusk +
          vec3(0.0012, 0.0021, 0.0046) * night +
          vec3(0.848, 0.802, 0.712) * day;

        vec3 baseRight =
          vec3(0.0064, 0.0124, 0.0185) * dusk +
          vec3(0.0024, 0.0058, 0.0136) * night +
          vec3(0.678, 0.628, 0.538) * day;

        vec3 baseBottom =
          vec3(0.0025, 0.0038, 0.0056) * dusk +
          vec3(0.0009, 0.0017, 0.0038) * night +
          vec3(0.642, 0.588, 0.502) * day;

        float vGrad = smoothstep(-1.08, 0.92, ndc.y - 0.10 * p + par.y * 0.38);
        vec3 col = mix(baseLeft, baseRight, rightBias * (0.56 + 0.44 * vapor));
        col = mix(baseBottom, col, mix(0.42 + 0.58 * vGrad, 0.62 + 0.38 * vGrad, day));

        // Blue-slate-teal atmospheric haze pooling cleanly behind the right-half subject.
        float xRef = min(aspect, 2.05);
        vec2 hazeCenter = vec2(0.42 * xRef - par.x * 0.55, 0.08 - 0.16 * p - par.y * 0.40);
        vec2 dh = (q - hazeCenter) * vec2(0.70, 1.04);
        float hazeRadial = exp(-dot(dh, dh) * 1.08);
        float hazeOff = (ndc.y + 0.12 - 0.16 * p + (n1 - 0.5) * 0.24) * 1.85;
        float hazeBand = exp(-hazeOff * hazeOff);
        float hazeMask = (0.62 * hazeRadial + 0.38 * hazeBand * (0.35 + 0.65 * rightBias)) * (0.56 + 0.58 * vapor);
        hazeMask *= mix(0.14, 1.0, rightBias);

        vec3 tealHaze =
          vec3(0.012, 0.050, 0.072) * dusk +
          vec3(0.006, 0.024, 0.052) * night +
          vec3(0.552, 0.548, 0.496) * day;

        // Dark modes add cool blue-slate mist; daylight carves quiet travertine shadow depth on right.
        col += tealHaze * hazeMask * (1.0 - day) * (0.94 + 0.20 * sin(p * 3.14159));
        col = mix(col, tealHaze, clamp(hazeMask * day * 0.36, 0.0, 0.38));

        // High-right raking clerestory atmospheric wash (aligned with Layer 2 volumetric beams).
        vec2 rayOrigin = vec2(0.96 * min(aspect, 2.15) - par.x * 0.62, 1.08 - par.y * 0.42);
        vec2 toP = q - rayOrigin;
        float rakeAngle = -0.68 - 0.08 * p + uPointer.x * 0.035;
        vec2 rayDir = vec2(-cos(rakeAngle), sin(rakeAngle));
        vec2 rayPerp = vec2(-rayDir.y, rayDir.x);
        float along = dot(toP, rayDir);
        float across = dot(toP, rayPerp);
        float shaftBroad = exp(-across * across * 0.92) * smoothstep(-0.35, 0.32, along) * exp(-max(along, 0.0) * 0.50);
        float striations = 0.66 + 0.34 * sin(across * 5.1 + warp.x * 2.2 - t * 1.4);
        float rakeMask = shaftBroad * striations * smoothstep(-0.52 - 0.16 * narrow, 0.36, readAxis);

        vec3 rakeTint =
          vec3(0.022, 0.056, 0.072) * dusk +
          vec3(0.011, 0.028, 0.056) * night +
          vec3(0.992, 0.955, 0.870) * day;

        col += rakeTint * rakeMask * (1.0 - day) * 0.78;
        col = mix(col, rakeTint, clamp(rakeMask * day * 0.68, 0.0, 0.72));

        // Restrained blood amber-red glints separated cleanly from the cool slate haze.
        vec2 emberA = vec2(0.70 * xRef - par.x * 0.74, 0.14 - 0.14 * p - par.y * 0.42);
        vec2 deA = (q - emberA) * vec2(1.18, 1.36);
        float glintA = exp(-dot(deA, deA) * 2.35) * (0.64 + 0.52 * n2);

        vec2 emberB = vec2(0.38 * xRef - par.x * 0.48, -0.40 + 0.18 * p - par.y * 0.34);
        vec2 deB = (q - emberB) * vec2(0.92, 1.95);
        float glintB = exp(-dot(deB, deB) * 2.65) * (0.55 + 0.55 * n1);

        float emberMask = (0.74 * glintA + 0.46 * glintB) * subjectPool * (0.86 + 0.24 * (1.0 - min(p, 1.0)));

        vec3 bloodAmber =
          vec3(0.175, 0.022, 0.008) * dusk +
          vec3(0.088, 0.011, 0.006) * night +
          vec3(0.845, 0.655, 0.488) * day;

        col += bloodAmber * emberMask * (1.0 - day) * 0.52;
        col = mix(col, bloodAmber, clamp(emberMask * day * 0.24, 0.0, 0.26));

        // Distant horizon ambient city skyglow (soft atmospheric bed under Layer 3 bokeh).
        float horizonY = -0.34 + 0.24 * p - par.y * 0.28;
        float horizonOff = (ndc.y - horizonY) * 4.4;
        float horizonBand = exp(-horizonOff * horizonOff) * smoothstep(-0.72, 0.52, readAxis);
        float cityMod = 0.60 + 0.40 * vnoise(vec2(ndc.x * 4.8 + par.x * 1.4, 2.7 + uTime * 0.015));
        vec3 horizonGlow =
          vec3(0.026, 0.020, 0.022) * dusk +
          vec3(0.010, 0.019, 0.034) * night +
          vec3(0.935, 0.892, 0.805) * day;
        col += horizonGlow * horizonBand * cityMod * (1.0 - day) * 0.50;
        col = mix(col, horizonGlow, clamp(horizonBand * cityMod * day * 0.20, 0.0, 0.22));

        // Gentle left-column calm (gradual curve avoids vertical banding on mobile portrait).
        float leftCalm = (1.0 - smoothstep(-0.94, 0.22, readAxis));
        col = mix(col, baseLeft, leftCalm * mix(0.50, 0.58, day));

        // Subtle optical edge falloff (seamless, zero hard border).
        vec2 vig = ndc * vec2(0.80, 0.90);
        float edgeDist = dot(vig, vig);
        float darkVig = 1.0 - 0.28 * smoothstep(0.48, 1.78, edgeDist);
        col *= mix(darkVig, 1.0 - 0.055 * smoothstep(0.58, 1.88, edgeDist), day);

        gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>

        // Fine, interlaced lines like the engraved border of a banknote.
        // Draw on the paper behind the figure, never on the figure itself.
        if (uEngraving > 0.) {
          vec2 pos = vec2((ndc.x - .478) * vAspect, ndc.y + .12);
          float radius = length(pos);
          float theta = radius > .0001 ? atan(pos.y, pos.x) : 0.;
          float band = radius + .014*cos(16.*theta);
          float under = 1. - smoothstep(.785,.94,band);
          float width = max(fwidth(radius), .001);
          float frame = 1. - smoothstep(.0,1.08*width,min(abs(band-.927),abs(band-.946)));
          float weave = (band-.774)*114.0;
          float waves = sin(weave + 3.6*sin(16.*theta))*sin(weave - 3.6*sin(16.*theta));
          float braid = (1.-smoothstep(.0,.43,abs(waves)))*smoothstep(.59,.73,band)*(1.-smoothstep(.88,.919,band));
          float hatch = (.5+.5*cos(220.*band+2.*sin(theta*18.)))*under;
          vec3 ink = mix(vec3(.95,.72,.40),vec3(.40,.09,.145),day);
          float density = (.044*under + .026*hatch + .196*braid + .30*frame) * smoothstep(-.04,.19,ndc.x);
          gl_FragColor.rgb = mix(gl_FragColor.rgb,ink,density*uEngraving);
        }
        // Post-colorspace 35mm film grain + triangular anti-banding dither.
        float cadence = floor(uTime * 12.0);
        vec2 gCoord = gl_FragCoord.xy + vec2(fract(cadence * 0.1731) * 193.0, fract(cadence * 0.3177) * 271.0);
        float rA = hash21(gCoord);
        float rB = hash21(gCoord + vec2(17.13, 31.71));
        float tri = rA + rB - 1.0;

        float lum = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        float grainEnv = mix(0.65, 1.0, smoothstep(0.02, 0.25, lum)) * (1.0 - 0.36 * smoothstep(0.76, 1.0, lum));
        float grainAmp = mix(0.0115, 0.0095, day) * grainEnv;
        float dither = (hash21(gl_FragCoord.xy + vec2(5.3, 9.7)) - 0.5) * (1.2 / 255.0);

        gl_FragColor.rgb = clamp(gl_FragColor.rgb + vec3(tri * grainAmp + dither), 0.0, 1.0);
        gl_FragColor.a = 1.0;
      }
    `,
  });

  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'AtmosphereBackdrop';
  mesh.renderOrder = -100;
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

// Layer 2: Raking volumetric light beams entering from high right (1 merged draw call).
function createBeams(shared) {
  // 7 overlapping angled sheets across z = -3.45..-0.88 for genuine 3D depth parallax.
  // [originXNorm, originYNorm, baseWidth, length, angleRad, depthZ, strength, warmth, flare, phase]
  const specs = [
    [1.12, 1.24, 1.08, 11.4, -0.71, -3.45, 0.80, 0.18, 1.50, 0.3],
    [0.84, 1.28, 0.70, 10.6, -0.76, -3.00, 0.94, 0.58, 1.32, 1.4],
    [1.26, 1.04, 1.42, 11.8, -0.64, -2.55, 0.72, 0.12, 1.68, 2.7],
    [0.62, 1.32, 0.58, 9.8, -0.82, -2.15, 0.86, 0.78, 1.22, 3.9],
    [1.02, 1.18, 0.88, 10.8, -0.73, -1.75, 0.90, 0.38, 1.44, 5.1],
    [1.34, 0.86, 1.16, 10.4, -0.59, -1.30, 0.64, 0.86, 1.56, 6.2],
    [0.76, 1.25, 0.52, 9.2, -0.79, -0.88, 0.56, 0.48, 1.16, 7.5],
  ];

  const segs = 4;
  const vertsPerBeam = (segs + 1) * 2;
  const totalVerts = specs.length * vertsPerBeam;
  const positions = new Float32Array(totalVerts * 3);
  const aBeam0 = new Float32Array(totalVerts * 4);
  const aBeam1 = new Float32Array(totalVerts * 4);
  const aBeam2 = new Float32Array(totalVerts * 4);
  const indices = [];

  for (let b = 0; b < specs.length; b++) {
    const [ox, oy, width, length, angle, depthZ, strength, warmth, flare, phase] = specs[b];
    const baseV = b * vertsPerBeam;
    for (let s = 0; s <= segs; s++) {
      const v = s / segs;
      for (let side = 0; side < 2; side++) {
        const u = side === 0 ? -1 : 1;
        const idx = baseV + s * 2 + side;
        positions[idx * 3] = u;
        positions[idx * 3 + 1] = v;
        positions[idx * 3 + 2] = 0;

        aBeam0[idx * 4] = ox;
        aBeam0[idx * 4 + 1] = oy;
        aBeam0[idx * 4 + 2] = width;
        aBeam0[idx * 4 + 3] = length;

        aBeam1[idx * 4] = angle;
        aBeam1[idx * 4 + 1] = depthZ;
        aBeam1[idx * 4 + 2] = strength;
        aBeam1[idx * 4 + 3] = warmth;

        aBeam2[idx * 4] = flare;
        aBeam2[idx * 4 + 1] = phase;
        aBeam2[idx * 4 + 2] = b / specs.length;
        aBeam2[idx * 4 + 3] = 0;
      }
      if (s < segs) {
        const row = baseV + s * 2;
        indices.push(row, row + 1, row + 2, row + 1, row + 3, row + 2);
      }
    }
  }

  const geometry = new T.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
  geometry.setAttribute('aBeam0', new T.BufferAttribute(aBeam0, 4));
  geometry.setAttribute('aBeam1', new T.BufferAttribute(aBeam1, 4));
  geometry.setAttribute('aBeam2', new T.BufferAttribute(aBeam2, 4));

  const material = setPremultiplied(
    new T.ShaderMaterial({
      uniforms: shared,
      side: T.DoubleSide,
      depthTest: true,
      fog: false,
      vertexShader: `
        attribute vec4 aBeam0;
        attribute vec4 aBeam1;
        attribute vec4 aBeam2;

        uniform float uTime;
        uniform float uProgress;
        uniform vec2 uPointer;

        varying vec2 vParam;
        varying vec2 vNdc;
        varying vec4 vMeta;
        varying float vAspect;

        void main() {
          float u = position.x;
          float v = position.y;

          float oxNorm = aBeam0.x;
          float oyNorm = aBeam0.y;
          float baseW = aBeam0.z;
          float beamLen = aBeam0.w;

          float baseAngle = aBeam1.x;
          float z = aBeam1.y;
          float strength = aBeam1.z;
          float warmth = aBeam1.w;

          float flare = aBeam2.x;
          float phase = aBeam2.y;

          float projY = max(abs(projectionMatrix[1][1]), 0.0001);
          float aspect = clamp(projY / max(abs(projectionMatrix[0][0]), 0.0001), 0.45, 3.2);
          float dist = max(10.0 - z, 1.5);
          float halfH = dist / projY;
          float halfW = halfH * aspect;

          float p = clamp(uProgress, 0.0, 1.5);
          float depthScale = -z * 0.14;
          vec2 parallax = vec2(uPointer.x * depthScale, uPointer.y * depthScale * 0.62);
          float scrollLift = p * (0.48 + (-z) * 0.12);

          float xScale = mix(0.88, 1.0, smoothstep(0.65, 1.5, aspect));
          vec3 origin = vec3(
            oxNorm * halfW * xScale + parallax.x,
            oyNorm * halfH + scrollLift + parallax.y,
            z
          );

          float angle = baseAngle - 0.065 * p + uPointer.x * 0.028 + 0.012 * sin(uTime * 0.19 + phase);
          vec2 dir = vec2(-cos(angle), sin(angle));
          vec2 perp = vec2(-dir.y, dir.x);

          float spanScale = clamp(aspect * 0.46 + 0.56, 0.72, 1.38);
          float wHalf = baseW * (1.0 + flare * v) * mix(0.74, 1.08, smoothstep(0.6, 1.8, aspect));

          vec2 xy = origin.xy + dir * (v * beamLen * spanScale) + perp * (u * wHalf);
          float zPos = min(-0.45, z + u * 0.14 * (0.35 + 0.65 * v));

          vec4 clip = projectionMatrix * modelViewMatrix * vec4(xy, zPos, 1.0);
          gl_Position = clip;

          vParam = vec2(u, v);
          vNdc = clip.xy / max(clip.w, 0.0001);
          vMeta = vec4(strength, warmth, phase, (z + 3.6) / 3.0);
          vAspect = aspect;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uProgress;
        uniform vec3 uMode;

        varying vec2 vParam;
        varying vec2 vNdc;
        varying vec4 vMeta;
        varying float vAspect;

        ${NOISE_GLSL}

        void main() {
          float u = vParam.x;
          float v = vParam.y;
          float strength = vMeta.x;
          float warmth = vMeta.y;
          float phase = vMeta.z;

          float dusk = uMode.x;
          float night = uMode.y;
          float day = uMode.z;

          // Strict zero-at-boundary Gaussian cross-section: zero visible card edges ever.
          float across = exp(-5.0 * u * u) * (1.0 - smoothstep(0.22, 1.0, abs(u)));
          float along = smoothstep(0.0, 0.18, v) * pow(max(1.0 - v, 0.0001), 1.55);

          // Internal clerestory caustics + slow upward thermal dust drift inside the shaft.
          float t = uTime * 0.14;
          float caustic = 0.68 + 0.32 * sin(u * 5.2 + phase + 0.65 * sin(v * 3.0 - t * 0.7));
          float mist = 0.66 + 0.44 * vnoise(vec2(u * 2.2 + phase * 1.7, v * 3.4 - t * 0.65 + uProgress * 0.6));
          float breath = 0.90 + 0.10 * sin(uTime * 0.27 + phase);

          // Portrait-aware reading fade avoids vertical cutoff lines on narrow phones.
          float narrow = 1.0 - smoothstep(0.75, 1.32, vAspect);
          float readAxis = mix(vNdc.x, vNdc.x * 0.62 + vNdc.y * 0.36, narrow);
          float leftMask = smoothstep(-0.56 - 0.14 * narrow, 0.34, readAxis);
          float topSoft = (1.0 - smoothstep(0.72, 1.18, vNdc.y));

          float intensity = across * along * caustic * mist * breath * leftMask * topSoft * strength;
          if (intensity < 0.0015) discard;

          float rimWarm = smoothstep(-0.30, 0.85, u) * warmth;

          vec3 duskCool = vec3(0.068, 0.205, 0.270);
          vec3 duskWarm = vec3(0.42, 0.092, 0.034);
          vec3 nightCool = vec3(0.048, 0.138, 0.258);
          vec3 nightWarm = vec3(0.24, 0.056, 0.026);
          vec3 dayCool = vec3(0.996, 0.968, 0.892);
          vec3 dayWarm = vec3(1.0, 0.946, 0.818);

          vec3 col =
            mix(duskCool, duskWarm, rimWarm * 0.56) * dusk +
            mix(nightCool, nightWarm, rimWarm * 0.42) * night +
            mix(dayCool, dayWarm, rimWarm * 0.52) * day;

          // Convert straight linear scatter to output space before premultiplying.
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>

          float darkWeight = 1.0 - day;
          // Daylight uses refined sunlit cream scatter against the sculpted limestone shadow pocket.
          float scatterAlpha = intensity * mix(0.032, 0.265, day);
          vec3 glowOut = gl_FragColor.rgb * intensity * darkWeight * mix(0.118, 0.086, night);

          gl_FragColor = vec4(gl_FragColor.rgb * scatterAlpha + glowOut, scatterAlpha);
        }
      `,
    }),
  );

  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'AtmosphereBeams';
  mesh.renderOrder = -60;
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

// Layer 3: Out-of-focus distant city horizon lights + shallow-focus midground optical highlights.
// Quad billboards avoid GPU gl_PointSize clamps and render true anamorphic lens bokeh PSF.
function createBokeh(shared) {
  const rand = createRng(41029);
  const items = [];

  // Population A: 40 distant urban horizon points distributed across subtle architectural bands (z: -3.86..-3.12).
  // Kept deliberately fine and spaced so lights shimmer like a distant skyline across water, never blobby clumps.
  // [centerXNorm, centerYNorm, spreadX, spreadY, count, biasTint, scale]
  const bands = [
    [0.80, -0.35, 0.28, 0.12, 8, 0.12, 1.0],
    [0.52, -0.42, 0.26, 0.11, 8, 0.46, 0.92],
    [0.24, -0.47, 0.24, 0.10, 7, 0.72, 0.84],
    [0.90, -0.17, 0.20, 0.13, 5, 0.28, 0.82],
    [0.64, -0.22, 0.22, 0.09, 5, 0.56, 0.78],
    [0.00, -0.53, 0.24, 0.09, 4, 0.82, 0.72],
    [-0.26, -0.56, 0.22, 0.08, 3, 0.88, 0.66],
  ];

  for (const [cx, cy, sx, sy, count, tintBias, scale] of bands) {
    for (let i = 0; i < count; i++) {
      // Stratified horizontal spacing prevents lights from stacking into muddy blobs.
      const slot = (i + 0.18 + 0.64 * rand()) / count - 0.5;
      const xNorm = cx + slot * sx * 2.1;
      const yNorm = cy + (rand() - 0.5) * sy * 1.9;
      const z = -3.86 + rand() * 0.74;
      // Mix delicate distant pinprick bokeh with occasional wider far-defocus halos.
      const wide = i % 4 === 0;
      const radius = (wide ? 0.24 + rand() * 0.16 : 0.10 + Math.pow(rand(), 1.45) * 0.15) * scale;
      const tint = clamp(rand() * 0.70 + tintBias * 0.30, 0.0, 1.0);
      const strength = (wide ? 0.34 + 0.26 * rand() : 0.48 + 0.46 * rand()) * (xNorm < 0.0 ? 0.48 : 1.0);
      items.push({ xNorm, yNorm, z, radius, tint, strength, phase: rand() * TAU, kind: 0.0 });
    }
  }

  // Population B: 12 midground shallow-focus optical highlights in the right raking corridor (z: -2.55..-1.35).
  for (let i = 0; i < 12; i++) {
    const f = i / 11;
    const xNorm = 0.18 + f * 0.78 + (rand() - 0.5) * 0.16;
    const yNorm = -0.42 + f * 0.88 + (rand() - 0.5) * 0.30;
    const z = -2.55 + rand() * 1.18;
    const radius = 0.26 + rand() * 0.38;
    const tint = rand();
    const strength = 0.28 + 0.34 * rand();
    items.push({ xNorm, yNorm, z, radius, tint, strength, phase: rand() * TAU, kind: 1.0 });
  }

  const totalVerts = items.length * 4;
  const positions = new Float32Array(totalVerts * 3);
  const aAnchor = new Float32Array(totalVerts * 4);
  const aOptics = new Float32Array(totalVerts * 4);
  const indices = [];
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const base = i * 4;
    for (let c = 0; c < 4; c++) {
      const idx = base + c;
      positions[idx * 3] = corners[c][0];
      positions[idx * 3 + 1] = corners[c][1];
      positions[idx * 3 + 2] = 0;

      aAnchor[idx * 4] = it.xNorm;
      aAnchor[idx * 4 + 1] = it.yNorm;
      aAnchor[idx * 4 + 2] = it.z;
      aAnchor[idx * 4 + 3] = it.radius;

      aOptics[idx * 4] = it.tint;
      aOptics[idx * 4 + 1] = it.strength;
      aOptics[idx * 4 + 2] = it.phase;
      aOptics[idx * 4 + 3] = it.kind;
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  const geometry = new T.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
  geometry.setAttribute('aAnchor', new T.BufferAttribute(aAnchor, 4));
  geometry.setAttribute('aOptics', new T.BufferAttribute(aOptics, 4));

  const material = setPremultiplied(
    new T.ShaderMaterial({
      uniforms: shared,
      depthTest: true,
      fog: false,
      vertexShader: `
        attribute vec4 aAnchor;
        attribute vec4 aOptics;

        uniform float uTime;
        uniform float uProgress;
        uniform vec2 uPointer;

        varying vec2 vCorner;
        varying vec2 vNdc;
        varying vec4 vOptics;
        varying float vAspect;

        void main() {
          vec2 corner = position.xy;
          float xNorm = aAnchor.x;
          float yNorm = aAnchor.y;
          float z = aAnchor.z;
          float radius = aAnchor.w;
          float phase = aOptics.z;
          float kind = aOptics.w;

          float projY = max(abs(projectionMatrix[1][1]), 0.0001);
          float aspect = clamp(projY / max(abs(projectionMatrix[0][0]), 0.0001), 0.45, 3.2);
          float dist = max(10.0 - z, 1.5);
          float halfH = dist / projY;
          float halfW = halfH * aspect;

          float p = clamp(uProgress, 0.0, 1.5);
          float parScale = -z * 0.115;
          vec2 par = vec2(uPointer.x * parScale, uPointer.y * parScale * 0.62);

          vec2 drift = kind > 0.5
            ? vec2(0.14 * sin(uTime * 0.17 + phase), 0.12 * cos(uTime * 0.13 + phase * 1.3))
            : vec2(0.018 * sin(uTime * 0.09 + phase), 0.014 * cos(uTime * 0.07 + phase));

          float scrollShift = kind > 0.5 ? p * 0.95 : p * 0.55;
          float xWorld = xNorm * halfW + par.x + drift.x;
          float yWorld = yNorm * halfH + scrollShift + par.y + drift.y;

          if (kind > 0.5) {
            float span = halfH * 2.15;
            yWorld = mod(yWorld + span * 0.5, span) - span * 0.5;
          }

          vec4 mvCenter = modelViewMatrix * vec4(xWorld, yWorld, z, 1.0);
          // Subtle anamorphic lens ovality without extreme edge pinching.
          float mobileScale = mix(0.72, 1.0, smoothstep(0.6, 1.4, aspect));
          vec2 quadSize = vec2(0.90, 1.04) * radius * mobileScale;
          vec4 mvPos = mvCenter + vec4(corner * quadSize, 0.0, 0.0);

          vec4 clip = projectionMatrix * mvPos;
          vec4 centerClip = projectionMatrix * mvCenter;
          gl_Position = clip;

          vCorner = corner;
          vNdc = centerClip.xy / max(centerClip.w, 0.0001);
          vOptics = aOptics;
          vAspect = aspect;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uMode;

        varying vec2 vCorner;
        varying vec2 vNdc;
        varying vec4 vOptics;
        varying float vAspect;

        void main() {
          float tint = vOptics.x;
          float strength = vOptics.y;
          float phase = vOptics.z;
          float kind = vOptics.w;

          float dusk = uMode.x;
          float night = uMode.y;
          float day = uMode.z;

          // Restrained optical cat's-eye squeeze toward outer frame corners.
          vec2 p = vCorner;
          float edgeR = min(length(vNdc), 1.35);
          if (edgeR > 0.05) {
            vec2 radial = vNdc / edgeR;
            float squeeze = 1.0 + 0.11 * smoothstep(0.45, 1.35, edgeR);
            float proj = dot(p, radial);
            p += radial * proj * (squeeze - 1.0);
          }

          float r2 = dot(p, p);
          if (r2 >= 1.0) discard;
          float r = sqrt(r2);

          // Vintage cinema optical PSF: soft Gaussian core + feathered optical shoulder
          // + whisper-soft spherical aberration halo (never a hard cutout circle).
          float core = exp(-3.6 * r2);
          float disc = (1.0 - smoothstep(0.22, 1.0, r));
          float edgeSoft = (1.0 - smoothstep(0.42, 1.0, r));
          float ringOff = r - 0.55;
          float aberration = exp(-15.0 * ringOff * ringOff) * edgeSoft;
          float psf = (0.58 * core + 0.28 * disc * disc + 0.14 * aberration) * edgeSoft;

          // Glacial atmospheric heat-haze scintillation (calm, distant, never blinking).
          float shimmer = 0.85 + 0.15 * sin(uTime * (0.42 + 0.32 * fract(phase)) + phase * 3.1);

          float narrow = 1.0 - smoothstep(0.75, 1.32, vAspect);
          float readAxis = mix(vNdc.x, vNdc.x * 0.62 + vNdc.y * 0.34, narrow);
          float leftMask = kind > 0.5
            ? smoothstep(-0.40 - 0.12 * narrow, 0.38, readAxis)
            : smoothstep(-0.82, 0.20, readAxis);
          float vertSoft = (1.0 - smoothstep(0.72, 1.15, abs(vNdc.y)));

          float w = psf * shimmer * strength * leftMask * vertSoft;
          if (w < 0.001) discard;

          // Archetype colors: warm sodium amber, blood crimson beacon, hazy slate-teal facade glow.
          vec3 cAmber = vec3(0.72, 0.25, 0.062);
          vec3 cCrimson = vec3(0.60, 0.065, 0.028);
          vec3 cTeal = vec3(0.10, 0.34, 0.44);

          vec3 nightTint = tint < 0.38
            ? mix(cAmber, cCrimson, tint / 0.38)
            : tint < 0.64
              ? mix(cCrimson, cTeal, (tint - 0.38) / 0.26)
              : mix(cTeal, vec3(0.22, 0.38, 0.48), (tint - 0.64) / 0.36);

          vec3 darkCol = mix(nightTint * vec3(1.10, 1.02, 0.92), nightTint * vec3(0.88, 1.04, 1.16), r * 0.65);

          // Daylight transforms distant lights into quiet sunlit limestone and glass reflections.
          vec3 dayCol = mix(vec3(1.0, 0.972, 0.896), vec3(0.915, 0.822, 0.692), tint * 0.52);

          vec3 col =
            darkCol * (dusk + night * 0.88) +
            dayCol * day;

          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>

          float darkWeight = 1.0 - day;
          float kindScale = kind > 0.5 ? 0.56 : 0.84;
          float scatterAlpha = w * kindScale * mix(0.014, 0.088, day);
          vec3 glowOut = gl_FragColor.rgb * w * kindScale * darkWeight * mix(0.108, 0.092, night);

          gl_FragColor = vec4(gl_FragColor.rgb * scatterAlpha + glowOut, scatterAlpha);
        }
      `,
    }),
  );

  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'AtmosphereCityBokeh';
  mesh.renderOrder = -40;
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

// Layer 4: Subtle 3D floating dust motes with optical Circle-of-Confusion DOF and dynamic beam lighting.
function createMotes(shared) {
  const rand = createRng(170941);
  const count = 112;
  const totalVerts = count * 4;
  const positions = new Float32Array(totalVerts * 3);
  const aOrigin = new Float32Array(totalVerts * 4);
  const aSeed = new Float32Array(totalVerts * 4);
  const indices = [];
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];

  for (let i = 0; i < count; i++) {
    const bias = rand();
    const xNorm = bias < 0.76 ? -0.12 + rand() * 1.18 : -0.96 + rand() * 0.88;
    const yNorm = -1.05 + rand() * 2.1;
    // Depth spans behind subject (-3.2) through focal plane (0.0) into gentle foreground (+2.4).
    const zRoll = rand();
    const z = zRoll < 0.68 ? -3.2 + rand() * 3.1 : -0.1 + rand() * 2.5;
    const size = 0.015 + Math.pow(rand(), 1.8) * 0.022;

    const phase = rand() * TAU;
    const speed = 0.45 + rand() * 0.95;
    const warmth = rand();
    const driftAmp = 0.14 + rand() * 0.28;

    const base = i * 4;
    for (let c = 0; c < 4; c++) {
      const idx = base + c;
      positions[idx * 3] = corners[c][0];
      positions[idx * 3 + 1] = corners[c][1];
      positions[idx * 3 + 2] = 0;

      aOrigin[idx * 4] = xNorm;
      aOrigin[idx * 4 + 1] = yNorm;
      aOrigin[idx * 4 + 2] = z;
      aOrigin[idx * 4 + 3] = size;

      aSeed[idx * 4] = phase;
      aSeed[idx * 4 + 1] = speed;
      aSeed[idx * 4 + 2] = warmth;
      aSeed[idx * 4 + 3] = driftAmp;
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  const geometry = new T.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
  geometry.setAttribute('aOrigin', new T.BufferAttribute(aOrigin, 4));
  geometry.setAttribute('aSeed', new T.BufferAttribute(aSeed, 4));

  const material = setPremultiplied(
    new T.ShaderMaterial({
      uniforms: shared,
      depthTest: true,
      fog: false,
      vertexShader: `
        attribute vec4 aOrigin;
        attribute vec4 aSeed;

        uniform float uTime;
        uniform float uProgress;
        uniform vec2 uPointer;

        varying vec2 vCorner;
        varying vec2 vNdc;
        varying vec4 vMote;

        void main() {
          vec2 corner = position.xy;
          float xNorm = aOrigin.x;
          float yNorm = aOrigin.y;
          float z = aOrigin.z;
          float baseSize = aOrigin.w;

          float phase = aSeed.x;
          float speed = aSeed.y;
          float warmth = aSeed.z;
          float driftAmp = aSeed.w;

          float projY = max(abs(projectionMatrix[1][1]), 0.0001);
          float aspect = clamp(projY / max(abs(projectionMatrix[0][0]), 0.0001), 0.45, 3.2);
          float dist = max(10.0 - z, 1.5);
          float halfH = dist / projY;
          float halfW = halfH * aspect;

          // Laminar convective drift in 3D (completely deterministic from t & phase).
          float t = uTime * 0.24 * speed;
          float dx = driftAmp * (0.65 * sin(t + phase) + 0.35 * cos(t * 0.61 + phase * 2.1));
          float dy = driftAmp * 0.55 * sin(t * 0.77 + phase * 1.4) + uTime * (0.045 + 0.03 * speed);
          float dz = 0.16 * sin(t * 0.52 + phase * 1.7);

          float zCur = z + dz;
          // Crossing depth parallax relative to subject plane z = 0.
          vec2 par = vec2(uPointer.x * (-zCur * 0.135), uPointer.y * (-zCur * 0.085));
          float scrollRate = 1.65 + (zCur + 3.2) * 0.32;

          float spanY = halfH * 2.3;
          float rawY = yNorm * halfH + dy + uProgress * scrollRate + par.y;
          float yCur = mod(rawY + spanY * 0.5, spanY) - spanY * 0.5;
          float wrapFade = smoothstep(0.0, 0.16, 1.0 - abs(yCur) / (spanY * 0.5));

          float spanX = halfW * 2.25;
          float rawX = xNorm * halfW + dx + par.x;
          float xCur = mod(rawX + spanX * 0.5, spanX) - spanX * 0.5;
          float xFade = smoothstep(0.0, 0.12, 1.0 - abs(xCur) / (spanX * 0.5));

          // Proximity to the high-right raking light corridor drives dynamic mote catches.
          vec2 rayOrigin = vec2(0.95 * halfW, 1.15 * halfH);
          vec2 toM = vec2(xCur, yCur) - rayOrigin;
          float rakeAngle = -0.72 - 0.06 * clamp(uProgress, 0.0, 1.5);
          vec2 rayDir = vec2(-cos(rakeAngle), sin(rakeAngle));
          vec2 rayPerp = vec2(-rayDir.y, rayDir.x);
          float along = dot(toM, rayDir);
          float across = dot(toM, rayPerp);
          float inBeam = exp(-(across * across) / max(halfH * halfH * 0.55, 0.5)) *
                         smoothstep(-0.5, 1.0, along) *
                         exp(-max(along, 0.0) * 0.12);

          // Physical shallow depth-of-field Circle of Confusion around subject plane z = 0.
          float coc = clamp(abs(zCur) / 2.65, 0.0, 1.0);
          float radius = baseSize * (1.0 + 4.9 * coc * coc);
          float energy = 1.0 / (1.0 + 7.2 * coc * coc);

          float tumble = 0.52 + 0.48 * pow(0.5 + 0.5 * sin(uTime * (0.85 + 0.7 * speed) + phase * 4.3), 2.0);
          float lit = (0.24 + 0.96 * inBeam) * energy * tumble * wrapFade * xFade;

          vec4 mvCenter = modelViewMatrix * vec4(xCur, yCur, zCur, 1.0);
          vec2 shape = mix(vec2(1.12, 0.88), vec2(0.92, 1.06), coc);
          float cRot = cos(phase + uTime * 0.12);
          float sRot = sin(phase + uTime * 0.12);
          vec2 rotCorner = vec2(corner.x * cRot - corner.y * sRot, corner.x * sRot + corner.y * cRot);
          vec4 mvPos = mvCenter + vec4(rotCorner * shape * radius, 0.0, 0.0);

          vec4 clip = projectionMatrix * mvPos;
          vec4 centerClip = projectionMatrix * mvCenter;
          gl_Position = clip;

          vCorner = corner;
          vNdc = centerClip.xy / max(centerClip.w, 0.0001);
          vMote = vec4(lit, coc, warmth, inBeam);
        }
      `,
      fragmentShader: `
        uniform vec3 uMode;

        varying vec2 vCorner;
        varying vec2 vNdc;
        varying vec4 vMote;

        void main() {
          float lit = vMote.x;
          float coc = vMote.y;
          float warmth = vMote.z;
          float inBeam = vMote.w;

          float dusk = uMode.x;
          float night = uMode.y;
          float day = uMode.z;

          float r2 = dot(vCorner, vCorner);
          if (r2 >= 1.0) discard;
          float r = sqrt(r2);

          float sharpProfile = exp(-5.8 * r2) * (1.0 - smoothstep(0.18, 1.0, r));
          float bokehProfile = (0.55 * exp(-2.8 * r2) + 0.38 * pow((1.0 - smoothstep(0.25, 1.0, r)), 1.6)) * (1.0 - smoothstep(0.35, 1.0, r));
          float shape = mix(sharpProfile, bokehProfile, smoothstep(0.15, 0.78, coc));

          // Attenuate softly over LEFT text column so typography stays clean.
          float leftMask = mix(0.22, 1.0, smoothstep(-0.62, 0.28, vNdc.x));
          float alphaVal = shape * lit * leftMask;
          if (alphaVal < 0.002) discard;

          vec3 duskCool = vec3(0.40, 0.64, 0.72);
          vec3 duskAmber = vec3(0.88, 0.40, 0.18);
          vec3 nightCool = vec3(0.34, 0.56, 0.78);
          vec3 nightAmber = vec3(0.70, 0.28, 0.14);
          vec3 daySpeck = mix(vec3(1.0, 0.975, 0.910), vec3(0.62, 0.53, 0.42), (1.0 - inBeam) * 0.45);

          float warmMix = clamp(warmth * 0.62 + inBeam * 0.38, 0.0, 1.0);
          vec3 col =
            mix(duskCool, duskAmber, warmMix) * dusk +
            mix(nightCool, nightAmber, warmMix * 0.80) * night +
            daySpeck * day;

          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>

          float darkWeight = 1.0 - day;
          float scatterAlpha = alphaVal * mix(0.075, 0.34, day);
          vec3 glowOut = gl_FragColor.rgb * alphaVal * darkWeight * mix(0.30, 0.25, night);

          gl_FragColor = vec4(gl_FragColor.rgb * scatterAlpha + glowOut, scatterAlpha);
        }
      `,
    }),
  );

  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'AtmosphereMotes';
  mesh.renderOrder = 20;
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

export function atmosphere() {
  const group = new T.Group();
  group.name = 'AtmosphereRig';

  const shared = {
    uTime: { value: 0 },
    uProgress: { value: 0 },
    uEngraving: { value: 0 },
    uPointer: { value: new T.Vector2(0, 0) },
    uMode: { value: new T.Vector3(1, 0, 0) },
  };

  group.add(
    createBackdrop(shared),
    createBeams(shared),
    createBokeh(shared),
    createMotes(shared),
  );

  function update(t = 0, progress = 0, x = 0, y = 0, mode = 'dusk', engraving = 0) {
    shared.uEngraving.value = engraving;
    shared.uTime.value = Number.isFinite(t) ? t : 0;
    shared.uProgress.value = Number.isFinite(progress) ? clamp(progress, -0.5, 4.0) : 0;
    shared.uPointer.value.set(
      Number.isFinite(x) ? clamp(x, -1, 1) : 0,
      Number.isFinite(y) ? clamp(y, -1, 1) : 0,
    );
    if (mode === 'daylight') shared.uMode.value.set(0, 0, 1);
    else if (mode === 'midnight') shared.uMode.value.set(0, 1, 0);
    else shared.uMode.value.set(1, 0, 0);
  }

  update(0, 0, 0, 0, 'dusk');
  return { group, update };
}
