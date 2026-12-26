// Purely visual sculptural double helix for The Ironic Ineptocracy.
// Jeweler's macro study in translucent ruby and pale gold/silver glass beads,
// satin filament ribbons, and occasional aged golden sovereign discs.
// Zero DOM, WebGL worker-safe, instanced, no transmission or framebuffer pass.
import * as T from 'three';

const { sin, cos, atan2, hypot, abs, pow, min, max, exp, PI } = Math;
const TAU = PI * 2;
const clamp = (x, lo, hi) => min(hi, max(lo, x));
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

function makeRng(seed) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296);
}

// Proportions: Y up, axis vertical, centered at origin, height 6.00, width ~2.55,
// facing +Z with an asymmetric major/minor groove silhouette.
const SPAN_Y = 5.82;
const BASE_RADIUS = 1.072;
const TURNS = 1.48;
const TOTAL_ANGLE = TURNS * TAU;
const GROOVE_OFFSET = 2.48; // ~142 deg: iconic major/minor groove asymmetry
const PHASE_CENTER_A = 2.76; // Central major groove opens cleanly toward +Z

function radiusEnvelope(s) {
  const u = 2 * s - 1;
  return BASE_RADIUS * (1 - 0.135 * u * u * u * u);
}

function strandAngle(s, strand) {
  const aA = PHASE_CENTER_A + (s - 0.5) * TOTAL_ANGLE;
  return strand === 0 ? aA : aA - GROOVE_OFFSET;
}

export function strandPoint(s, strand, out) {
  const a = strandAngle(s, strand);
  const r = radiusEnvelope(s);
  return out.set(r * cos(a), (s - 0.5) * SPAN_Y, r * sin(a));
}

const _tmpA = new T.Vector3();
const _tmpB = new T.Vector3();
const _tmpC = new T.Vector3();

function strandFrame(s, strand, pOut, tOut, nOut, bOut) {
  const eps = 0.0012;
  strandPoint(s, strand, pOut);
  strandPoint(max(0, s - eps), strand, _tmpA);
  strandPoint(min(1, s + eps), strand, _tmpB);
  tOut.subVectors(_tmpB, _tmpA).normalize();
  const a = strandAngle(s, strand);
  _tmpC.set(cos(a), 0, sin(a));
  bOut.crossVectors(tOut, _tmpC).normalize();
  nOut.crossVectors(bOut, tOut).normalize();
}

