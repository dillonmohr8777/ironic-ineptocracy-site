// The Bleeding Standard. UVs, hanging pigment and the selvedge all follow the
// same moving mesh. Source artwork is computed here, including in a worker.
import * as THREE from 'three';

const { sin, cos, sqrt, exp, abs, PI, min, max, floor, ceil } = Math;
const TAU = 2 * PI;

// Curated crimson streams along the lower hem:
// [u, pendantLength, hemRadius, runHeight (fraction up from hem), shedsDroplet]
const dye = [
  [0.052, 0.14, 0.011, 0.14, false],
  [0.104, 0.31, 0.018, 0.33, false],
  [0.142, 0.62, 0.029, 0.48, true],
  [0.172, 0.18, 0.013, 0.21, false],
  [0.228, 0.12, 0.009, 0.14, false],
  [0.264, 0.86, 0.036, 0.56, true],
  [0.289, 0.36, 0.019, 0.31, true],
  [0.338, 0.15, 0.011, 0.17, false],
  [0.386, 0.23, 0.015, 0.26, false],
  [0.448, 0.56, 0.028, 0.44, true],
  [0.478, 0.22, 0.014, 0.22, false],
  [0.532, 0.14, 0.010, 0.16, false],
  [0.564, 0.94, 0.039, 0.62, true],
  [0.592, 0.45, 0.022, 0.39, true],
  [0.624, 0.19, 0.013, 0.20, false],
  [0.674, 0.29, 0.017, 0.29, false],
  [0.722, 0.13, 0.010, 0.15, false],
  [0.762, 0.72, 0.032, 0.52, true],
  [0.791, 0.25, 0.015, 0.27, false],
  [0.848, 0.16, 0.011, 0.18, false],
  [0.892, 0.46, 0.024, 0.41, true],
  [0.928, 0.20, 0.013, 0.23, false],
];

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smoothstep = (e0, e1, x) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

function threadRandom(seed = 1709) {
  let state = seed >>> 0;
  return () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
}

// C2-continuous quintic noise grid (zero derivative/curvature seams in normal maps).
function makeQuinticNoise(cols, rows, rand) {
  const stride = cols + 1;
  const g = new Float32Array(stride * (rows + 1));
  for (let i = 0; i < g.length; i++) g[i] = rand();
  return (u, v) => {
    const x = u * cols,
      y = v * rows;
    const x0 = floor(x),
      y0 = floor(y);
    const fx = x - x0,
      fy = y - y0;
    const sx = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
    const sy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const r0 = y0 * stride + x0,
      r1 = r0 + stride;
    const a = g[r0] + (g[r0 + 1] - g[r0]) * sx;
    const b = g[r1] + (g[r1 + 1] - g[r1]) * sx;
    return a + (b - a) * sy;
  };
}

// High-resolution procedural linen textile (2048x1088, 100% worker-safe):
// - map (sRGB): authentic 13 stripes, 50 satin-stitch embroidered stars, heavy
//   woven heritage linen slubs, sewn seams, organic wet crimson pigment runs
// - normalMap (linear): true 4px over-under plain weave, raised embroidered
//   stars, stitched seam grooves, raised glossy wet meniscus along crimson runs
// - surfaceMap (linear RGBA): R=clearcoat/wetFilm, G=roughness, B=micro-AO, A=sheenRoughness
function buildTextileMaps(lite) {
  const width = lite ? 1024 : 2048,
    height = lite ? 544 : 1088;
  const hoist = 46;
  const fieldW = width - hoist;
  const canton = hoist + Math.round(fieldW * 0.4); // 847: exact 0.40 of active field width
  const band = height / 13;
  const cantonH = 7 * band;
  const pixels = width * height;

  const albedo = new Uint8Array(pixels * 4);
  const surfaceData = new Uint8Array(pixels * 4);
  const heightField = new Float32Array(pixels);

  const rand = threadRandom(1709);
  const noiseCoarse = makeQuinticNoise(20, 11, rand);
  const noiseMid = makeQuinticNoise(56, 30, rand);

  // True 4-pixel yarn profile (512 warp yarns x 272 weft yarns): crisp rounded
  // yarn crowns with recessed valleys between threads, zero regular grid artifacts.
  const yarnArch = [0.22, 0.92, 0.96, 0.34];
  const warpTone = new Float32Array(width);
  const warpThick = new Float32Array(width);
  const warpWick = new Float32Array(width);
  for (let t = 0; t < width; t += 4) {
    const r1 = rand(),
      r2 = rand();
    const slub = r1 > 0.89 ? 0.46 + r2 * 0.54 : (r1 - 0.5) * 0.28;
    const baseTone = (rand() - 0.5) * 14 + slub * 10;
    const baseThick = 0.92 + slub * 0.38;
    const baseWick = 0.45 + rand() * 0.95 + (r1 > 0.82 ? 0.55 : 0);
    for (let k = 0; k < 4 && t + k < width; k++) {
      warpTone[t + k] = baseTone + (rand() - 0.5) * 3.5;
      warpThick[t + k] = baseThick;
      warpWick[t + k] = baseWick;
    }
  }

  const weftTone = new Float32Array(height);
  const weftThick = new Float32Array(height);
  for (let t = 0; t < height; t += 4) {
    const r1 = rand(),
      r2 = rand();
    const slub = r1 > 0.89 ? 0.48 + r2 * 0.52 : (r1 - 0.5) * 0.26;
    const baseTone = (rand() - 0.5) * 13 + slub * 9;
    const baseThick = 0.92 + slub * 0.38;
    for (let k = 0; k < 4 && t + k < height; k++) {
      weftTone[t + k] = baseTone + (rand() - 0.5) * 3.2;
      weftThick[t + k] = baseThick;
    }
  }

  // Organic meandering wet crimson rivulets aligned directly with the hanging dye streams.
  const colHemPool = new Float32Array(width);
  const rivulets = dye.map(([u, len, r, runH], idx) => {
    const seedR = threadRandom(5113 + idx * 149);
    const baseX = u * width;
    const halfSpan = ceil(min(r, 0.042) * width * 2.1 + 32);
    const sig = max(12, r * width * 0.88);
    const x0 = max(hoist, Math.round(baseX) - halfSpan);
    const x1 = min(width - 1, Math.round(baseX) + halfSpan);
    for (let x = x0; x <= x1; x++) {
      const dx = abs(x - baseX);
      const pool = (0.48 + 0.72 * len) * (0.68 * exp(-(dx * dx) / (2 * sig * sig)) + 0.32 * exp(-dx / (sig * 2.1)));
      if (pool > colHemPool[x]) colHemPool[x] = min(1, pool);
    }

    // Anchor EVERY rivulet start squarely inside a RED stripe (even stripe index),
    // never inside a white stripe or under the blue canton's white stripe 7!
    const minRedStripe = baseX < canton + 24 ? 8 : 6;
    const rawStartY = height * (1 - runH * 0.9 - 0.02 * seedR());
    const startStripe = max(minRedStripe, min(12, floor(rawStartY / band) & ~1));
    const startY = startStripe * band + band * (0.32 + 0.42 * seedR());
    const halfW = max(3.6, r * width * 0.44);
    const wobbleAmp = 3.2 + seedR() * 9.5;
    const wobbleFreq = 0.011 + seedR() * 0.014;
    const wobblePhase = seedR() * TAU;
    const hasBranch = len > 0.42;
    const branchSign = seedR() > 0.5 ? 1 : -1;
    const branchOff = branchSign * (11 + seedR() * 15);
    // Start branch inside a lower red stripe too (never floating in white)
    const rawBranchY = startY + (height - startY) * (0.28 + 0.25 * seedR());
    const branchStripe = max(startStripe, min(12, floor(rawBranchY / band) & ~1));
    const branchStartY = branchStripe * band + band * (0.35 + 0.35 * seedR());
    return {
      baseX,
      startY,
      halfW,
      wobbleAmp,
      wobbleFreq,
      wobblePhase,
      hasBranch,
      branchOff,
      branchStartY,
      intensity: clamp01(0.68 + len * 0.48),
    };
  });

  // Heritage woven flag palette (rich crimson, deep velvety indigo-navy, warm unbleached flax).
  const dryRed = [184, 19, 25];
  const deepRed = [148, 12, 18];
  const dryBlue = [16, 30, 56];
  const dryFlax = [242, 232, 208];
  const hoistCanvas = [235, 224, 198];
  // Vivid true arterial/liquid crimson (high R, near-zero G/B so wet trails never muddy brown).
  const wetCore = [122, 4, 10];
  const wetMid = [168, 9, 16];
  const wetHalo = [196, 22, 26];

  // Precompute coarse + mid noise rows efficiently & run main textile pass.
  const rowNoiseC = new Float32Array(width);
  const rowNoiseM = new Float32Array(width);

  // Reusable per-row rivulet cache
  const rCx = new Float32Array(rivulets.length);
  const rW = new Float32Array(rivulets.length);
  const rInt = new Float32Array(rivulets.length);
  const rProg = new Float32Array(rivulets.length);
  const rBrX = new Float32Array(rivulets.length);
  const rIdxList = new Int32Array(rivulets.length);

  for (let y = 0; y < height; y++) {
    const v = y / height;
    const stripe = min(12, floor(y / band));
    const yInStripe = y - stripe * band;
    const isRedStripe = (stripe & 1) === 0;
    const distTop = yInStripe;
    const distBot = band - yInStripe;
    const seamZone = distTop < 2.2 || distBot < 2.0;
    const stitchY = (y % 8) < 4;
    const fTone = weftTone[y];
    const fThk = weftThick[y];
    const fArch = yarnArch[y & 3];
    const rowIdx = y * width;
    const rowCell = y >> 2;

    // Sample smooth C2 noise along this row
    for (let x = 0; x < width; x++) {
      const u = x / width;
      rowNoiseC[x] = noiseCoarse(u, v);
      rowNoiseM[x] = noiseMid(u, v);
    }

    // Active crimson rivulets at row y
    let activeCount = 0;
    for (let k = 0; k < rivulets.length; k++) {
      const rv = rivulets[k];
      if (y >= rv.startY) {
        const prog = (y - rv.startY) / max(1, height - rv.startY);
        const swell = 0.86 + 0.24 * sin(y * 0.04 + rv.wobblePhase);
        const cx =
          rv.baseX +
          sin(y * rv.wobbleFreq + rv.wobblePhase) * rv.wobbleAmp * (1 - 0.65 * prog) +
          sin(y * 0.035 + k * 2.1) * 2.0 * (1 - prog * 0.5);
        rIdxList[activeCount] = k;
        rCx[activeCount] = cx;
        // Start broadly pooled inside the red stripe, smoothly tapering as gravity draws it down
        const startPool = 1.25 - 0.35 * smoothstep(0, 0.18, prog);
        rW[activeCount] = rv.halfW * startPool * (0.64 + 0.54 * sqrt(prog)) * swell;
        rInt[activeCount] = rv.intensity;
        rProg[activeCount] = prog;
        rBrX[activeCount] =
          rv.hasBranch && y >= rv.branchStartY
            ? rv.baseX + rv.branchOff * (1 - 0.68 * ((y - rv.branchStartY) / max(1, height - rv.branchStartY)))
            : -999;
        activeCount++;
      }
    }

    const hemZone = smoothstep(0.875, 0.996, v);
    const lowerCapWeight = smoothstep(0.56, 0.94, v);

    for (let x = 0; x < width; x++) {
      const idx = rowIdx + x;
      const p4 = idx * 4;
      const nC = rowNoiseC[x];
      const nM = rowNoiseM[x];
      // High-frequency organic fiber speckle (deterministic hash, no grid lines)
      const hHash = (((x * 374761393 + y * 668265263) ^ (x * y * 1274126177)) >>> 24) / 255;

      // True 4x4 over-under plain linen weave height (refined heavyweight ceremonial linen)
      const isWarpOver = (((x >> 2) + rowCell) & 1) === 0;
      const wA = yarnArch[x & 3] * warpThick[x];
      const fA = fArch * fThk;
      const weaveH = isWarpOver
        ? 0.4 * wA - 0.12 * (1 - fA)
        : 0.4 * fA - 0.12 * (1 - wA);
      // Organic low-frequency cloth softness (C2 smooth, zero seams)
      let h = weaveH + (nM - 0.5) * 0.2 + (hHash - 0.5) * 0.06;

      const inHoist = x < hoist;
      const inCanton = !inHoist && x < canton && stripe < 7;

      let r0, g0, b0;
      if (inHoist) {
        r0 = hoistCanvas[0];
        g0 = hoistCanvas[1];
        b0 = hoistCanvas[2];
        h += 0.34;
      } else if (inCanton) {
        r0 = dryBlue[0];
        g0 = dryBlue[1];
        b0 = dryBlue[2];
      } else if (isRedStripe) {
        const dMix = clamp01(0.15 + 0.35 * v + (nC - 0.5) * 0.28);
        r0 = dryRed[0] + (deepRed[0] - dryRed[0]) * dMix;
        g0 = dryRed[1] + (deepRed[1] - dryRed[1]) * dMix;
        b0 = dryRed[2] + (deepRed[2] - dryRed[2]) * dMix;
      } else {
        r0 = dryFlax[0] - v * 8;
        g0 = dryFlax[1] - v * 10;
        b0 = dryFlax[2] - v * 12;
      }

      // Subtle archival stitching & felled seams (refined for closeups)
      let seamTone = 0;
      if (x >= hoist - 1 && x <= hoist + 1) {
        h -= 0.36;
        seamTone -= 18;
      } else if (x === hoist - 12 || x === hoist - 6) {
        if (stitchY) {
          h += 0.18;
          seamTone += 10;
        } else {
          h -= 0.22;
          seamTone -= 16;
        }
      } else if (x === width - 34 || x === width - 24 || x === width - 14) {
        if (stitchY) {
          h += 0.15;
          seamTone += 8;
        } else {
          h -= 0.2;
          seamTone -= 14;
        }
      }

      // Canton sewn border
      if (!inHoist && y <= cantonH + 2 && abs(x - canton) < 1.8) {
        h -= 0.32;
        seamTone -= 15;
      }
      if (!inHoist && x <= canton + 2 && abs(y - cantonH) < 1.8) {
        h -= 0.34;
        seamTone -= 15;
      }

      // Subtle sewn stripe joins (clean, not harsh)
      if (!inHoist && !inCanton && stripe > 0 && seamZone) {
        const isLap = isRedStripe ? distTop < 2.0 : distBot < 1.8;
        h += isLap ? -0.22 : 0.11;
        seamTone += isLap ? -11 : 4;
      }

      // Organic wet crimson pigment runs (clustered naturally near lower stripes & drip sites)
      let pigment = 0;
      let wetness = 0;

      if (!inHoist && !inCanton) {
        // 1. Gravity-fed meandering wet crimson rivulets feeding every hanging droplet
        for (let a = 0; a < activeCount; a++) {
          const cx = rCx[a];
          const rw = rW[a];
          const dx = abs(x - cx);
          if (dx < rw * 2.2) {
            const jitter = (nM - 0.5) * rw * 0.45 + (warpWick[x] - 0.92) * 1.65;
            const dNorm = max(0, dx + jitter) / rw;
            if (dNorm < 1.38) {
              const prog = rProg[a];
              const core = smoothstep(1.22, 0.14, dNorm);
              const halo = smoothstep(1.42, 0.48, dNorm) * 0.48;
              const strength = rInt[a] * (0.56 + 0.44 * smoothstep(0, 0.22, prog));
              const pVal = clamp01((core * 0.98 + halo * 0.35) * strength);
              const wVal = clamp01(core * strength * (0.76 + 0.24 * prog));
              if (pVal > pigment) pigment = pVal;
              if (wVal > wetness) wetness = wVal;
            }
          }
          const bx = rBrX[a];
          if (bx > 0) {
            const bdx = abs(x - bx);
            const bw = rw * 0.42;
            if (bdx < bw * 1.9) {
              const bCore = smoothstep(1.28, 0.16, bdx / bw) * 0.78 * rInt[a];
              if (bCore > pigment) pigment = bCore;
              if (bCore * 0.88 > wetness) wetness = bCore * 0.88;
            }
          }
        }

        // 2. Delicate, asymmetric capillary feathering ONLY on lower flax stripes where
        //    pigment concentrates near active wet runs (never a uniform comb across all stripes!)
        if (!isRedStripe && lowerCapWeight > 0 && colHemPool[x] > 0.14) {
          const pocket = colHemPool[x] * lowerCapWeight * smoothstep(0.28, 0.78, nC);
          const capReach = band * 0.36 * pocket * warpWick[x] * (0.5 + 0.8 * nM);
          if (yInStripe < capReach) {
            const frac = yInStripe / max(1, capReach);
            const cap = (1 - frac) * (1 - frac) * (0.72 + 0.28 * sin(x * 0.78 + nM * 4));
            const pCap = clamp01(cap * 1.15);
            if (pCap > pigment) pigment = pCap;
            const wCap = clamp01(pCap * 0.72 * lowerCapWeight);
            if (wCap > wetness) wetness = wCap;
          }
        }

        // 3. Saturated wet crimson hem reservoir feeding the hanging droplets
        if (hemZone > 0) {
          const pool =
            hemZone * (0.32 + 0.68 * colHemPool[x]) * (0.72 + 0.38 * nM) * (0.85 + 0.2 * warpWick[x]);
          const pHem = clamp01(pool * 1.05);
          if (pHem * 0.9 > pigment) pigment = pHem * 0.9;
          if (pHem * 1.05 > wetness) wetness = clamp01(pHem * 1.05);
        }

        // 4. Deepen lower red stripes directly where wet runs pass through them
        if (isRedStripe && v > 0.66 && colHemPool[x] > 0.2) {
          const soak = smoothstep(0.66, 0.97, v) * colHemPool[x] * (0.55 + 0.45 * nM) * 0.72;
          if (soak > wetness) wetness = soak;
        }
      }

      // Apply vivid wet crimson pigment & optical wet-linen deepening (zero muddy brown!)
      if (pigment > 0.002 || wetness > 0.002) {
        const pMix = clamp01(pigment);
        const wMix = clamp01(wetness);
        const coreMix = smoothstep(0.24, 0.88, wMix);
        const inkR = wetHalo[0] + (wetMid[0] - wetHalo[0]) * pMix + (wetCore[0] - wetMid[0]) * coreMix;
        const inkG = wetHalo[1] + (wetMid[1] - wetHalo[1]) * pMix + (wetCore[1] - wetMid[1]) * coreMix;
        const inkB = wetHalo[2] + (wetMid[2] - wetHalo[2]) * pMix + (wetCore[2] - wetMid[2]) * coreMix;

        if (!isRedStripe) {
          const stain = smoothstep(0.02, 0.64, pMix);
          r0 = r0 + (inkR - r0) * stain;
          g0 = g0 + (inkG - g0) * stain;
          b0 = b0 + (inkB - b0) * stain;
        } else {
          // Keep red channel vivid & push green/blue toward zero for deep wet crimson saturation
          r0 = r0 * (1 - 0.32 * wMix) + inkR * 0.14 * wMix;
          g0 = g0 * (1 - 0.74 * wMix) + inkG * 0.12 * wMix;
          b0 = b0 * (1 - 0.68 * wMix) + inkB * 0.12 * wMix;
        }

        // Wet crimson meniscus softens underlying weave pits & adds raised smooth liquid profile
        h = h * (1 - 0.62 * wMix) + 0.48 * smoothstep(0.2, 0.85, wMix);
      }

      // Crisp micro-weave shading & slub variation baked gently into albedo
      const weaveShade = (isWarpOver ? wA - 0.58 : fA - 0.58) * 12 * (1 - 0.65 * wetness);
      const mottle = (nC - 0.5) * 13 + (nM - 0.5) * 8;
      const fiberTone = (warpTone[x] + fTone) * 0.38 + mottle * 0.55 + weaveShade + seamTone;
      const wetToneScale = 1 - 0.6 * wetness;

      albedo[p4] = clamp01((r0 + fiberTone * wetToneScale) / 255) * 255;
      albedo[p4 + 1] = clamp01((g0 + fiberTone * wetToneScale * (1 - 0.45 * wetness)) / 255) * 255;
      albedo[p4 + 2] = clamp01((b0 + fiberTone * wetToneScale * (1 - 0.4 * wetness)) / 255) * 255;
      albedo[p4 + 3] = 255;

      heightField[idx] = h;

      // Pack PBR channels:
      // R = wetFilm/clearcoat, G = roughness, B = micro-AO, A = sheenRoughness
      const clearcoatVal = smoothstep(0.16, 0.78, wetness);
      const baseRough = (inHoist ? 0.95 : 0.91) - weaveH * 0.05 + (nM - 0.5) * 0.05;
      const roughVal = clamp01(baseRough * (1 - 0.82 * clearcoatVal) + 0.12 * clearcoatVal);
      const microAO = clamp01(0.82 + 0.18 * (weaveH + 0.35));
      const sheenRough = 0.66;

      surfaceData[p4] = Math.round(clearcoatVal * 255);
      surfaceData[p4 + 1] = Math.round(roughVal * 255);
      surfaceData[p4 + 2] = Math.round(microAO * 255);
      surfaceData[p4 + 3] = Math.round(sheenRough * 255);
    }
  }

  // Pass 2: 50 raised satin-stitch embroidered stars (9 alternating rows: 6,5,6,5,6,5,6,5,6).
  const starR = height * 0.0308;
  const half = PI / 5;
  const cut = starR * 0.382;
  const starThread = [248, 241, 224];

  for (let row = 0; row < 9; row++) {
    const colsInRow = 6 - (row % 2);
    const cy = ((row + 1) * cantonH) / 10;
    for (let j = 0; j < colsInRow; j++) {
      const cx = hoist + ((canton - hoist) * (j + 0.5 + (row % 2) * 0.5)) / 6;
      const y0 = max(0, floor(cy - starR - 4));
      const y1 = min(height - 1, ceil(cy + starR + 4));
      const x0 = max(hoist + 2, floor(cx - starR - 4));
      const x1 = min(canton - 2, ceil(cx + starR + 4));

      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const dx = x - cx,
            dy = y - cy;
          const dist = Math.hypot(dx, dy);
          if (dist > starR + 3.5) continue;
          const theta = Math.atan2(dx, -dy);
          const sector = Math.round(((theta + TAU) % TAU) / (2 * half)) % 5;
          const a = abs((((theta + TAU + half) % (2 * half)) - half));
          const edgeR = (starR * cut * sin(half)) / (cut * sin(half - a) + starR * sin(a));
          const signed = edgeR - dist;
          const idx = y * width + x;
          const p4 = idx * 4;

          if (signed <= 0 && signed > -2.4) {
            const groove = smoothstep(-2.4, -0.3, signed);
            heightField[idx] -= 0.32 * groove;
            albedo[p4] = max(0, albedo[p4] - 9 * groove);
            albedo[p4 + 1] = max(0, albedo[p4 + 1] - 11 * groove);
            albedo[p4 + 2] = max(0, albedo[p4 + 2] - 14 * groove);
            continue;
          }
          if (signed <= 0) continue;

          const fill = clamp01(signed + 0.5);
          const sectorAngle = sector * 2 * half;
          const perp = dx * cos(sectorAngle) + dy * sin(sectorAngle);
          const para = -dx * sin(sectorAngle) + dy * cos(sectorAngle);
          const stitchRib = sin(para * 2.35 + sector * 1.1) * 0.5 + 0.5;
          const centerRidge = exp(-abs(perp) * 0.22) * 0.25;
          const dome = sqrt(clamp01(signed / (starR * 0.32)));
          const embH = (0.72 * dome + 0.26 * stitchRib + centerRidge) * fill;

          heightField[idx] = heightField[idx] * (1 - fill * 0.84) + embH * 1.62;

          const ribShade = (stitchRib - 0.5) * 16 + centerRidge * 14 + (dome - 0.55) * 12;
          const sr = clamp01((starThread[0] + ribShade) / 255) * 255;
          const sg = clamp01((starThread[1] + ribShade * 0.96) / 255) * 255;
          const sb = clamp01((starThread[2] + ribShade * 0.92) / 255) * 255;

          albedo[p4] = albedo[p4] + (sr - albedo[p4]) * fill;
          albedo[p4 + 1] = albedo[p4 + 1] + (sg - albedo[p4 + 1]) * fill;
          albedo[p4 + 2] = albedo[p4 + 2] + (sb - albedo[p4 + 2]) * fill;

          const embRough = Math.round((0.68 - 0.08 * stitchRib) * 255);
          surfaceData[p4 + 1] = Math.round(
            surfaceData[p4 + 1] + (embRough - surfaceData[p4 + 1]) * fill,
          );
          surfaceData[p4 + 3] = Math.round(surfaceData[p4 + 3] + (116 - surfaceData[p4 + 3]) * fill);
        }
      }
    }
  }

  // Pass 3: Convert procedural heightfield to crisp tangent-space normal map.
  const normalData = new Uint8Array(pixels * 4);
  const strength = 1.48;
  for (let y = 0; y < height; y++) {
    const ym = y > 0 ? y - 1 : 0;
    const yp = y < height - 1 ? y + 1 : height - 1;
    const row = y * width,
      rowM = ym * width,
      rowP = yp * width;
    for (let x = 0; x < width; x++) {
      const xm = x > 0 ? x - 1 : 0;
      const xp = x < width - 1 ? x + 1 : width - 1;
      const dX = (heightField[row + xp] - heightField[row + xm]) * strength;
      const dY = (heightField[rowP + x] - heightField[rowM + x]) * strength;
      const invLen = 1 / sqrt(dX * dX + dY * dY + 1);
      const p4 = (row + x) * 4;
      normalData[p4] = Math.round(((-dX * invLen) * 0.5 + 0.5) * 255);
      normalData[p4 + 1] = Math.round(((-dY * invLen) * 0.5 + 0.5) * 255);
      normalData[p4 + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
      normalData[p4 + 3] = 255;
    }
  }

  function makeTex(data, isColor) {
    const tex = new THREE.DataTexture(data, width, height);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.generateMipmaps = true;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  return {
    map: makeTex(albedo, true),
    normalMap: makeTex(normalData, false),
    surfaceMap: makeTex(surfaceData, false),
  };
}

// Dynamic surfaces keep their topology and GPU allocations for their lifetime.
function surface(group, name, count, indices, material) {
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  const position = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(
    THREE.DynamicDrawUsage,
  );
  geometry.setAttribute('position', position);
  geometry.setAttribute(
    'normal',
    new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage),
  );
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 4.75);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  return {
    geometry,
    material,
    position,
    refresh() {
      position.needsUpdate = true;
      geometry.computeVertexNormals();
    },
  };
}