// Sculpted satin filament ribbon: lenticular cambered silk band with crisp
// beveled shoulders that sweep liquid specular highlights along the twist.
function buildRibbonGeometry(strand, widthHalf, thickHalf, rollBias = 0.44) {
  const segs = 128;
  const profN = 12;
  const ringVerts = profN + 1;
  const vertCount = (segs + 1) * ringVerts + 2;
  const pos = new Float32Array(vertCount * 3);
  const uv = new Float32Array(vertCount * 2);
  const indices = [];

  const profU = new Float32Array(ringVerts);
  const profV = new Float32Array(ringVerts);
  for (let j = 0; j <= profN; j++) {
    const phi = (j / profN) * TAU;
    const c = cos(phi);
    const sn = sin(phi);
    const edge = pow(abs(c), 0.85) * (c < 0 ? -1 : 1);
    const crown = pow(abs(sn), 1.12) * (sn < 0 ? -1 : 1);
    profU[j] = edge * widthHalf;
    profV[j] = crown * thickHalf * (0.76 + 0.24 * (1 - c * c));
  }

  const p = new T.Vector3();
  const t = new T.Vector3();
  const n = new T.Vector3();
  const b = new T.Vector3();

  for (let i = 0; i <= segs; i++) {
    const s = i / segs;
    strandFrame(s, strand, p, t, n, b);
    const tipFade = smoothstep(0, 0.055, s) * smoothstep(0, 0.055, 1 - s);
    const scaleW = 0.16 + 0.84 * tipFade;
    const scaleH = 0.38 + 0.62 * tipFade;

    const roll = (strand === 0 ? 1 : -1) * (rollBias + 0.22 * sin(s * TAU * 1.5));
    const cr = cos(roll);
    const sr = sin(roll);

    for (let j = 0; j <= profN; j++) {
      const lu = profU[j] * scaleW;
      const lv = profV[j] * scaleH;
      const rb = lu * cr - lv * sr;
      const rn = lu * sr + lv * cr;
      const idx = i * ringVerts + j;
      pos[idx * 3] = p.x + b.x * rb + n.x * rn;
      pos[idx * 3 + 1] = p.y + b.y * rb + n.y * rn;
      pos[idx * 3 + 2] = p.z + b.z * rb + n.z * rn;
      uv[idx * 2] = s;
      uv[idx * 2 + 1] = j / profN;
    }
  }

  const startCap = (segs + 1) * ringVerts;
  const endCap = startCap + 1;
  strandPoint(0, strand, p);
  pos[startCap * 3] = p.x;
  pos[startCap * 3 + 1] = p.y;
  pos[startCap * 3 + 2] = p.z;
  uv[startCap * 2] = 0;
  uv[startCap * 2 + 1] = 0.5;

  strandPoint(1, strand, p);
  pos[endCap * 3] = p.x;
  pos[endCap * 3 + 1] = p.y;
  pos[endCap * 3 + 2] = p.z;
  uv[endCap * 2] = 1;
  uv[endCap * 2 + 1] = 0.5;

  for (let i = 0; i < segs; i++) {
    const r0 = i * ringVerts;
    const r1 = (i + 1) * ringVerts;
    for (let j = 0; j < profN; j++) {
      indices.push(r0 + j, r1 + j, r0 + j + 1);
      indices.push(r0 + j + 1, r1 + j, r1 + j + 1);
    }
  }
  const lastRow = segs * ringVerts;
  for (let j = 0; j < profN; j++) {
    indices.push(startCap, j, j + 1);
    indices.push(endCap, lastRow + j + 1, lastRow + j);
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Companion hairline filigree tension wires gracefully converging right into
// the exact finial endpoints with zero protruding tips.
function buildFiligreeGeometry() {
  const segs = 104;
  const sides = 6;
  const ring = sides + 1;
  const perStrand = (segs + 1) * ring;
  const pos = new Float32Array(perStrand * 2 * 3);
  const uv = new Float32Array(perStrand * 2 * 2);
  const indices = [];

  const p = new T.Vector3();
  const t = new T.Vector3();
  const n = new T.Vector3();
  const b = new T.Vector3();

  for (let strand = 0; strand < 2; strand++) {
    const vBase = strand * perStrand;
    for (let i = 0; i <= segs; i++) {
      const s = i / segs;
      strandFrame(s, strand, p, t, n, b);
      const endJoin = smoothstep(0, 0.08, s) * smoothstep(0, 0.08, 1 - s);
      const rad = 0.0135 * (0.35 + 0.65 * endJoin);
      const latShift = (strand === 0 ? 1 : -1) * (0.064 + 0.018 * sin(s * TAU * 3)) * endJoin;
      const radShift = -0.064 * endJoin;
      const cx = p.x + n.x * radShift + b.x * latShift;
      const cy = p.y + n.y * radShift + b.y * latShift;
      const cz = p.z + n.z * radShift + b.z * latShift;
      for (let j = 0; j <= sides; j++) {
        const phi = (j / sides) * TAU;
        const c = cos(phi);
        const sn = sin(phi);
        const idx = vBase + i * ring + j;
        pos[idx * 3] = cx + (b.x * c + n.x * sn) * rad;
        pos[idx * 3 + 1] = cy + (b.y * c + n.y * sn) * rad;
        pos[idx * 3 + 2] = cz + (b.z * c + n.z * sn) * rad;
        uv[idx * 2] = s;
        uv[idx * 2 + 1] = j / sides;
      }
      if (i < segs) {
        const r0 = vBase + i * ring;
        const r1 = vBase + (i + 1) * ring;
        for (let j = 0; j < sides; j++) {
          indices.push(r0 + j, r1 + j, r0 + j + 1);
          indices.push(r0 + j + 1, r1 + j, r1 + j + 1);
        }
      }
    }
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Sculpted antique sovereign coin relief (purely geometric statecraft heraldry):
// crisp stepped rim, fine beaded denticles, twin laurel arcs, fluted central pillar
// and balanced scales emblem.
function coinReliefHeight(r, theta) {
  let h = 0;
  // Crisp raised bezel collar
  const rimUp = smoothstep(0.84, 0.895, r) * (1 - smoothstep(0.96, 1.0, r) * 0.42);
  h += rimUp * 0.0105;

  // 32 fine beaded mint denticles inside the collar
  const pearlRing = exp(-pow((r - 0.78) / 0.032, 2));
  const pearlDots = pow(0.5 + 0.5 * cos(32 * theta), 2.2);
  h += pearlRing * pearlDots * 0.0038;

  // Inner concentric hairline ring
  h += exp(-pow((r - 0.655) / 0.019, 2)) * 0.0032;

  // Fine sunburst guilloche fluting across the field
  const fieldMask = smoothstep(0.24, 0.34, r) * (1 - smoothstep(0.59, 0.65, r));
  h += fieldMask * (0.5 + 0.5 * cos(36 * theta)) * 0.001;

  // Sculpted sovereign crest: balanced pillar, crossbar, twin balance pans & laurel arcs
  const x = r * cos(theta);
  const y = r * sin(theta);
  const pillar = exp(-pow(x / 0.052, 2)) * smoothstep(-0.42, -0.34, y) * (1 - smoothstep(0.36, 0.44, y));
  const base = exp(-pow((y + 0.36) / 0.044, 2)) * (1 - smoothstep(0.18, 0.25, abs(x)));
  const beam = exp(-pow((y - 0.21) / 0.036, 2)) * (1 - smoothstep(0.31, 0.39, abs(x)));
  const panL = exp(-(pow((x + 0.30) / 0.078, 2) + pow((y - 0.01) / 0.056, 2)));
  const panR = exp(-(pow((x - 0.30) / 0.078, 2) + pow((y - 0.01) / 0.056, 2)));
  const crown = exp(-(pow(x / 0.07, 2) + pow((y - 0.36) / 0.07, 2)));
  const arcR =
    exp(-pow((r - 0.51) / 0.032, 2)) *
    smoothstep(0.26, 0.52, abs(cos(theta))) *
    (0.6 + 0.4 * cos(20 * theta));

  const emblem = min(
    1,
    pillar * 0.95 + base * 0.85 + beam * 0.85 + panL * 0.78 + panR * 0.78 + crown * 0.9 + arcR * 0.62,
  );
  h += emblem * 0.0056;
  return h;
}

// Custom 3D antique sovereign coin disc: sleek circular silhouette with fine
// authentic milled edge reeding (zero scalloped distortion), stepped rim & relief.
function buildCoinGeometry() {
  const R = 0.205;
  const baseHalfH = 0.0185;
  const segs = 60;
  const rings = [0, 0.14, 0.28, 0.42, 0.54, 0.655, 0.73, 0.78, 0.84, 0.895, 0.955, 1.0];
  const rCount = rings.length;
  const positions = [];
  const uvs = [];
  const indices = [];

  // Subtle fine authentic reeding (barely ripples the silhouette, catches edge glints).
  const milledR = (theta) => R * (1 + 0.0034 * cos(60 * theta));

  function addFace(sign) {
    const start = positions.length / 3;
    for (let ri = 0; ri < rCount; ri++) {
      const rf = rings[ri];
      for (let si = 0; si <= segs; si++) {
        const theta = (si / segs) * TAU;
        const rActual = rf * milledR(theta);
        const tRelief = sign > 0 ? theta : PI - theta;
        const relief = coinReliefHeight(rf, tRelief);
        const edgeChamfer = rf > 0.955 ? -0.0032 * ((rf - 0.955) / 0.045) : 0;
        const z = sign * (baseHalfH + relief + edgeChamfer);
        positions.push(rActual * cos(theta), rActual * sin(theta), z);
        uvs.push(0.5 + 0.48 * rf * cos(tRelief), 0.5 + 0.48 * rf * sin(tRelief));
      }
    }
    const stride = segs + 1;
    for (let ri = 0; ri < rCount - 1; ri++) {
      for (let si = 0; si < segs; si++) {
        const a = start + ri * stride + si;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        if (sign > 0) {
          indices.push(a, c, b, b, c, d);
        } else {
          indices.push(a, b, c, b, d, c);
        }
      }
    }
  }

  addFace(1);
  addFace(-1);

  // Fine milled perimeter wall connecting front and back rims.
  const edgeStart = positions.length / 3;
  const edgeZ = baseHalfH + coinReliefHeight(1.0, 0) - 0.0032;
  for (let row = 0; row < 2; row++) {
    const z = row === 0 ? edgeZ : -edgeZ;
    for (let si = 0; si <= segs; si++) {
      const theta = (si / segs) * TAU;
      const rEdge = milledR(theta);
      positions.push(rEdge * cos(theta), rEdge * sin(theta), z);
      // Sample bright burnished rim band of texture (r ~ 0.92).
      uvs.push(0.5 + 0.44 * cos(theta), 0.5 + 0.44 * sin(theta));
    }
  }
  const stride = segs + 1;
  for (let si = 0; si < segs; si++) {
    const a = edgeStart + si;
    const b = a + 1;
    const c = a + stride;
    const d = c + 1;
    indices.push(a, b, c, b, d, c);
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Pure-math 256x256 DataTexture: luminous burnished 22k antique sovereign gold
// with crisp dark-bronze patina settled cleanly inside embossed grooves.
function buildAgedCoinTexture() {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  const rand = makeRng(41017);

  for (let py = 0; py < size; py++) {
    const ny = ((py + 0.5) / size) * 2 - 1;
    for (let px = 0; px < size; px++) {
      const nx = ((px + 0.5) / size) * 2 - 1;
      const r = hypot(nx, ny) / 0.96;
      const theta = atan2(ny, nx);
      const rc = min(1, r);

      const h = coinReliefHeight(rc, theta);
      const hOut = coinReliefHeight(min(1, rc + 0.018), theta);
      const hIn = coinReliefHeight(max(0, rc - 0.018), theta);
      const crevice = max(0, (hOut + hIn) * 0.5 - h);

      // Crisp antique bronze crevice patina around the bezel trench & embossed sovereign emblem
      const trench = exp(-pow((rc - 0.845) / 0.024, 2)) * 0.72 + exp(-pow((rc - 0.682) / 0.018, 2)) * 0.44;
      const raised = clamp(h / 0.0088, 0, 1);

      const lathe = 0.045 * sin(rc * 210) + 0.025 * cos(theta * 48);
      const wear = (rand() - 0.5) * 0.06 + 0.04 * sin(nx * 19 + ny * 13) * cos(ny * 17 - nx * 11);

      const polish = clamp(0.50 + 0.50 * raised - trench * 0.64 - crevice * 34.0 + lathe + wear, 0.10, 1.0);

      // Deep antique umber crevice [84, 56, 20] -> warm aged 22k gold [244, 204, 110] -> burnished crown [255, 240, 182]
      const hi = smoothstep(0.62, 1.0, polish);
      const rCol = 84 + (244 - 84) * polish + (255 - 244) * hi * 0.85;
      const gCol = 56 + (204 - 56) * polish + (240 - 204) * hi * 0.85;
      const bCol = 20 + (110 - 20) * polish + (182 - 110) * hi * 0.75;

      const idx = (py * size + px) * 4;
      data[idx] = clamp(Math.round(rCol), 0, 255);
      data[idx + 1] = clamp(Math.round(gCol), 0, 255);
      data[idx + 2] = clamp(Math.round(bCol), 0, 255);
      data[idx + 3] = 255;
    }
  }

  const tex = new T.DataTexture(data, size, size);
  tex.colorSpace = T.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createMaterials(sharedUniforms) {
  // 1. Satin filament ribbons (champagne-gold & pale platinum-silver silk)
  function makeSatinMaterial(key, colorHex, sheenHex, specTintVec3) {
    const mat = new T.MeshPhysicalMaterial({
      color: colorHex,
      metalness: 0.46,
      roughness: 0.22,
      clearcoat: 0.48,
      clearcoatRoughness: 0.18,
      sheen: 0.65,
      sheenColor: new T.Color(sheenHex),
      sheenRoughness: 0.30,
    });
    mat.customProgramCacheKey = () => key;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = sharedUniforms.uTime;
      shader.uniforms.uProgress = sharedUniforms.uProgress;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vHelixUv;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvHelixUv = uv;');
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform float uTime;\nuniform float uProgress;\nvarying vec2 vHelixUv;',
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          {
            vec3 hV = normalize(vViewPosition);
            vec3 hN = normalize(normal);
            float hNdotV = saturate(dot(hN, hV));
            float hFres = pow(1.0 - hNdotV, 2.7);
            vec3 hR = reflect(-hV, hN);
            // Silky longitudinal satin weave sheen.
            float brush = 0.90 + 0.10 * sin(vHelixUv.y * 125.6637 + sin(vHelixUv.x * 20.0) * 1.2);
            float sweep = 0.5 + 0.5 * sin(vHelixUv.x * 11.0 - uTime * 0.9 - uProgress * 6.283);
            float keyBand = pow(saturate(dot(hR, normalize(vec3(-0.42, 0.58, 0.69)))), 22.0);
            float pinBand = pow(saturate(dot(hR, normalize(vec3(-0.44, 0.62, 0.65)))), 110.0);
            float rimBand = pow(saturate(dot(hR, normalize(vec3(0.68, 0.25, 0.60)))), 52.0);
            float softBounce = pow(saturate(dot(hR, normalize(vec3(-0.62, -0.32, 0.68)))), 10.0);
            vec3 baseTone = diffuseColor.rgb * (0.55 + 0.45 * brush);
            totalEmissiveRadiance += baseTone * (0.10 + keyBand * 0.55 + softBounce * 0.20 + hFres * 0.34 * (0.78 + 0.22 * sweep))
              + ${specTintVec3} * ((pinBand * 0.95 + rimBand * 0.52) * brush);
          }`,
        );
    };
    return mat;
  }

  const ribbonGoldMat = makeSatinMaterial('helix-satin-gold-v3', 0xe5c88e, 0xfff3d4, 'vec3(1.0, 0.94, 0.78)');
  const ribbonSilverMat = makeSatinMaterial('helix-satin-silver-v3', 0xcfd6e2, 0xf8fbff, 'vec3(1.0, 0.99, 0.96)');
  ribbonSilverMat.metalness = 0.56;
  ribbonSilverMat.roughness = 0.20;

  // 2. Brushed champagne-gold filigree, split bridge wires, and micro-bead clasps
  const filigreeMat = new T.MeshPhysicalMaterial({
    color: 0xe6cb94,
    metalness: 0.52,
    roughness: 0.24,
    clearcoat: 0.45,
    clearcoatRoughness: 0.16,
  });
  filigreeMat.customProgramCacheKey = () => 'helix-filigree-v2';
  filigreeMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      {
        vec3 hV = normalize(vViewPosition);
        vec3 hN = normalize(normal);
        vec3 hR = reflect(-hV, hN);
        float hFres = pow(1.0 - saturate(dot(hN, hV)), 2.8);
        float keyS = pow(saturate(dot(hR, normalize(vec3(-0.42, 0.62, 0.66)))), 72.0);
        float rimS = pow(saturate(dot(hR, normalize(vec3(0.68, 0.26, 0.56)))), 46.0);
        totalEmissiveRadiance += diffuseColor.rgb * (0.16 + hFres * 0.34)
          + vec3(1.0, 0.95, 0.82) * (keyS * 0.82 + rimS * 0.44);
      }`,
    );
  };

  // 3. Unified Translucent Ruby Blown-Glass Beads (single optical solid sphere:
  // deep garnet TIR ring + backlit pomegranate caustic crescent + crisp macro pinpoints).
  const rubyGlassMat = new T.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.06,
    metalness: 0.0,
    ior: 1.77,
    specularIntensity: 1.0,
    specularColor: new T.Color(0xffe8ea),
    clearcoat: 1.0,
    clearcoatRoughness: 0.025,
    transparent: true,
    opacity: 1.0,
    depthWrite: true,
  });
  rubyGlassMat.customProgramCacheKey = () => 'helix-ruby-glass-v3';
  rubyGlassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = sharedUniforms.uTime;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        {
          vec3 hV = normalize(vViewPosition);
          vec3 hN = normalize(normal);
          float hNdotV = saturate(dot(hN, hV));
          vec3 hR = reflect(-hV, hN);

          // Pigeon-blood ruby optical depth: dark velvet TIR rim band + razor glass edge.
          float tirBand = smoothstep(0.06, 0.30, hNdotV) * (1.0 - smoothstep(0.34, 0.72, hNdotV));
          float fresEdge = pow(1.0 - hNdotV, 5.2);

          // Deep jewel garnet absorption prevents directional key light from washing ruby into pink.
          diffuseColor.rgb *= mix(0.84, 0.30, tirBand * 0.90);

          // Saturated internal backlit ruby caustic glowing cleanly out the anti-key crescent.
          float causticDir = saturate(dot(hN, normalize(vec3(0.44, -0.58, 0.60))));
          float caustic = pow(causticDir, 2.4) * smoothstep(0.08, 0.56, hNdotV);
          float heart = pow(hNdotV, 1.75) * (0.94 + 0.06 * sin(uTime * 1.1));

          // Razor-small jeweler's macro pinpoint catchlights.
          float pinKey = pow(saturate(dot(hR, normalize(vec3(-0.45, 0.62, 0.64)))), 420.0);
          float softWindow = pow(saturate(dot(hR, normalize(vec3(-0.43, 0.60, 0.67)))), 42.0);
          float pinRim = pow(saturate(dot(hR, normalize(vec3(0.70, 0.28, 0.54)))), 220.0);
          float microDot = pow(saturate(dot(hR, normalize(vec3(0.28, -0.62, 0.72)))), 280.0);

          vec3 rubyCore = diffuseColor.rgb * (0.14 + 0.32 * heart);
          vec3 rubyCaustic = vec3(1.38, 0.045, 0.10) * (caustic * 1.18) + vec3(1.18, 0.18, 0.07) * pow(causticDir, 6.0) * 0.62;
          vec3 rimLight = vec3(1.10, 0.20, 0.26) * fresEdge * 1.05;
          vec3 specLights = vec3(1.0, 0.96, 0.95) * (pinKey * 3.6 + softWindow * 0.22)
            + vec3(1.0, 0.89, 0.76) * (pinRim * 1.85 + microDot * 0.72);

          totalEmissiveRadiance += rubyCore + rubyCaustic + rimLight + specLights;
          diffuseColor.a = clamp(0.84 + tirBand * 0.11 + fresEdge * 0.16 + clamp(pinKey + pinRim, 0.0, 1.0) * 0.16, 0.82, 1.0);
        }`,
      );
  };

  // 4. Unified Translucent Pale Gold & Silver Glass Beads (Murano champagne & moonlit
  // silver crystal: subtle dark refractive TIR depth + luminous honey/silver caustic +
  // crisp tiny diamond catchlights).
  const paleGlassMat = new T.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.05,
    metalness: 0.06,
    ior: 1.56,
    specularIntensity: 1.0,
    specularColor: new T.Color(0xfffcf5),
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: 1.0,
    depthWrite: true,
  });
  paleGlassMat.customProgramCacheKey = () => 'helix-pale-glass-v2';
  paleGlassMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      {
        vec3 hV = normalize(vViewPosition);
        vec3 hN = normalize(normal);
        float hNdotV = saturate(dot(hN, hV));
        vec3 hR = reflect(-hV, hN);

        // Optical glass TIR depth ring so pale glass beads have crystalline weight
        // on both dark Dusk/Midnight and bright Daylight backgrounds.
        float tirBand = smoothstep(0.08, 0.28, hNdotV) * (1.0 - smoothstep(0.30, 0.64, hNdotV));
        float fresEdge = pow(1.0 - hNdotV, 4.4);
        diffuseColor.rgb *= mix(1.0, 0.64, tirBand * 0.82);

        float causticDir = saturate(dot(hN, normalize(vec3(0.40, -0.58, 0.64))));
        float caustic = pow(causticDir, 2.4) * smoothstep(0.10, 0.56, hNdotV);
        float heart = pow(hNdotV, 1.6);

        float pinKey = pow(saturate(dot(hR, normalize(vec3(-0.45, 0.62, 0.64)))), 360.0);
        float softWindow = pow(saturate(dot(hR, normalize(vec3(-0.43, 0.59, 0.68)))), 32.0);
        float pinRim = pow(saturate(dot(hR, normalize(vec3(0.70, 0.27, 0.55)))), 180.0);
        float microDot = pow(saturate(dot(hR, normalize(vec3(0.26, -0.60, 0.74)))), 220.0);

        vec3 crystalGlow = diffuseColor.rgb * (0.14 + 0.22 * heart + caustic * 0.68);
        vec3 rimGlow = mix(diffuseColor.rgb, vec3(1.0, 0.98, 0.92), 0.55) * fresEdge * 0.85;
        vec3 specLights = vec3(1.0, 0.99, 0.96) * (pinKey * 3.3 + softWindow * 0.28)
          + vec3(1.0, 0.93, 0.80) * (pinRim * 1.6 + microDot * 0.58);

        totalEmissiveRadiance += crystalGlow + rimGlow + specLights;
        diffuseColor.a = clamp(0.76 + tirBand * 0.14 + fresEdge * 0.22 + clamp(pinKey + pinRim, 0.0, 1.0) * 0.22, 0.74, 1.0);
      }`,
    );
  };

  // 5. Tiny pinpoint specular seed droplets along the ribbons
  const sparkMat = new T.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.06,
    metalness: 0.42,
    clearcoat: 1.0,
    clearcoatRoughness: 0.025,
  });
  sparkMat.customProgramCacheKey = () => 'helix-spark-v2';
  sparkMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      {
        vec3 hV = normalize(vViewPosition);
        vec3 hN = normalize(normal);
        vec3 hR = reflect(-hV, hN);
        float hFres = pow(1.0 - saturate(dot(hN, hV)), 2.5);
        float pin = pow(saturate(dot(hR, normalize(vec3(-0.44, 0.62, 0.65)))), 160.0);
        float rimP = pow(saturate(dot(hR, normalize(vec3(0.68, 0.26, 0.56)))), 100.0);
        totalEmissiveRadiance += diffuseColor.rgb * (0.20 + hFres * 0.36)
          + vec3(1.0, 0.97, 0.90) * (pin * 2.4 + rimP * 1.25);
      }`,
    );
  };

  // 6. Luminous Aged Golden Sovereign Coins (burnished 22k gold + dark bronze crevice patina)
  const coinMap = buildAgedCoinTexture();
  const coinMat = new T.MeshPhysicalMaterial({
    color: 0xffebb8,
    map: coinMap,
    metalness: 0.48,
    roughness: 0.27,
    clearcoat: 0.34,
    clearcoatRoughness: 0.18,
  });
  coinMat.customProgramCacheKey = () => 'helix-aged-coin-v2';
  coinMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = sharedUniforms.uTime;
    shader.uniforms.uProgress = sharedUniforms.uProgress;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uProgress;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        {
          vec3 hV = normalize(vViewPosition);
          vec3 hN = normalize(normal);
          vec3 hR = reflect(-hV, hN);
          float hNdotV = saturate(dot(hN, hV));
          float hFres = pow(1.0 - hNdotV, 2.8);
          // Broad warm gold studio reflector + razor rim & embossed crest highlights.
          float broadGold = pow(saturate(dot(hR, normalize(vec3(-0.28, 0.48, 0.83)))), 7.5);
          float keySheen = pow(saturate(dot(hR, normalize(vec3(-0.44, 0.62, 0.65)))), 42.0);
          float pinGlint = pow(saturate(dot(hR, normalize(vec3(-0.46, 0.64, 0.61)))), 170.0);
          float rimGlint = pow(saturate(dot(hR, normalize(vec3(0.70, 0.24, 0.58)))), 60.0);
          float luma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
          // Dark bronze crevices stay deep & antique while raised gold relief shines.
          float burnish = smoothstep(0.18, 0.68, luma);
          totalEmissiveRadiance += diffuseColor.rgb * (0.16 + broadGold * 0.48 * burnish + hFres * 0.34 * burnish)
            + vec3(1.0, 0.90, 0.62) * ((keySheen * 0.46 + pinGlint * 1.65 + rimGlint * 1.05) * burnish);
        }`,
      );
  };

  return {
    ribbonGoldMat,
    ribbonSilverMat,
    filigreeMat,
    rubyGlassMat,
    paleGlassMat,
    sparkMat,
    coinMat,
  };
}