function ribbons(group, compact, lite) {
  const nx = compact ? 48 : lite ? 108 : 160,
    ny = compact ? 4 : lite ? 56 : 84,
    n = nx + 1,
    stride = n * (ny + 1);
  const layers = compact ? 3 : 1,
    count = stride * layers;
  const indices = [],
    uv = new Float32Array(count * 2);
  for (let layer = 0; layer < layers; layer++) {
    for (let y = 0; y <= ny; y++)
      for (let x = 0; x <= nx; x++) {
        const i = layer * stride + y * n + x;
        uv[i * 2] = x / nx;
        uv[i * 2 + 1] = y / ny;
        if (x < nx && y < ny) indices.push(i, i + n, i + 1, i + 1, i + n, i + n + 1);
      }
  }

  const textures = compact ? null : buildTextileMaps(lite);
  let material;
  if (compact) {
    material = new THREE.MeshStandardMaterial({
      color: 0xf03b28,
      emissive: 0x5c0901,
      side: THREE.DoubleSide,
      roughness: 0.56,
      vertexColors: true,
    });
  } else {
    material = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.map,
      normalMap: textures.normalMap,
      normalScale: new THREE.Vector2(1.04, 1.04),
      roughness: 1.0,
      roughnessMap: textures.surfaceMap,
      clearcoat: 1.0,
      clearcoatRoughness: 0.055,
      clearcoatMap: textures.surfaceMap,
      sheen: 0.52,
      sheenRoughness: 0.66,
      sheenRoughnessMap: textures.surfaceMap,
      sheenColor: new THREE.Color(0xe6d9c4),
      specularIntensity: 0.35,
      emissive: 0x030101,
      side: THREE.DoubleSide,
      vertexColors: true,
    });

    // Physically separate dry matte linen from glossy wet crimson pigment:
    // - Suppress dry cloth sheen & boost crisp liquid specular ONLY on wet crimson runs
    // - Prevent plastic grazing glare on dry steep cloth folds (low dry specularF90)
    // - Add delicate wet-film studio catchlight & subtle linen edge-highlight wrap
    material.onBeforeCompile = (shader) => {
      const physSlot = '#include <lights_physical_fragment>';
      shader.fragmentShader = shader.fragmentShader.replace(
        physSlot,
        physSlot +
          `
        #ifdef USE_CLEARCOATMAP
          float qpWet = texture2D(clearcoatMap, vClearcoatMapUv).r;
          material.sheenColor *= (1.0 - qpWet);
          material.specularF90 = mix(0.14, 1.0, qpWet);
        #endif
      `,
      );
      const emSlot = '#include <emissivemap_fragment>';
      shader.fragmentShader = shader.fragmentShader.replace(
        emSlot,
        emSlot +
          `
        vec3 clothV = normalize(vViewPosition);
        vec3 clothN = normalize(normal);
        float clothNDV = clamp(dot(clothN, clothV), 0.0, 1.0);
        #ifdef USE_CLEARCOATMAP
          float wetFilm = texture2D(clearcoatMap, vClearcoatMapUv).r;
          vec3 wetR = reflect(-clothV, nonPerturbedNormal);
          float wetKey = pow(max(dot(wetR, normalize(vec3(-0.44, 0.42, 0.79))), 0.0), 96.0);
          float wetRim = pow(max(dot(wetR, normalize(vec3(0.68, 0.2, 0.71))), 0.0), 54.0);
          float wetFresnel = 0.05 + 0.95 * pow(1.0 - clothNDV, 4.0);
          totalEmissiveRadiance += wetFilm * (
            vec3(0.95, 0.72, 0.68) * wetKey * 0.42 +
            vec3(0.55, 0.1, 0.1) * wetRim * 0.26 +
            vec3(0.24, 0.012, 0.018) * wetFresnel * 0.22
          );
          // Warm microfiber grazing highlight on dry cloth crests (no gray/blue cast)
          float dryCrest = pow(1.0 - clothNDV, 3.2) * max(0.0, clothN.y * 0.55 + clothN.x * -0.45 + 0.35);
          totalEmissiveRadiance += (1.0 - wetFilm) * diffuseColor.rgb * dryCrest * 0.095;
        #endif
      `,
      );
    };
    const baseDispose = material.dispose.bind(material);
    material.dispose = () => {
      textures.normalMap.dispose();
      textures.surfaceMap.dispose();
      baseDispose();
    };
  }

  const cloth = surface(group, 'Linen', count, indices, material);
  cloth.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const colors = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(
    THREE.DynamicDrawUsage,
  );
  cloth.geometry.setAttribute('color', colors);
  const p = cloth.position.array;
  const colArr = colors.array;

  const zGrid = new Float32Array(count);
  const aoGrid = new Float32Array(count);
  const frayTooth = new Float32Array(ny + 1);
  if (!compact) {
    const rFray = threadRandom(8831);
    for (let j = 0; j <= ny; j++) {
      const v = j / ny;
      frayTooth[j] =
        -0.03 * (rFray() * rFray()) +
        0.02 * sin(v * 23 + 0.7) +
        0.012 * sin(v * 57) -
        0.024 * smoothstep(0.68, 1.0, v) * rFray();
    }
  }

  // Deep flowing heavy cloth drapery with sweeping diagonal S-folds, natural
  // hem undulation, inextensible warp arc-length foreshortening, and multi-scale AO.
  function flag(t, wind) {
    const gust = 0.9 + 0.22 * wind + 0.065 * sin(0.72 * t) + 0.028 * cos(1.37 * t);
    const arcStep = 6.42 / nx;
    const arcStepSq = arcStep * arcStep;
    const minDxSq = arcStepSq * 0.22;

    for (let j = 0; j <= ny; j++) {
      const v = j / ny;
      const row = j * n;
      const vCentered = v - 0.5;
      const edgeBell = sin(v * PI);
      const hoistX = -2.92 - 0.044 * edgeBell + 0.056 * v;
      const hoistZ = -0.055 * v + 0.022 * edgeBell;
      const flyCornerWave = sin(v * 6.4 - 1.12 * t + 0.45);
      const billowLift = sin(v * 2.9 + 0.52 * t - 0.25);

      let curX = hoistX;
      let prevZ = hoistZ;
      let prevY = 0.35 + (0.5 - v) * 3.04;

      for (let i = 0; i <= nx; i++) {
        const u = i / nx;
        const u2 = u * u;
        const u3 = u2 * u;

        const pin = smoothstep(0.0, 0.165, u);
        const uPow = sqrt(u) * (0.62 + 0.38 * u);
        const env = pin * (0.42 + 0.72 * uPow) * gust;

        // 1. Primary deep diagonal heavy billow (sweeps top-hoist -> bottom-fly, sculptural S-folds)
        const warp1 = 0.52 * sin(2.6 * v + 3.2 * u - 0.36 * t);
        const phi1 = 10.3 * u - 2.55 * v - 0.86 * t + warp1 + 0.9;
        const w1 = sin(phi1) - 0.26 * sin(2 * phi1 + 0.34);

        // 2. Sweeping cross-drape fold (carves organic heavy pockets across canton & stripes)
        const phi2 = 15.4 * u + 3.0 * v - 1.22 * t + 0.4 * cos(4.1 * u - 2.4 * v) - 0.32;
        const w2 = sin(phi2) - 0.18 * sin(2 * phi2 - 0.2);

        // 3. Radial corner tension pleats radiating from upper-hoist & lower-hoist anchors
        const td = v - 0.14 - u * 0.54;
        const bd = v - 0.86 + u * 0.44;
        const topPleat = exp(-u * 1.9 - td * td * 15) * sin(17 * u + 7.5 * v - 0.62 * t) * 0.115;
        const botPleat = exp(-u * 1.8 - bd * bd * 14) * sin(16 * u - 6.8 * v - 0.7 * t) * 0.115;

        // 4. Medium travelling wind wave + fine outer fly flutter
        const phi3 = 24.2 * u - 4.3 * v - 1.72 * t + 0.58 * sin(4.9 * u + 3.1 * v);
        const w3 = sin(phi3);
        const phi4 = 37.5 * u + 7.0 * v - 2.5 * t;
        const w4 = sin(phi4);

        // Sculptural Z relief (~1.25 units peak-to-trough depth)
        const macroBowl =
          0.2 * smoothstep(0.05, 0.9, u) * sin(v * PI * 0.94 - 0.22 + 0.26 * sin(0.6 * t));
        const flyCurl = u3 * (0.145 * flyCornerWave + 0.08 * sin(v * 4.0 + 0.75 * t));
        const z =
          hoistZ +
          env * (0.48 * w1 + 0.205 * w2 + 0.072 * w3 + 0.025 * u2 * w4) +
          pin * (topPleat + botPleat) +
          macroBowl +
          flyCurl -
          0.14 * v * (0.25 + 0.75 * u);

        // Heavy gravity catenary sag + flowing diagonal hem undulation (clean heroic top silhouette)
        const gravitySag = -0.26 * sin(u * PI * 0.94) * (0.68 + 0.32 * v) - 0.07 * u2 * v;
        const foldLift = env * (0.148 * w1 + 0.072 * w2 + 0.025 * w3) * (0.56 + 0.44 * v);
        const edgeFlutter =
          u3 * (0.078 * flyCornerWave + 0.056 * billowLift + 0.095 * vCentered);
        const gatherY = -0.032 * vCentered * env * abs(w1);
        const y = 0.35 + (0.5 - v) * 3.04 + gravitySag + foldLift + edgeFlutter + gatherY;

        if (i > 0) {
          const dz = z - prevZ;
          const dy = y - prevY;
          const dx = sqrt(max(minDxSq, arcStepSq - dz * dz * 0.85 - dy * dy * 0.28));
          curX += dx;
        }
        prevZ = z;
        prevY = y;

        const edgeWear = i > nx - 3 ? frayTooth[j] * ((i - (nx - 3)) / 3) : 0;

        const idx = row + i;
        const k = 3 * idx;
        p[k] = curX + edgeWear;
        p[k + 1] = y;
        p[k + 2] = z;
        zGrid[idx] = z;
      }
    }

    // Multi-scale fold-cavity ambient occlusion for deep chiaroscuro fold contrast.
    for (let j = 0; j <= ny; j++) {
      const row = j * n;
      const jm1 = max(0, j - 3) * n;
      const jp1 = min(ny, j + 3) * n;
      const jm2 = max(0, j - 9) * n;
      const jp2 = min(ny, j + 9) * n;
      for (let i = 0; i <= nx; i++) {
        const idx = row + i;
        const zc = zGrid[idx];

        const im1 = max(0, i - 5);
        const ip1 = min(nx, i + 5);
        const im2 = max(0, i - 15);
        const ip2 = min(nx, i + 15);

        const avgNear =
          0.33 * (zGrid[row + im1] + zGrid[row + ip1]) +
          0.17 * (zGrid[jm1 + i] + zGrid[jp1 + i]);
        const avgBroad =
          0.35 * (zGrid[row + im2] + zGrid[row + ip2]) +
          0.15 * (zGrid[jm2 + i] + zGrid[jp2 + i]);

        const crease = max(0, avgNear - zc);
        const valley = max(0, avgBroad - zc);
        const depthShadow = smoothstep(0.32, -0.62, zc);
        const crestLift = smoothstep(-0.02, 0.52, zc) * 0.07;

        const ao = clamp01(1.02 - 1.55 * crease - 0.92 * valley - 0.3 * depthShadow + crestLift);
        const shade = 0.28 + 0.74 * ao;
        aoGrid[idx] = shade;

        const k = 3 * idx;
        const warmCrest = 1.0 + 0.025 * crestLift;
        colArr[k] = min(1.05, shade * warmCrest);
        colArr[k + 1] = min(1.03, shade * (0.985 + 0.015 * ao));
        colArr[k + 2] = min(1.02, shade * (0.97 + 0.03 * ao));
      }
    }
  }

  // The three original chevrons become separate ribbons in the same wind (preserved verbatim).
  function mark(t, wind) {
    for (let layer = 0; layer < 3; layer++) {
      for (let i = 0; i <= nx; i++) {
        const u = i / nx,
          a = TAU * (1.16 * u - 0.095) - 0.16 * sin(t * 1.18 + layer * 0.1);
        const ridge = sin(a),
          y = 0.25 + 1.18 * (1 - layer) + (0.33 + 0.06 * wind) * ridge;
        const z = 0.62 * cos(a) + 0.065 * layer,
          shade = 0.8 + 0.19 * cos(a - 0.7);
        for (let j = 0; j <= ny; j++) {
          const v = j / ny,
            k = layer * stride + j * n + i;
          cloth.position.setXYZ(k, 5.72 * (u - 0.5) + 0.074 * v, y + (0.5 - v) * 0.68, z - 0.095 * v);
          colors.setXYZ(k, shade, shade, shade);
        }
      }
    }
  }

  const hem = (layers - 1) * stride + ny * n;
  const normArr = cloth.geometry.attributes.normal.array;

  function samplePoint(u, v, out) {
    const fu = clamp01(u) * nx,
      fv = clamp01(v) * ny;
    const i = min(nx - 1, floor(fu)),
      j = min(ny - 1, floor(fv));
    const au = fu - i,
      av = fv - j;
    const r0 = (layers - 1) * stride + j * n + i;
    const r1 = r0 + n;
    const k00 = r0 * 3,
      k10 = (r0 + 1) * 3,
      k01 = r1 * 3,
      k11 = (r1 + 1) * 3;
    const w00 = (1 - au) * (1 - av),
      w10 = au * (1 - av),
      w01 = (1 - au) * av,
      w11 = au * av;
    out.set(
      p[k00] * w00 + p[k10] * w10 + p[k01] * w01 + p[k11] * w11,
      p[k00 + 1] * w00 + p[k10 + 1] * w10 + p[k01 + 1] * w01 + p[k11 + 1] * w11,
      p[k00 + 2] * w00 + p[k10 + 2] * w10 + p[k01 + 2] * w01 + p[k11 + 2] * w11,
    );
  }

  function sampleNormal(u, v, out) {
    const fu = clamp01(u) * nx,
      fv = clamp01(v) * ny;
    const i = min(nx - 1, floor(fu)),
      j = min(ny - 1, floor(fv));
    const au = fu - i,
      av = fv - j;
    const r0 = (layers - 1) * stride + j * n + i;
    const r1 = r0 + n;
    const k00 = r0 * 3,
      k10 = (r0 + 1) * 3,
      k01 = r1 * 3,
      k11 = (r1 + 1) * 3;
    const w00 = (1 - au) * (1 - av),
      w10 = au * (1 - av),
      w01 = (1 - au) * av,
      w11 = au * av;
    out
      .set(
        normArr[k00] * w00 + normArr[k10] * w10 + normArr[k01] * w01 + normArr[k11] * w11,
        normArr[k00 + 1] * w00 + normArr[k10 + 1] * w10 + normArr[k01 + 1] * w01 + normArr[k11 + 1] * w11,
        normArr[k00 + 2] * w00 + normArr[k10 + 2] * w10 + normArr[k01 + 2] * w01 + normArr[k11 + 2] * w11,
      )
      .normalize();
  }

  return {
    map: textures?.map ?? null,
    update(t, w) {
      if (compact) mark(t, w);
      else flag(t, w);
      colors.needsUpdate = true;
      cloth.refresh();
    },
    at: samplePoint,
    normalAt: sampleNormal,
    bottom(u, out) {
      const f = clamp01(u) * nx,
        i = min(nx - 1, floor(f)),
        alpha = f - i;
      const k = (hem + i) * 3;
      out.set(
        p[k] + alpha * (p[k + 3] - p[k]),
        p[k + 1] + alpha * (p[k + 4] - p[k + 1]),
        p[k + 2] + alpha * (p[k + 5] - p[k + 2]),
      );
    },
    right(v, out, tangentOut) {
      const f = clamp01(v) * ny,
        i = min(ny - 1, floor(f)),
        alpha = f - i;
      const idx0 = i * n + nx,
        idx1 = idx0 + n;
      const k0 = idx0 * 3,
        k1 = idx1 * 3;
      out.set(
        p[k0] + alpha * (p[k1] - p[k0]),
        p[k0 + 1] + alpha * (p[k1 + 1] - p[k0 + 1]),
        p[k0 + 2] + alpha * (p[k1 + 2] - p[k0 + 2]),
      );
      if (tangentOut) {
        const p0 = (idx0 - 2) * 3,
          p1 = (idx1 - 2) * 3;
        const bx = p[p0] + alpha * (p[p1] - p[p0]);
        const by = p[p0 + 1] + alpha * (p[p1 + 1] - p[p0 + 1]);
        const bz = p[p0 + 2] + alpha * (p[p1 + 2] - p[p0 + 2]);
        tangentOut.set(out.x - bx, out.y - by, out.z - bz).normalize();
      }
      return compact ? 1 : aoGrid[idx0] + alpha * (aoGrid[idx1] - aoGrid[idx0]);
    },
  };
}

// Frayed warp yarns flow continuously out of the cloth tangent along the loose
// fly edge, catching local fold AO and subtle wind curl in one draw call.
function fringe(group, cloth) {
  const rand = threadRandom(3187),
    count = 240,
    segs = 6,
    indices = [],
    uv = [],
    fibers = [];
  for (let i = 0; i < count; i++) {
    const v = (i + 0.15 + 0.7 * rand()) / count;
    const isLong = rand() > 0.78;
    fibers.push({
      v,
      len: (isLong ? 0.055 : 0.016) + (isLong ? 0.145 : 0.072) * rand() ** 1.6,
      phase: TAU * rand(),
      curl: (rand() - 0.5) * 0.75,
      radius: 0.0012 + 0.0028 * rand(),
      droop: 0.14 + 0.34 * rand(),
    });
    for (let j = 0; j <= segs; j++) {
      const k = 2 * (i * (segs + 1) + j);
      uv.push(0.985, v, 0.985, v);
      if (j < segs) indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    }
  }
  const vertCount = uv.length / 2;
  const mesh = surface(
    group,
    'Loose yarn',
    vertCount,
    indices,
    new THREE.MeshStandardMaterial({
      map: cloth.map,
      side: THREE.DoubleSide,
      roughness: 0.94,
      vertexColors: true,
    }),
  );
  mesh.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const colors = new THREE.BufferAttribute(new Float32Array(vertCount * 3), 3).setUsage(
    THREE.DynamicDrawUsage,
  );
  mesh.geometry.setAttribute('color', colors);

  const root = new THREE.Vector3();
  const tang = new THREE.Vector3();
  return function update(t, wind) {
    let k = 0;
    const windGain = 0.82 + wind * 0.22;
    for (const { v, len, phase, curl, radius, droop } of fibers) {
      const ao = cloth.right(v, root, tang);
      const sway = 0.32 * sin(phase + 2.1 * t) + curl * 0.36;
      const flutter = sin(1.6 * t + v * 19 + phase * 0.5);
      for (let j = 0; j <= segs; j++) {
        const d = j / segs;
        const w = radius * (1 - 0.88 * d);
        const reach = d * len * windGain;
        const bend = d * d * len;
        const x = root.x - 0.008 * tang.x + tang.x * reach;
        const y = root.y - 0.008 * tang.y + tang.y * reach + bend * (sway + 0.22 * flutter - droop);
        const z = root.z - 0.008 * tang.z + tang.z * reach + bend * (0.48 * flutter + curl * 0.25);
        const tipFade = ao * (1 - 0.14 * d);
        mesh.position.setXYZ(k, x, y + w, z);
        colors.setXYZ(k++, tipFade, tipFade, tipFade);
        mesh.position.setXYZ(k, x, y - w, z);
        colors.setXYZ(k++, tipFade, tipFade, tipFade);
      }
    }
    colors.needsUpdate = true;
    mesh.refresh();
  };
}