export function helix(lite = false) {
  const group = new T.Group();
  group.name = 'Gilded Helix';

  const rig = new T.Group();
  rig.name = 'Helix Rig';
  group.add(rig);

  const sharedUniforms = {
    uTime: { value: 0 },
    uProgress: { value: 0 },
  };
  const mats = createMaterials(sharedUniforms);
  const rand = makeRng(20261225);

  // -------------------------------------------------------------------------
  // 1. Primary Satin Filament Ribbons & Companion Filigree Wires
  // -------------------------------------------------------------------------
  const ribbonA = new T.Mesh(buildRibbonGeometry(0, 0.114, 0.052, 0.44), mats.ribbonGoldMat);
  ribbonA.name = 'Champagne Satin Ribbon';
  ribbonA.castShadow = ribbonA.receiveShadow = true;
  rig.add(ribbonA);

  const ribbonB = new T.Mesh(buildRibbonGeometry(1, 0.112, 0.05, 0.44), mats.ribbonSilverMat);
  ribbonB.name = 'Silver Satin Ribbon';
  ribbonB.castShadow = ribbonB.receiveShadow = true;
  rig.add(ribbonB);

  const filigree = new T.Mesh(buildFiligreeGeometry(), mats.filigreeMat);
  filigree.name = 'Filigree Framing Wires';
  filigree.castShadow = filigree.receiveShadow = true;
  rig.add(filigree);

  // -------------------------------------------------------------------------
  // 2. Collect Procedural Glass Bead, Split-Rung, Clasp, Spark & Coin Placements
  // -------------------------------------------------------------------------
  const rubySpecs = []; // { pos: Vector3, r: number, hex: number }
  const paleSpecs = []; // { pos: Vector3, r: number, hex: number }
  const sparkSpecs = []; // { pos: Vector3, r: number, hex: number, phase: number }
  const bridgeSpecs = []; // { mid: Vector3, dir: Vector3, len: number, rad: number }
  const claspSpecs = []; // { pos: Vector3, dir: Vector3, rx: number, ry: number }
  const coinSpecs = []; // { pos: Vector3, baseQuat: Quaternion, scale: number, phase: number }

  // Hand-blown deep pigeon-blood Venetian ruby tints (rich jewel crimson, never pastel)
  const rubyPalette = [0x7c0615, 0x94091b, 0x690411, 0xa40c20];
  // Pale champagne gold & moonlit silver crystal tints
  const palePalette = [0xf2deb2, 0xe8eff8, 0xe8ce94, 0xdce4ef, 0xf6e6c4];

  const pA = new T.Vector3();
  const pB = new T.Vector3();
  const tVec = new T.Vector3();
  const nVec = new T.Vector3();
  const bVec = new T.Vector3();
  const upY = new T.Vector3(0, 1, 0);

  // A. Sculptural finial pearls right at y = +-2.92 with r = 0.08 -> exact height 6.00.
  for (const sEnd of [0, 1]) {
    for (let strand = 0; strand < 2; strand++) {
      const pEnd = strandPoint(sEnd, strand, new T.Vector3());
      const isRuby = (strand === 0) !== (sEnd === 1);
      if (isRuby) {
        rubySpecs.push({ pos: pEnd, r: 0.078, hex: 0x94091b });
      } else {
        paleSpecs.push({ pos: pEnd, r: 0.078, hex: 0xf2deb2 });
      }
    }
  }

  // B. Backbone Pave Glass Beads nestled intimately along both ribbons (42 per strand = 84)
  const backboneCount = 42;
  for (let strand = 0; strand < 2; strand++) {
    for (let i = 0; i < backboneCount; i++) {
      const s = 0.036 + (i / (backboneCount - 1)) * 0.928;
      strandFrame(s, strand, pA, tVec, nVec, bVec);

      const endTaper = 0.60 + 0.40 * smoothstep(0, 0.14, s) * smoothstep(0, 0.14, 1 - s);
      // Organic jeweler's cadence: bold cabochon hero beads framed by dainty companion pearls.
      const cadence = i % 3 === 0 ? 1.0 : i % 3 === 1 ? 0.72 : 0.56;
      const beadR = (0.126 * cadence + (rand() - 0.5) * 0.01) * endTaper;
      // Snug along outer curve; max outer radius stays ~1.275 (diameter ~2.55).
      const outShift = 0.044 + beadR * 0.24;
      const latShift = (strand === 0 ? -1 : 1) * 0.018 * sin(i * 1.45);
      const pos = new T.Vector3(
        pA.x + nVec.x * outShift + bVec.x * latShift,
        pA.y + nVec.y * outShift + bVec.y * latShift,
        pA.z + nVec.z * outShift + bVec.z * latShift,
      );

      const isRuby = strand === 0 ? i % 4 !== 2 : i % 5 === 2;
      if (isRuby) {
        rubySpecs.push({
          pos,
          r: beadR,
          hex: rubyPalette[Math.floor(rand() * rubyPalette.length)],
        });
      } else {
        paleSpecs.push({
          pos,
          r: beadR,
          hex: palePalette[Math.floor(rand() * palePalette.length)],
        });
      }

      // Delicate rounded gold seating bead tucked under every hero cabochon
      if (i % 3 === 0) {
        claspSpecs.push({
          pos: new T.Vector3(
            pA.x + nVec.x * (outShift - beadR * 0.72),
            pA.y + nVec.y * (outShift - beadR * 0.72),
            pA.z + nVec.z * (outShift - beadR * 0.72),
          ),
          dir: nVec.clone(),
          rx: beadR * 0.42,
          ry: beadR * 0.22,
        });
      }
    }
  }

  // C. Micro-Specular Dew/Sparkle Seed Beads hugging the ribbon valleys (88 accents)
  const sparkCount = 44;
  for (let strand = 0; strand < 2; strand++) {
    for (let i = 0; i < sparkCount; i++) {
      const s = 0.045 + (i / (sparkCount - 1)) * 0.91;
      strandFrame(s, strand, pA, tVec, nVec, bVec);
      const side = i % 2 === 0 ? 1 : -1;
      const pos = new T.Vector3(
        pA.x + nVec.x * (0.04 + rand() * 0.028) + bVec.x * (side * (0.068 + rand() * 0.018)),
        pA.y + nVec.y * (0.04 + rand() * 0.028) + bVec.y * (side * (0.068 + rand() * 0.018)),
        pA.z + nVec.z * (0.04 + rand() * 0.028) + bVec.z * (side * (0.068 + rand() * 0.018)),
      );
      const hex = i % 5 === 0 ? 0xe42e44 : i % 2 === 0 ? 0xf8e7be : 0xf0f5fc;
      sparkSpecs.push({
        pos,
        r: 0.017 + rand() * 0.012,
        hex,
        phase: rand() * TAU + s * 6,
      });
    }
  }

  // D. 21 Spacious Sculptural Cross-Rungs & 5 Balanced Occasional Aged Golden Coins
  // Vertical spacing ~0.255 gives clean luxury breathing room so every coin sits
  // inside split bridge wires with zero piercing and zero overlap with adjacent rungs.
  const rungCount = 21;
  const coinRungIndices = new Set([2, 6, 10, 14, 18]);

  for (let i = 0; i < rungCount; i++) {
    const s = 0.06 + (i / (rungCount - 1)) * 0.88;
    strandPoint(s, 0, pA);
    strandPoint(s, 1, pB);

    const spanVec = new T.Vector3().subVectors(pB, pA);
    const fullLen = spanVec.length();
    const dir = spanVec.clone().normalize();
    const mid = new T.Vector3().addVectors(pA, pB).multiplyScalar(0.5);

    // Rounded gold bezel collars anchoring each bridge end cleanly into the ribbons
    for (const endSign of [-1, 1]) {
      claspSpecs.push({
        pos: mid.clone().addScaledVector(dir, endSign * (fullLen * 0.5 - 0.095)),
        dir,
        rx: 0.034,
        ry: 0.022,
      });
    }

    if (coinRungIndices.has(i)) {
      const isHero = i === 10;
      const coinScale = isHero ? 1.06 : 0.90 + (i % 3) * 0.045;
      const coinRad = 0.205 * coinScale;

      // Split bridge filament: stops cleanly at the left & right bezel sockets of the coin!
      const halfSpan = fullLen * 0.5 - 0.08;
      const segLen = max(0.05, halfSpan - coinRad);
      const segCenter = coinRad + segLen * 0.5;
      for (const side of [-1, 1]) {
        bridgeSpecs.push({
          mid: mid.clone().addScaledVector(dir, side * segCenter),
          dir,
          len: segLen,
          rad: 0.046,
        });
        // Twin turned-gold socket clasps gripping the coin's outer milled rim
        claspSpecs.push({
          pos: mid.clone().addScaledVector(dir, side * (coinRad + 0.012)),
          dir,
          rx: 0.036,
          ry: 0.024,
        });
      }

      // Orient coin cleanly into the open helical groove (hero at y=0 faces +Z).
      const faceNormal = new T.Vector3().crossVectors(upY, dir).normalize();
      if (faceNormal.z < 0 && (isHero || i === 2 || i === 18)) faceNormal.negate();
      const coinX = dir.clone();
      const coinY = new T.Vector3().crossVectors(faceNormal, coinX).normalize();
      const basis = new T.Matrix4().makeBasis(coinX, coinY, faceNormal);
      const baseQuat = new T.Quaternion().setFromRotationMatrix(basis);

      // Gentle curated angle offset so each coin catches rich directional & rim gold glints.
      const tiltQ = new T.Quaternion().setFromEuler(
        new T.Euler(isHero ? -0.10 : i % 2 === 0 ? 0.16 : -0.15, isHero ? 0.14 : ((i * 0.29) % 0.36) - 0.18, 0.12 * sin(i)),
      );
      baseQuat.multiply(tiltQ);

      coinSpecs.push({
        pos: mid.clone(),
        baseQuat,
        scale: coinScale,
        phase: i * 0.95,
      });

      // Flanking translucent ruby & pale-gold cabochons seated along the split arms
      const flankDist = coinRad + 0.145;
      if (flankDist < halfSpan - 0.09) {
        rubySpecs.push({
          pos: mid.clone().addScaledVector(dir, -flankDist),
          r: 0.088,
          hex: rubyPalette[i % rubyPalette.length],
        });
        paleSpecs.push({
          pos: mid.clone().addScaledVector(dir, flankDist),
          r: 0.086,
          hex: palePalette[i % palePalette.length],
        });
      }
      const outerDist = halfSpan - 0.17;
      if (outerDist > flankDist + 0.165) {
        paleSpecs.push({
          pos: mid.clone().addScaledVector(dir, -outerDist),
          r: 0.066,
          hex: 0xe8eff8,
        });
        rubySpecs.push({
          pos: mid.clone().addScaledVector(dir, outerDist),
          r: 0.068,
          hex: 0x7c0615,
        });
      }
    } else {
      // Continuous slender gold bridge filament for luminous jewel rungs
      bridgeSpecs.push({
        mid,
        dir,
        len: fullLen - 0.16,
        rad: 0.048,
      });

      // 4 graduated translucent glass beads + sleek turned-gold center seed spacer
      const offsets = [-0.335, -0.115, 0.115, 0.335];
      const radii = [0.078, 0.104, 0.100, 0.076];
      const flip = i % 2 === 0;
      for (let k = 0; k < 4; k++) {
        const pos = mid.clone().addScaledVector(dir, offsets[k] * fullLen);
        const beadR = radii[k] * (0.94 + 0.11 * rand());
        const isRuby = flip ? k === 0 || k === 2 : k === 1 || k === 3;
        if (isRuby) {
          rubySpecs.push({ pos, r: beadR, hex: rubyPalette[(i + k) % rubyPalette.length] });
        } else {
          paleSpecs.push({ pos, r: beadR, hex: palePalette[(i + k) % palePalette.length] });
        }
      }
      claspSpecs.push({
        pos: mid.clone(),
        dir,
        rx: 0.038,
        ry: 0.026,
      });
    }
  }

  // -------------------------------------------------------------------------
  // 3. Build InstancedMeshes (9 Total Draw Calls, Lean Triangles, Clean Disposal)
  // -------------------------------------------------------------------------
  const dummyMat = new T.Matrix4();
  const dummyPos = new T.Vector3();
  const dummyQuat = new T.Quaternion();
  const dummyScale = new T.Vector3();
  const dummyColor = new T.Color();
  const cullSphere = new T.Sphere(new T.Vector3(0, 0, 0), 3.6);

  function addInstanced(name, geo, mat, count, castShadow, renderOrder = 0) {
    const inst = new T.InstancedMesh(geo, mat, count);
    inst.name = name;
    inst.castShadow = castShadow;
    inst.receiveShadow = castShadow;
    inst.renderOrder = renderOrder;
    inst.boundingSphere = cullSphere;
    rig.add(inst);
    return inst;
  }

  const glassSphereGeo = new T.SphereGeometry(1, lite ? 12 : 20, lite ? 8 : 14);
  const sparkSphereGeo = new T.SphereGeometry(1, 10, 8);
  const claspSphereGeo = new T.SphereGeometry(1, 12, 8);
  const cylinderGeo = new T.CylinderGeometry(1, 1, 1, 10, 1);
  const coinGeo = buildCoinGeometry();

  // Split & continuous rung bridge wires (opaque, renderOrder 0)
  const bridgeInst = addInstanced('Rung Filaments', cylinderGeo, mats.filigreeMat, bridgeSpecs.length, true, 0);
  for (let i = 0; i < bridgeSpecs.length; i++) {
    const b = bridgeSpecs[i];
    dummyQuat.setFromUnitVectors(upY, b.dir);
    dummyScale.set(b.rad, b.len, b.rad);
    dummyMat.compose(b.mid, dummyQuat, dummyScale);
    bridgeInst.setMatrixAt(i, dummyMat);
  }
  bridgeInst.instanceMatrix.needsUpdate = true;

  // Sleek rounded gold jewel clasps & spacers (opaque, renderOrder 0)
  const claspInst = addInstanced('Jewel Clasps', claspSphereGeo, mats.filigreeMat, claspSpecs.length, true, 0);
  for (let i = 0; i < claspSpecs.length; i++) {
    const f = claspSpecs[i];
    dummyQuat.setFromUnitVectors(upY, f.dir);
    dummyScale.set(f.rx, f.ry, f.rx);
    dummyMat.compose(f.pos, dummyQuat, dummyScale);
    claspInst.setMatrixAt(i, dummyMat);
  }
  claspInst.instanceMatrix.needsUpdate = true;

  // Aged golden sovereign coins (opaque, renderOrder 0)
  const coinInst = addInstanced('Aged Golden Coins', coinGeo, mats.coinMat, coinSpecs.length, true, 0);
  const coinTints = [0xffe7aa, 0xf7db96, 0xfae09e, 0xf2d288];
  for (let i = 0; i < coinSpecs.length; i++) {
    coinInst.setColorAt(i, dummyColor.setHex(coinTints[i % coinTints.length]));
  }
  coinInst.instanceColor.needsUpdate = true;

  // Micro-specular seed droplets along the ribbon edges (opaque, renderOrder 0)
  const sparkInst = addInstanced('Specular Micro Beads', sparkSphereGeo, mats.sparkMat, sparkSpecs.length, false, 0);
  for (let i = 0; i < sparkSpecs.length; i++) {
    const sp = sparkSpecs[i];
    dummyQuat.identity();
    dummyScale.setScalar(sp.r);
    dummyMat.compose(sp.pos, dummyQuat, dummyScale);
    sparkInst.setMatrixAt(i, dummyMat);
    sparkInst.setColorAt(i, dummyColor.setHex(sp.hex));
  }
  sparkInst.instanceMatrix.needsUpdate = true;
  sparkInst.instanceColor.needsUpdate = true;

  // Unified Translucent Ruby Glass Beads (renderOrder 1 over opaque ribbons/wires)
  const rubyGlassInst = addInstanced('Ruby Glass Beads', glassSphereGeo, mats.rubyGlassMat, rubySpecs.length, true, 1);
  for (let i = 0; i < rubySpecs.length; i++) {
    const b = rubySpecs[i];
    dummyQuat.identity();
    dummyScale.setScalar(b.r);
    dummyMat.compose(b.pos, dummyQuat, dummyScale);
    rubyGlassInst.setMatrixAt(i, dummyMat);
    rubyGlassInst.setColorAt(i, dummyColor.setHex(b.hex));
  }
  rubyGlassInst.instanceMatrix.needsUpdate = true;
  rubyGlassInst.instanceColor.needsUpdate = true;

  // Unified Translucent Pale Gold & Silver Glass Beads (renderOrder 1)
  const paleGlassInst = addInstanced('Pale Gold & Silver Glass Beads', glassSphereGeo, mats.paleGlassMat, paleSpecs.length, true, 1);
  for (let i = 0; i < paleSpecs.length; i++) {
    const b = paleSpecs[i];
    dummyQuat.identity();
    dummyScale.setScalar(b.r);
    dummyMat.compose(b.pos, dummyQuat, dummyScale);
    paleGlassInst.setMatrixAt(i, dummyMat);
    paleGlassInst.setColorAt(i, dummyColor.setHex(b.hex));
  }
  paleGlassInst.instanceMatrix.needsUpdate = true;
  paleGlassInst.instanceColor.needsUpdate = true;

  // Pre-allocated animation temporaries (zero heap allocations per frame)
  const animEuler = new T.Euler();
  const animQuat = new T.Quaternion();
  const finalQuat = new T.Quaternion();

  // -------------------------------------------------------------------------
  // 4. Stateless Efficient Animation: update(timeInSeconds, progress0to1)
  // -------------------------------------------------------------------------
  function update(timeInSeconds = 0, progress0to1 = 0) {
    const t = Number.isFinite(timeInSeconds) ? timeInSeconds : 0;
    const p = clamp(Number.isFinite(progress0to1) ? progress0to1 : 0, 0, 1);

    sharedUniforms.uTime.value = t;
    sharedUniforms.uProgress.value = p;

    // Exact +Z hero framing at (0, 0), majestic continuous showcase twist, and
    // ~245 deg smooth turn across scroll progress 0..1.
    rig.rotation.y = t * 0.24 + p * PI * 1.36;
    rig.rotation.z = sin(t * 0.44 + p * PI) * 0.02;
    rig.rotation.x = cos(t * 0.36) * 0.015;
    rig.position.y = sin(t * 0.56) * 0.024;

    // Gentle gimbal shimmer & sequential progress-driven golden glints per coin
    for (let i = 0; i < coinSpecs.length; i++) {
      const c = coinSpecs[i];
      const cascade = sin(p * TAU + c.phase * 0.65);
      const shimmerY = sin(t * 0.76 + c.phase) * 0.13 + cascade * 0.20;
      const shimmerX = cos(t * 0.60 + c.phase * 1.25) * 0.08;
      // Keep the minted sovereign emblem upright with only a gentle ceremonial sway.
      const spinZ = sin(t * 0.42 + c.phase) * 0.075 + p * 0.32;
      animEuler.set(shimmerX, shimmerY, spinZ);
      animQuat.setFromEuler(animEuler);
      finalQuat.copy(c.baseQuat).multiply(animQuat);

      dummyPos.copy(c.pos);
      dummyPos.y += sin(t * 0.92 + c.phase) * 0.006;
      dummyScale.setScalar(c.scale);
      dummyMat.compose(dummyPos, finalQuat, dummyScale);
      coinInst.setMatrixAt(i, dummyMat);
    }
    coinInst.instanceMatrix.needsUpdate = true;

    // Subtle specular shimmer pulse on the micro-seed droplets
    for (let i = 0; i < sparkSpecs.length; i++) {
      const sp = sparkSpecs[i];
      const pulse = 0.85 + 0.28 * (0.5 + 0.5 * sin(t * 1.85 + sp.phase - p * 4.5));
      dummyQuat.identity();
      dummyScale.setScalar(sp.r * pulse);
      dummyMat.compose(sp.pos, dummyQuat, dummyScale);
      sparkInst.setMatrixAt(i, dummyMat);
    }
    sparkInst.instanceMatrix.needsUpdate = true;
  }

  update(0, 0);

  return { group, rig, update };
}