function pigment(group, cloth, compact) {
  // Preserve compact 3D logo droplet behavior verbatim.
  if (compact) {
    const streams = [[0.715, 0.69, 0.26]].map(([u, length, r], i) => ({
      u,
      length,
      r,
      period: 2.6 + ((i * 1.7) % 2.3),
      offset: (i * 0.73) % 3.5,
      shed: false,
      launch: new THREE.Vector3(),
      cycle: -1,
    }));
    const sides = 14;
    const indices = [],
      circle = [];
    for (let i = 0; i < sides; i++) circle.push([cos((TAU * i) / sides), sin((TAU * i) / sides)]);
    const taper = [
      0, 0.03, 0.08, 0.14, 0.23, 0.34, 0.49, 0.63, 0.76, 0.84, 0.9, 0.925, 0.95, 0.97, 0.984, 0.996, 1,
    ];
    let ring = 0;
    for (let j = 0; j < taper.length - 1; j++) {
      for (let i = 0; i < sides; i++) {
        const a = ring * sides + i,
          b = ring * sides + ((i + 1) % sides);
        indices.push(a, b, a + sides, b, b + sides, a + sides);
      }
      ring++;
    }
    ring++;
    const mesh = surface(
      group,
      'Wet pigment',
      ring * sides,
      indices,
      new THREE.MeshStandardMaterial({
        color: 0xf52f20,
        emissive: 0x550400,
        roughness: 0.24,
        metalness: 0.09,
        side: THREE.DoubleSide,
      }),
    );
    mesh.material.onBeforeCompile = (shader) => {
      const slot = '#include <emissivemap_fragment>';
      shader.fragmentShader = shader.fragmentShader.replace(
        slot,
        slot +
          `
        vec3 inkView = reflect(-normalize(vViewPosition),normal);
        float strip = 1.0-smoothstep(.025,.28,abs(inkView.x+.59));
        float rim = 1.0-smoothstep(.05,.44,abs(inkView.x-.85));
        totalEmissiveRadiance += smoothstep(.0,.31,inkView.z)
          * (strip*vec3(.83,.43,.29)+rim*vec3(.32,.036,.012));
      `,
      );
    };
    const root = new THREE.Vector3();
    let at = 0;
    function section(x, y, z, r) {
      for (const [c, s] of circle) mesh.position.setXYZ(at++, x + c * r, y, z + s * r);
    }
    return function update(t) {
      at = 0;
      for (const flow of streams) {
        const { u, length, r, offset } = flow;
        cloth.bottom(u, root);
        const load = 0.85 + 0.13 * sin(t + offset);
        const fullLength = min(root.y + 2.13, length * (1 + 0.025 * sin(t + u * 27)));
        const len = fullLength * (0.87 + 0.13 * load);
        const sway = 0.03 * sin(17 * u + 2 * t);
        const drift = 0.023 * cos(t + 19 * u);
        const pearl = min(0.21 * len, r * (0.35 + 0.43 * load));
        for (const d of taper) {
          const h = (1 - d) * (len + r * 0.55);
          const wet = r * (0.18 + 0.82 * (1 - d) ** 3) * min(1, h / pearl);
          const bulb = 1 - ((h - pearl) / (h > pearl ? 2.15 * pearl : pearl)) ** 2;
          const rad = max(wet, pearl * sqrt(max(0, bulb)));
          section(
            root.x + sway * d * d,
            root.y + r * 0.55 - (len + r * 0.55) * d,
            root.z + drift * d * d,
            rad,
          );
        }
      }
      mesh.refresh();
    };
  }

  // Full Bleeding Standard: slender viscous crimson filaments emerging from closed
  // rounded wet hem beads (no flat funnel rim), swelling into lush glossy teardrops.
  const streams = dye.map(([u, length, r, _runH, shed], i) => {
    const period = 2.9 + ((i * 1.13) % 1.9);
    const offset = (i * 0.87 + 0.45) % period;
    return {
      u,
      length,
      r,
      period,
      offset,
      shed,
      phase: i * 1.618,
      launch: new THREE.Vector3(),
      cycle: -1,
    };
  });

  const sides = 16;
  const indices = [],
    circle = [];
  for (let i = 0; i < sides; i++) circle.push([cos((TAU * i) / sides), sin((TAU * i) / sides)]);

  // Dense axial rings at the closed rounded hem meniscus (0..0.14) and teardrop tip (0.76..1.00).
  const taper = [
    0.0, 0.008, 0.022, 0.042, 0.068, 0.105, 0.155, 0.22, 0.3, 0.39, 0.49, 0.59, 0.68, 0.75, 0.805,
    0.848, 0.882, 0.91, 0.935, 0.956, 0.974, 0.988, 0.996, 1.0,
  ];
  const bead = [
    0.0, 0.05, 0.13, 0.23, 0.35, 0.48, 0.6, 0.71, 0.81, 0.89, 0.948, 0.982, 0.996, 1.0,
  ];

  let ring = 0;
  function tube(steps) {
    for (let j = 0; j < steps - 1; j++) {
      for (let i = 0; i < sides; i++) {
        const a = ring * sides + i,
          b = ring * sides + ((i + 1) % sides);
        indices.push(a, b, a + sides, b, b + sides, a + sides);
      }
      ring++;
    }
    ring++;
  }
  for (const flow of streams) {
    tube(taper.length);
    if (flow.shed) tube(bead.length);
  }

  const liquidMat = new THREE.MeshPhysicalMaterial({
    color: 0x72050b,
    emissive: 0x200103,
    roughness: 0.048,
    metalness: 0.015,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    ior: 1.49,
    specularIntensity: 1.0,
    specularColor: new THREE.Color(0xfff5f0),
    side: THREE.DoubleSide,
  });

  // Deep venous-to-ruby internal translucency + smooth crisp studio specular ribbons.
  liquidMat.onBeforeCompile = (shader) => {
    const slot = '#include <emissivemap_fragment>';
    shader.fragmentShader = shader.fragmentShader.replace(
      slot,
      slot +
        `
      vec3 liqV = normalize(vViewPosition);
      vec3 liqN = normalize(normal);
      float liqNDV = clamp(dot(liqN, liqV), 0.0, 1.0);
      float liqFresnel = 0.04 + 0.96 * pow(1.0 - liqNDV, 4.2);
      vec3 liqR = reflect(-liqV, liqN);

      vec3 keyDir = normalize(vec3(-0.46, 0.36, 0.81));
      float keySpec = pow(max(dot(liqR, keyDir), 0.0), 130.0);
      float keyRibbon = (1.0 - smoothstep(0.025, 0.22, abs(liqR.x + 0.44)))
                      * smoothstep(-0.4, 0.65, liqR.y)
                      * smoothstep(0.12, 0.65, liqR.z);

      vec3 rimDir = normalize(vec3(0.72, 0.16, 0.67));
      float rimSpec = pow(max(dot(liqR, rimDir), 0.0), 60.0);
      float rimEdge = (1.0 - smoothstep(0.03, 0.28, abs(liqR.x - 0.75)))
                    * smoothstep(0.05, 0.55, liqR.z);

      float rubyEdge = pow(1.0 - liqNDV, 2.0) * (0.5 + 0.5 * max(0.0, liqN.x * -0.45 + liqN.y * 0.25 + 0.45));

      totalEmissiveRadiance +=
        vec3(1.0, 0.93, 0.9) * (keySpec * 1.35 + keyRibbon * 0.42) +
        vec3(0.9, 0.24, 0.2) * (rimSpec * 0.46 + rimEdge * 0.18) +
        vec3(0.46, 0.02, 0.03) * (rubyEdge * 0.72 + liqFresnel * 0.22);
    `,
    );
  };

  const mesh = surface(group, 'Wet pigment', ring * sides, indices, liquidMat);
  const root = new THREE.Vector3();
  const above = new THREE.Vector3();
  const clothN = new THREE.Vector3();
  let at = 0;

  function sectionOval(x, y, z, rx, rz, nx, nz) {
    const nLen = Math.hypot(nx, nz) || 1;
    const ux = nx / nLen,
      uz = nz / nLen;
    const tx = -uz,
      tz = ux;
    for (const [c, s] of circle) {
      const vx = c * rx,
        vz = s * rz;
      mesh.position.setXYZ(at++, x + tx * vx + ux * vz, y, z + tz * vx + uz * vz);
    }
  }

  function sectionRound(x, y, z, r) {
    for (const [c, s] of circle) mesh.position.setXYZ(at++, x + c * r, y, z + s * r);
  }

  return function update(t, wind) {
    at = 0;
    for (const flow of streams) {
      const { u, length, r, period, offset, shed, phase, launch } = flow;
      cloth.bottom(u, root);
      cloth.at(u, 0.985, above);
      cloth.normalAt(u, 0.99, clothN);

      const cycle = floor((t + offset) / period);
      const age = t + offset - period * cycle;
      const frac = age / period;

      const recoil = shed ? 0.14 * exp(-age * 4.2) : 0;
      const load = shed
        ? clamp01((frac - 0.05) / 0.88)
        : 0.72 + 0.24 * sin(t * 0.95 + phase);
      const pinch = shed ? smoothstep(0.68, 0.98, load) : 0.2;

      const maxAvail = max(0.06, root.y + 2.15);
      const fullLength = min(maxAvail, length * (1 + 0.028 * sin(t * 1.05 + u * 23)));
      const len = fullLength * (0.82 + 0.18 * load - recoil);

      const swayX = (0.005 + 0.011 * wind) * sin(14 * u + 1.85 * t + phase);
      const swayZ = 0.016 * cos(0.95 * t + 17 * u + phase);
      // Tuck meniscus seamlessly into the cloth hem plane (zero floating bead or funnel rim!)
      const collarUp = min(0.015, r * 0.48);

      const neckRadius = max(0.0028, r * (0.24 - 0.09 * pinch));
      const bulbRadius = min(0.25 * len, r * (0.58 + 0.58 * load));
      const bulbCenterD = 1.0 - min(0.26, (bulbRadius * 1.58) / max(0.05, len + collarUp));
      const microBeadPos = (t * 0.26 + offset * 0.41) % 1.0;

      for (let sIdx = 0; sIdx < taper.length; sIdx++) {
        const d = taper[sIdx];
        const yPos = root.y + collarUp * (1 - d) - len * d;

        const collarBlend = 1 - smoothstep(0.0, 0.11, d);
        const startX = root.x + (above.x - root.x) * collarBlend * 0.45;
        const startZ = root.z + (above.z - root.z) * collarBlend * 0.45;
        const px = startX + swayX * d * d;
        const pz = startZ + swayZ * d * d;

        // Smooth concave liquid curtain emerging flush from the cloth hem into a slender thread
        const meniscus = r * 0.68 * exp(-d * 18.0);
        const taperBody = r * 0.28 * Math.pow(1 - d, 2.2);
        let rad = max(neckRadius, meniscus + taperBody);

        if (length > 0.3 && d > 0.16 && d < bulbCenterD - 0.06) {
          const distBead = abs(d - (0.16 + microBeadPos * (bulbCenterD - 0.24)));
          rad += r * 0.15 * exp(-distBead * distBead * 240);
        }

        const pinchDist = d - (bulbCenterD - 0.085);
        const pinchFactor = 1 - 0.52 * pinch * exp(-pinchDist * pinchDist * 240);
        rad *= pinchFactor;

        if (d > bulbCenterD - 0.12) {
          const local = (d - bulbCenterD) / max(0.015, 1 - bulbCenterD);
          if (local <= 1.0) {
            const stretch = local < 0 ? local * 0.56 : local;
            const bulbSq = max(0, 1 - stretch * stretch);
            const bulbR = bulbRadius * sqrt(bulbSq);
            rad = max(rad * (1 - smoothstep(0.65, 1.0, local)), bulbR);
          }
        }
        if (sIdx === taper.length - 1) rad = 0.0004;

        // Flatten top edge razor-thin against the cloth normal so it emerges invisibly from the hem!
        if (collarBlend > 0.01) {
          const edgeThin = 1 - smoothstep(0.0, 0.045, d);
          const rx = rad * (1 + 0.48 * collarBlend);
          const rz = max(0.0008, rad * (1 - 0.88 * edgeThin - 0.42 * collarBlend * (1 - edgeThin)));
          sectionOval(px, yPos, pz, rx, rz, clothN.x, clothN.z);
        } else {
          sectionRound(px, yPos, pz, rad);
        }
      }

      if (!shed) continue;

      if (flow.cycle !== cycle) {
        flow.cycle = cycle;
        launch.set(root.x + swayX, root.y - fullLength, root.z + swayZ);
      }
      const dropDist = max(0.18, launch.y + 2.28);
      const fallDur = sqrt((2 * dropDist) / 4.2);
      const fallT = clamp01(age / max(0.25, fallDur));
      const dropY = launch.y - dropDist * fallT * fallT;

      const fadeOut = 1 - smoothstep(0.78, 1.0, fallT);
      const appear = smoothstep(0.0, 0.05, fallT);
      const wobble = 1 + 0.07 * sin(age * 18 + phase) * exp(-age * 2.2);
      const size = min((dropY + 2.3) / 1.35, r * 0.92 * fadeOut * appear);
      const dropLen = size * (3.55 + 0.85 * fallT) * wobble;
      const dropW = size / sqrt(wobble);

      for (let bIdx = 0; bIdx < bead.length; bIdx++) {
        const d = bead[bIdx];
        let profile;
        if (bIdx === 0 || bIdx === bead.length - 1) {
          profile = 0.0003;
        } else {
          profile = sin(PI * Math.pow(d, 0.68)) * (0.28 + 0.88 * Math.pow(d, 0.55));
        }
        sectionRound(
          launch.x + 0.028 * fallT * wind,
          dropY - (d - 0.55) * dropLen,
          launch.z + 0.012 * fallT,
          dropW * profile,
        );
      }
    }
    mesh.refresh();
  };
}

export function standard(compact = false, lite = false) {
  const group = new THREE.Group();
  group.name = compact ? 'Folded standard' : 'The Bleeding Standard';
  const cloth = ribbons(group, compact, lite),
    fray = compact ? null : fringe(group, cloth),
    flow = pigment(group, cloth, compact);
  function update(time, wind = 0.45) {
    const w = Math.max(0, Math.min(1, wind));
    cloth.update(time, w);
    fray?.(time, w);
    flow(time, w);
  }
  update(0);
  return { group, update };
}
