import * as T from 'three';

const ink = '#1e1b17';
const red = '#8f1b14';
const clamp = (x) => Math.max(0, Math.min(x, 1));
export const ease = (x) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};

function makeRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(width, height) {
  const c =
    typeof OffscreenCanvas === 'function'
      ? new OffscreenCanvas(width, height)
      : document.createElement('canvas');
  c.width = width;
  c.height = height;
  return c;
}

// Smooth value-noise field for organic aging, pulp clouding, and ink absorption.
function noiseField(gw, gh, seed) {
  const rand = makeRand(seed);
  const g1 = new Float32Array(gw * gh);
  for (let i = 0; i < g1.length; i++) g1[i] = rand();
  const sample = (u, v) => {
    const fx = clamp(u) * (gw - 1);
    const fy = clamp(v) * (gh - 1);
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const x1 = Math.min(gw - 1, x0 + 1);
    const y1 = Math.min(gh - 1, y0 + 1);
    const tx = fx - x0;
    const ty = fy - y0;
    const sx = tx * tx * (3 - 2 * tx);
    const sy = ty * ty * (3 - 2 * ty);
    const a = g1[y0 * gw + x0];
    const b = g1[y0 * gw + x1];
    const c = g1[y1 * gw + x0];
    const d = g1[y1 * gw + x1];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
  return (u, v) =>
    sample(u, v) * 0.56 +
    sample((u * 2.13) % 1, (v * 2.17) % 1) * 0.29 +
    sample((u * 4.37) % 1, (v * 4.41) % 1) * 0.15;
}

function makeTex(canvas, srgb = true) {
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function bindOwnedDispose(mat, ownedTextures) {
  if (!ownedTextures.length) return mat;
  const orig = mat.dispose.bind(mat);
  let freed = false;
  mat.dispose = () => {
    if (!freed) {
      freed = true;
      for (const t of ownedTextures) t?.dispose();
    }
    orig();
  };
  return mat;
}

// Shared layered paper base: organic mottling, laid felt, fibers, oxidized edges, scuffs.
function paintPaperBase(g, bg, rg, w, h, opts, rand) {
  const {
    base,
    warmEdge,
    scuffLight,
    seed,
    cover = false,
    roughBase = 232,
    edgeWear = 1,
    fold = null,
    dogEar = null,
  } = opts;
  const fbm = noiseField(48, 36, seed + 17);

  // Albedo base
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);

  // Neutral bump & roughness bases
  if (bg) {
    bg.fillStyle = '#808080';
    bg.fillRect(0, 0, w, h);
  }
  if (rg) {
    const rb = Math.round(roughBase);
    rg.fillStyle = `rgb(${rb},${rb},${rb})`;
    rg.fillRect(0, 0, w, h);
  }

  // Broad warm-cool archival tone variation across the sheet
  const sweep = g.createLinearGradient(0, 0, w, h);
  sweep.addColorStop(0, cover ? 'rgba(92,50,14,0.13)' : 'rgba(116,74,26,0.08)');
  sweep.addColorStop(0.32, 'rgba(255,244,218,0.12)');
  sweep.addColorStop(0.68, 'rgba(92,56,16,0.04)');
  sweep.addColorStop(1, cover ? 'rgba(66,34,6,0.17)' : 'rgba(84,48,14,0.12)');
  g.fillStyle = sweep;
  g.fillRect(0, 0, w, h);

  // Low-res organic mottling & pulp clouding stamped smoothly
  const mw = 128;
  const mh = 96;
  const mc = makeCanvas(mw, mh);
  const mg = mc.getContext('2d');
  const mImg = mg.createImageData(mw, mh);
  const md = mImg.data;
  for (let y = 0; y < mh; y++) {
    const v = y / (mh - 1);
    for (let x = 0; x < mw; x++) {
      const u = x / (mw - 1);
      const n = fbm(u, v) - 0.5;
      const idx = (y * mw + x) * 4;
      // Warm umber clouding in valleys, pale cream highlight on crowns (subtle, natural aging)
      if (n < 0) {
        md[idx] = 92;
        md[idx + 1] = 56;
        md[idx + 2] = 20;
        md[idx + 3] = Math.min(34, Math.round(-n * (cover ? 58 : 38)));
      } else {
        md[idx] = 255;
        md[idx + 1] = 248;
        md[idx + 2] = 228;
        md[idx + 3] = Math.min(24, Math.round(n * 38));
      }
    }
  }
  mg.putImageData(mImg, 0, 0);
  g.drawImage(mc, 0, 0, w, h);

  // Subtle bump mottling (paper cockling / pulp undulation)
  if (bg) {
    const bc = makeCanvas(mw, mh);
    const bctx = bc.getContext('2d');
    const bImg = bctx.createImageData(mw, mh);
    const bd = bImg.data;
    for (let y = 0; y < mh; y++) {
      const v = y / (mh - 1);
      for (let x = 0; x < mw; x++) {
        const u = x / (mw - 1);
        const val = Math.round(128 + (fbm(u, v) - 0.5) * 34);
        const idx = (y * mw + x) * 4;
        bd[idx] = bd[idx + 1] = bd[idx + 2] = val;
        bd[idx + 3] = 255;
      }
    }
    bctx.putImageData(bImg, 0, 0);
    bg.drawImage(bc, 0, 0, w, h);
  }

  // Acid oxidation / edge yellowing around perimeter (stronger on exposed right & bottom)
  const edges = [
    [0, 0, 0, h * 0.14, 0.24],
    [0, h, 0, h * 0.84, 0.3],
    [0, 0, w * 0.11, 0, 0.22],
    [w, 0, w * 0.86, 0, 0.32],
  ];
  for (const [x0, y0, x1, y1, alpha] of edges) {
    const eg = g.createLinearGradient(x0, y0, x1, y1);
    eg.addColorStop(0, warmEdge.replace('ALPHA', (alpha * edgeWear).toFixed(3)));
    eg.addColorStop(0.45, warmEdge.replace('ALPHA', (alpha * 0.32 * edgeWear).toFixed(3)));
    eg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = eg;
    g.fillRect(0, 0, w, h);
  }

  // Faint clerk thumb/handling oil patina on right grip zone + slight burnished roughness
  const gx = w * 0.965;
  const gy = h * (0.44 + (rand() - 0.5) * 0.12);
  const gr = w * 0.13;
  const thumb = g.createRadialGradient(gx, gy, 0, gx, gy, gr);
  thumb.addColorStop(0, cover ? 'rgba(72,40,12,0.18)' : 'rgba(92,58,20,0.12)');
  thumb.addColorStop(0.55, cover ? 'rgba(72,40,12,0.06)' : 'rgba(92,58,20,0.04)');
  thumb.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = thumb;
  g.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);

  if (rg) {
    const rThumb = rg.createRadialGradient(gx, gy, 0, gx, gy, gr * 1.15);
    rThumb.addColorStop(0, 'rgba(182,182,182,0.65)');
    rThumb.addColorStop(1, 'rgba(182,182,182,0)');
    rg.fillStyle = rThumb;
    rg.fillRect(gx - gr * 1.2, gy - gr * 1.2, gr * 2.4, gr * 2.4);
  }

  // Subtle laid-paper horizontal wire lines & delicate felt texture
  g.save();
  for (let y = 0; y < h; y += cover ? 5 : 4) {
    const a = cover ? 0.022 : 0.017;
    g.fillStyle = y % 2 === 0 ? `rgba(82,48,14,${a})` : `rgba(255,248,228,${a * 1.1})`;
    g.fillRect(0, y, w, 1);
  }
  if (bg) {
    for (let y = 0; y < h; y += cover ? 5 : 4) {
      bg.fillStyle = y % 2 === 0 ? 'rgba(104,104,104,0.22)' : 'rgba(154,154,154,0.18)';
      bg.fillRect(0, y, w, 1);
    }
  }
  g.restore();

  // Organic curved cellulose & kraft paper fibers (albedo + bump)
  const fiberCount = Math.round((w * h) / (cover ? 420 : 540));
  g.lineCap = 'round';
  if (bg) bg.lineCap = 'round';
  for (let i = 0; i < fiberCount; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const len = (cover ? 3.5 : 2.5) + rand() * (cover ? 12 : 9);
    const ang = (rand() - 0.5) * Math.PI * 2;
    const curve = (rand() - 0.5) * 3.2;
    const ex = x + Math.cos(ang) * len;
    const ey = y + Math.sin(ang) * len;
    const cx = (x + ex) * 0.5 - Math.sin(ang) * curve;
    const cy = (y + ey) * 0.5 + Math.cos(ang) * curve;
    const dark = i % 3 !== 0;
    const lw = 0.45 + rand() * (cover ? 1.15 : 0.85);
    g.strokeStyle = dark
      ? cover
        ? `rgba(76,43,14,${(0.05 + rand() * 0.09).toFixed(3)})`
        : `rgba(92,58,24,${(0.04 + rand() * 0.065).toFixed(3)})`
      : `rgba(255,247,225,${(0.08 + rand() * 0.12).toFixed(3)})`;
    g.lineWidth = lw;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(cx, cy, ex, ey);
    g.stroke();

    if (bg && i % 2 === 0) {
      bg.strokeStyle = dark ? 'rgba(92,92,92,0.28)' : 'rgba(176,176,176,0.28)';
      bg.lineWidth = lw;
      bg.beginPath();
      bg.moveTo(x, y);
      bg.quadraticCurveTo(cx, cy, ex, ey);
      bg.stroke();
    }
  }

  // Sparse, authentic archival foxing specks (muted warm rust, restrained)
  const specks = cover ? 34 : 26;
  for (let i = 0; i < specks; i++) {
    const sx = rand() * w;
    const sy = rand() * h;
    // Concentrate subtly near margins rather than center headline
    const edgeBias = Math.min(sx / w, 1 - sx / w, sy / h, 1 - sy / h);
    if (edgeBias > 0.16 && rand() > 0.3) continue;
    const sr = 0.8 + rand() * 2.6;
    const fg = g.createRadialGradient(sx, sy, 0, sx, sy, sr * 2.2);
    fg.addColorStop(0, `rgba(118,62,20,${(0.14 + rand() * 0.16).toFixed(3)})`);
    fg.addColorStop(1, 'rgba(118,62,20,0)');
    g.fillStyle = fg;
    g.beginPath();
    g.arc(sx, sy, sr * 2.2, 0, Math.PI * 2);
    g.fill();
  }

  // Physical fold crease shading + bump + burnished ridge (soft, organic, fiber-broken)
  if (fold) {
    const yL = fold.v * h;
    const yR = (fold.v + fold.tilt) * h;
    const drawCrease = (ctx, color, offset, width, blur = 0) => {
      ctx.save();
      if (blur) {
        ctx.shadowColor = color;
        ctx.shadowBlur = blur;
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(0, yL + offset);
      ctx.lineTo(w, yR + offset);
      ctx.stroke();
      ctx.restore();
    };
    // Soft upper light catch on crease crown, diffused warm shadow in valley
    drawCrease(g, 'rgba(255,249,232,0.18)', -1.8, 2.2, 3);
    drawCrease(g, 'rgba(72,42,14,0.11)', 1.5, 2.4, 4);
    drawCrease(g, 'rgba(54,30,10,0.045)', 4.5, 6.0, 5);
    // Fine fiber rub breaks along crease ridge
    for (let i = 0; i < 110; i++) {
      const t = rand();
      const fx = t * w;
      const fy = yL + (yR - yL) * t + (rand() - 0.5) * 4.5;
      g.fillStyle = i % 2 ? 'rgba(255,248,230,0.16)' : 'rgba(84,48,16,0.09)';
      g.fillRect(fx, fy, 1.5 + rand() * 7.5, 0.9 + rand() * 0.7);
    }
    if (bg) {
      drawCrease(bg, 'rgba(208,208,208,0.46)', -1.8, 3.6, 2);
      drawCrease(bg, 'rgba(52,52,52,0.44)', 1.8, 3.6, 2);
    }
    if (rg) {
      drawCrease(rg, 'rgba(196,196,196,0.42)', 0, 7.0, 2);
    }
  }

  // Subtle corner dog-ear crease
  if (dogEar) {
    const { corner, size } = dogEar;
    const sz = size * Math.min(w, h);
    let x1, y1, x2, y2;
    if (corner === 'bl') {
      x1 = 0;
      y1 = h - sz;
      x2 = sz * 1.08;
      y2 = h;
    } else if (corner === 'br') {
      x1 = w - sz * 1.08;
      y1 = h;
      x2 = w;
      y2 = h - sz;
    } else {
      x1 = 0;
      y1 = sz;
      x2 = sz * 1.08;
      y2 = 0;
    }
    const drawDiag = (ctx, col, dx, dy, lw) => {
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(x1 + dx, y1 + dy);
      ctx.lineTo(x2 + dx, y2 + dy);
      ctx.stroke();
      ctx.restore();
    };
    drawDiag(g, 'rgba(255,247,226,0.28)', -1.5, -1.5, 2.8);
    drawDiag(g, 'rgba(66,38,12,0.22)', 1.5, 1.5, 3.2);
    if (bg) {
      drawDiag(bg, 'rgba(225,225,225,0.6)', -1.5, -1.5, 3.6);
      drawDiag(bg, 'rgba(46,46,46,0.58)', 1.8, 1.8, 3.6);
    }
  }

  // Scuffed, fibrous worn perimeter edges & blunted corners
  const scuffCount = Math.round(280 * edgeWear);
  for (let i = 0; i < scuffCount; i++) {
    const side = i % 4;
    const t = rand();
    const depth = (0.4 + rand() * 8.5) * (w / 1152);
    const len = (3 + rand() * 20) * (w / 1152);
    let x, y, rw, rh;
    if (side === 0) {
      x = t * w;
      y = depth * 0.5;
      rw = len;
      rh = 1.4 + rand() * 2.2;
    } else if (side === 1) {
      x = w - depth;
      y = t * h;
      rw = 1.4 + rand() * 2.4;
      rh = len;
    } else if (side === 2) {
      x = t * w;
      y = h - depth;
      rw = len;
      rh = 1.4 + rand() * 2.2;
    } else {
      x = depth * 0.5;
      y = t * h;
      rw = 1.4 + rand() * 2.2;
      rh = len;
    }
    const pale = rand() > 0.42;
    g.fillStyle = pale
      ? scuffLight.replace('ALPHA', (0.12 + rand() * 0.24).toFixed(3))
      : `rgba(62,34,10,${(0.08 + rand() * 0.16).toFixed(3)})`;
    g.fillRect(x, y, rw, rh);
    if (bg) {
      bg.fillStyle = pale ? 'rgba(182,182,182,0.34)' : 'rgba(72,72,72,0.32)';
      bg.fillRect(x, y, rw, rh);
    }
  }
  // Thin darkened worn edge hairline around all 4 sides
  g.save();
  g.strokeStyle = cover ? 'rgba(70,38,10,0.28)' : 'rgba(94,60,22,0.22)';
  g.lineWidth = 4 * (w / 1152);
  g.strokeRect(1, 1, w - 2, h - 2);
  g.restore();

  // Softly worn darkened corner scuffing
  for (const [cx, cy] of [
    [0, 0],
    [w, 0],
    [0, h],
    [w, h],
  ]) {
    const cr = 34 * (w / 1152);
    const cg = g.createRadialGradient(cx, cy, 0, cx, cy, cr);
    cg.addColorStop(0, cover ? 'rgba(72,38,10,0.28)' : 'rgba(96,62,22,0.20)');
    cg.addColorStop(0.5, scuffLight.replace('ALPHA', '0.12'));
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = cg;
    g.fillRect(cx - cr, cy - cr, cr * 2, cr * 2);
  }
}

// Fine micro-tooth pass applied at the end so ink and paper live in the same grain.
function finishGrain(g, bg, w, h, seed, amount = 11, bumpAmt = 14) {
  const rand = makeRand(seed);
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() + rand() - 1) * amount;
    d[i] = clamp((d[i] + n) / 255) * 255;
    d[i + 1] = clamp((d[i + 1] + n * 0.96) / 255) * 255;
    d[i + 2] = clamp((d[i + 2] + n * 0.88) / 255) * 255;
  }
  g.putImageData(img, 0, 0);

  if (bg) {
    const bimg = bg.getImageData(0, 0, w, h);
    const bd = bimg.data;
    for (let i = 0; i < bd.length; i += 4) {
      const v = clamp((bd[i] + (rand() + rand() - 1) * bumpAmt) / 255) * 255;
      bd[i] = bd[i + 1] = bd[i + 2] = v;
    }
    bg.putImageData(bimg, 0, 0);
  }
}

// Letterpress / ink-bleed text helper: capillary fiber halo + crisp legible core.
function drawInkText(g, bg, rg, text, x, y, maxW, opts = {}) {
  const {
    color = ink,
    bleed = 'rgba(34,26,18,0.14)',
    bleedR = 1.0,
    typewriter = false,
    deboss = 0,
    rand = null,
  } = opts;

  g.save();
  if (!typewriter) {
    // Soft capillary ink bleed into paper fibers
    g.fillStyle = bleed;
    for (const [dx, dy] of [
      [-bleedR, 0],
      [bleedR, 0],
      [0, -bleedR * 0.85],
      [0, bleedR * 0.85],
      [bleedR * 0.65, bleedR * 0.65],
    ]) {
      if (maxW) g.fillText(text, x + dx, y + dy, maxW);
      else g.fillText(text, x + dx, y + dy);
    }
    g.fillStyle = color;
    if (maxW) g.fillText(text, x, y, maxW);
    else g.fillText(text, x, y);
  } else {
    // Character-by-character typewriter ribbon strike with subtle ink variation
    let cx = x;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const adv = g.measureText(ch).width;
      if (ch !== ' ') {
        const jx = rand ? (rand() - 0.5) * 0.35 : 0;
        const jy = rand ? (rand() - 0.5) * 0.65 : 0;
        const strike = rand ? 0.84 + rand() * 0.16 : 0.94;
        g.globalAlpha = strike * 0.24;
        g.fillStyle = bleed;
        g.fillText(ch, cx + jx - 0.75, y + jy);
        g.fillText(ch, cx + jx + 0.75, y + jy + 0.45);
        g.globalAlpha = strike;
        g.fillStyle = color;
        g.fillText(ch, cx + jx, y + jy);
        // Subtle ribbon double-bite on occasional heavy key strike
        if (rand && rand() > 0.74) {
          g.globalAlpha = 0.28;
          g.fillText(ch, cx + jx + 0.45, y + jy + 0.2);
        }
      }
      cx += adv;
    }
  }
  g.restore();

  if (bg && deboss > 0) {
    bg.save();
    bg.font = g.font;
    bg.textAlign = g.textAlign;
    bg.fillStyle = `rgba(74,74,74,${deboss.toFixed(2)})`;
    if (maxW) bg.fillText(text, x, y, maxW);
    else bg.fillText(text, x, y);
    bg.restore();
  }
  if (rg) {
    rg.save();
    rg.font = g.font;
    rg.textAlign = g.textAlign;
    rg.fillStyle = 'rgba(166,166,166,0.55)';
    if (maxW) rg.fillText(text, x, y, maxW);
    else rg.fillText(text, x, y);
    rg.restore();
  }
}

// Hand-drawn broad chisel-tip felt marker redaction bar with ink pooling, nib taper & bleed.
function drawRedaction(g, rg, x, y, w, h, rand) {
  g.save();
  // Soft warm capillary bleed halo around marker edges
  g.shadowColor = 'rgba(26,20,14,0.26)';
  g.shadowBlur = 2.6;
  g.fillStyle = 'rgba(24,20,16,0.22)';
  g.fillRect(x - 0.8, y - 0.8, w + 1.6, h + 1.6);
  g.shadowBlur = 0;

  // Layered uneven chisel-marker passes with slight organic bevelled stroke ends
  const passes = 3;
  for (let p = 0; p < passes; p++) {
    const ox = (rand() - 0.5) * 2.8;
    const oy = (rand() - 0.5) * 1.5;
    const pw = w + (rand() - 0.5) * 3.6;
    const ph = h * (0.84 + rand() * 0.17);
    const bevelL = 1.6 + rand() * 2.2;
    const bevelR = 1.6 + rand() * 2.4;
    const tilt = (rand() - 0.5) * 1.8;
    g.fillStyle = p === 0 ? '#1c1814' : 'rgba(24,20,16,0.74)';
    g.beginPath();
    g.moveTo(x + ox + bevelL, y + oy);
    g.lineTo(x + ox + pw, y + oy + tilt);
    g.lineTo(x + ox + pw - bevelR, y + oy + ph + tilt);
    g.lineTo(x + ox, y + oy + ph);
    g.closePath();
    g.fill();
  }
  // Ink pooling at stroke start and lift ends + subtle nib streaks
  g.fillStyle = 'rgba(10,8,6,0.42)';
  g.fillRect(x + 0.5, y, Math.min(11, w * 0.11), h);
  g.fillRect(x + w - Math.min(13, w * 0.13), y, Math.min(13, w * 0.13), h);
  for (let s = 0; s < 3; s++) {
    const sy = y + (0.2 + s * 0.28) * h;
    g.fillStyle = 'rgba(8,6,4,0.24)';
    g.fillRect(x + 2, sy, w - 4, 1.3);
  }

  // Microscopic paper-tooth fibers showing subtly through marker ink
  for (let i = 0; i < Math.round(w * 0.34); i++) {
    const fx = x + rand() * w;
    const fy = y + rand() * h;
    g.fillStyle = `rgba(216,194,154,${(0.055 + rand() * 0.085).toFixed(3)})`;
    g.fillRect(fx, fy, 1.2 + rand() * 3.6, 0.7 + rand() * 0.9);
  }
  g.restore();

  if (rg) {
    rg.save();
    rg.fillStyle = 'rgba(156,156,156,0.72)';
    rg.fillRect(x, y, w, h);
    rg.restore();
  }
}

// Authentic hand-inked vintage rubber stamp: rim pooling, uneven pressure, ink bleed, micro-skips.
function drawStamp(g, bg, rg, label, x, y, w, r, rand, paperTone) {
  const h = 99;
  g.save();
  g.translate(x, y);
  g.rotate(r);

  // Subtle off-screen stamp layer so ink-skips only punch the stamp, never painting blotches on paper
  const pad = 18;
  const sc = makeCanvas(Math.ceil(w + pad * 2), Math.ceil(h + pad * 2));
  const sg = sc.getContext('2d');
  sg.translate(pad, pad);

  // Capillary ink bleed spread
  sg.strokeStyle = 'rgba(138,24,17,0.22)';
  sg.fillStyle = 'rgba(138,24,17,0.22)';
  sg.lineJoin = 'round';
  sg.lineWidth = 10;
  sg.strokeRect(0, 0, w, h);
  sg.font = '900 66px monospace';
  sg.textAlign = 'center';
  sg.fillText(label, w / 2 - 1.1, 72.5, w - 43);
  sg.fillText(label, w / 2 + 1.1, 73.5, w - 43);

  // Whisper-faint rubber rock double-kiss ghost
  sg.strokeStyle = 'rgba(142,26,18,0.14)';
  sg.fillStyle = 'rgba(142,26,18,0.14)';
  sg.lineWidth = 5;
  sg.strokeRect(1.8, 1.4, w, h);
  sg.fillText(label, w / 2 + 1.8, 74.2, w - 43);

  // Main stamp body with hand-pressure gradient (heavier left-bottom, slightly drier right-top)
  const press = sg.createLinearGradient(0, h, w, 0);
  press.addColorStop(0, '#861610');
  press.addColorStop(0.52, '#961e16');
  press.addColorStop(1, '#a52b20');
  sg.strokeStyle = press;
  sg.fillStyle = press;
  sg.lineWidth = 7.2;
  sg.strokeRect(0, 0, w, h);
  sg.lineWidth = 2.2;
  sg.strokeRect(8.5, 8.5, w - 17, h - 17);
  sg.fillText(label, w / 2, 73, w - 43);

  // Subtle rim-squeeze pooling on outer border & glyphs
  sg.strokeStyle = 'rgba(104,13,9,0.45)';
  sg.lineWidth = 1.4;
  sg.strokeRect(-2.8, -2.8, w + 5.6, h + 5.6);
  sg.strokeRect(3.0, 3.0, w - 6, h - 6);

  // Paper-grain ink skips via destination-out so underlying aged paper fibers show cleanly through
  sg.globalCompositeOperation = 'destination-out';
  const fbm = noiseField(28, 12, Math.round(rand() * 99999) + 31);
  for (let i = 0; i < 1650; i++) {
    const px = rand() * w;
    const py = rand() * h;
    const dry = fbm(px / w, py / h);
    if (dry < 0.42 && rand() > 0.35) continue;
    const skipA = 0.14 + Math.max(0, dry - 0.34) * 0.72 * rand();
    sg.fillStyle = `rgba(0,0,0,${Math.min(0.68, skipA).toFixed(3)})`;
    sg.fillRect(px, py, 0.8 + rand() * 3.8, 0.7 + rand() * 1.9);
  }
  // Tiny organic rubber edge wear nicks
  for (let i = 0; i < 42; i++) {
    const px = rand() * w;
    const py = rand() > 0.5 ? (rand() - 0.5) * 8 : h + (rand() - 0.5) * 8;
    sg.fillStyle = `rgba(0,0,0,${(0.25 + rand() * 0.45).toFixed(3)})`;
    sg.fillRect(px, py, 1.5 + rand() * 4.5, 1.5 + rand() * 3.2);
  }

  // Slight multiply feel onto paper stock
  g.globalAlpha = 0.94;
  g.drawImage(sc, -pad, -pad);
  g.restore();

  // Subtle stamp impression in bump + slightly lower roughness on dried stamp ink
  if (bg) {
    bg.save();
    bg.translate(x, y);
    bg.rotate(r);
    bg.strokeStyle = 'rgba(102,102,102,0.35)';
    bg.lineWidth = 7;
    bg.strokeRect(0, 0, w, h);
    bg.restore();
  }
  if (rg) {
    rg.save();
    rg.translate(x, y);
    rg.rotate(r);
    rg.strokeStyle = 'rgba(176,176,176,0.5)';
    rg.fillStyle = 'rgba(176,176,176,0.45)';
    rg.lineWidth = 8;
    rg.strokeRect(0, 0, w, h);
    rg.font = '900 66px monospace';
    rg.textAlign = 'center';
    rg.fillText(label, w / 2, 73, w - 43);
    rg.restore();
  }
  void paperTone;
}

// Draw curved text along a circle arc (top or bottom half).
function drawArcText(ctx, text, cx, cy, radius, startAngle, endAngle, bottom = false) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const chars = [...text];
  const step = chars.length > 1 ? (endAngle - startAngle) / (chars.length - 1) : 0;
  for (let i = 0; i < chars.length; i++) {
    const a = startAngle + step * i;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
    ctx.rotate(bottom ? a - Math.PI / 2 : a + Math.PI / 2);
    ctx.fillText(chars[i], 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

// Small authentic blind-embossed archival notary seal (albedo micro-shading + bump relief + burnished roughness).
// Uses ONLY existing verified archival labels: OFFICE OF PUBLIC RECORDS / ARCHIVE · NO. 017 / 017.
function drawEmbossedSeal(g, bg, rg, cx, cy, R, cover, angle = -0.14) {
  const paintDie = (ctx, strokeCol, fillCol, dx, dy, weight = 1) => {
    ctx.save();
    ctx.translate(cx + dx, cy + dy);
    ctx.rotate(angle);
    ctx.strokeStyle = strokeCol;
    ctx.fillStyle = fillCol;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Outer serrated notary starburst rim (44 fine scalloped teeth)
    const teeth = 44;
    ctx.beginPath();
    for (let i = 0; i <= teeth * 2; i++) {
      const a = (i * Math.PI) / teeth;
      const rad = i % 2 === 0 ? R : R * 0.942;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.lineWidth = 1.95 * weight;
    ctx.stroke();

    // Twin pressed concentric rings
    ctx.lineWidth = 1.6 * weight;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.88, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 1.2 * weight;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.53, 0, Math.PI * 2);
    ctx.stroke();

    // Fine beaded ring inside outer border
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * R * 0.835, Math.sin(a) * R * 0.835, 0.72 * weight, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp curved engraved ring lettering
    ctx.font = `bold ${(R * 0.165).toFixed(1)}px monospace`;
    drawArcText(ctx, 'OFFICE OF PUBLIC RECORDS', 0, 0, R * 0.695, -Math.PI * 0.9, -Math.PI * 0.1, false);
    drawArcText(ctx, 'ARCHIVE · NO. 017', 0, 0, R * 0.705, Math.PI * 0.82, Math.PI * 0.18, true);

    // Side diamond pips at 9 and 3 o'clock
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(s * R * 0.7, 0, 1.55 * weight, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center archival number emblem '017' flanked by fine rules
    ctx.font = `bold ${(R * 0.35).toFixed(1)}px Georgia,serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('017', 0, R * 0.02);

    ctx.lineWidth = 1.15 * weight;
    for (const sy of [-R * 0.24, R * 0.24]) {
      ctx.beginPath();
      ctx.moveTo(-R * 0.27, sy);
      ctx.lineTo(R * 0.27, sy);
      ctx.stroke();
    }
    // Tiny central pips above and below rules
    for (const sy of [-R * 0.36, R * 0.36]) {
      ctx.beginPath();
      ctx.arc(0, sy, 1.5 * weight, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  // Subtle recessed circular crush tone in paper albedo
  g.save();
  const disc = g.createRadialGradient(cx - R * 0.15, cy - R * 0.15, R * 0.1, cx, cy, R * 1.06);
  disc.addColorStop(0, cover ? 'rgba(255,244,218,0.10)' : 'rgba(255,251,238,0.12)');
  disc.addColorStop(0.86, cover ? 'rgba(92,56,18,0.06)' : 'rgba(112,76,30,0.05)');
  disc.addColorStop(0.96, cover ? 'rgba(62,34,10,0.13)' : 'rgba(84,52,18,0.10)');
  disc.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = disc;
  g.beginPath();
  g.arc(cx, cy, R * 1.06, 0, Math.PI * 2);
  g.fill();
  g.restore();

  // Directional blind-emboss bevel shading in albedo (key light from upper-left)
  const shadowCol = cover ? 'rgba(62,34,9,0.48)' : 'rgba(90,58,22,0.38)';
  const lightCol = cover ? 'rgba(255,247,224,0.56)' : 'rgba(255,253,244,0.72)';
  const midCol = cover ? 'rgba(92,58,20,0.22)' : 'rgba(122,88,42,0.18)';
  paintDie(g, shadowCol, shadowCol, 1.7, 1.8, 1.05);
  paintDie(g, lightCol, lightCol, -1.4, -1.4, 1.0);
  paintDie(g, midCol, midCol, 0, 0, 0.85);

  // High-contrast physical bump relief so live 3D light shifts across the pressed paper ridges
  if (bg) {
    bg.save();
    bg.strokeStyle = 'rgba(54,54,54,0.65)';
    bg.lineWidth = 4.2;
    bg.beginPath();
    bg.arc(cx, cy, R * 1.02, 0, Math.PI * 2);
    bg.stroke();
    bg.restore();
    paintDie(bg, 'rgba(38,38,38,0.75)', 'rgba(38,38,38,0.75)', 1.2, 1.2, 1.15);
    paintDie(bg, 'rgba(246,246,246,0.96)', 'rgba(246,246,246,0.96)', 0, 0, 1.05);
  }

  // Burnished compressed-paper sheen on raised embossed ridges in roughnessMap
  if (rg) {
    paintDie(rg, 'rgba(164,164,164,0.85)', 'rgba(164,164,164,0.85)', 0, 0, 1.15);
  }
}

// Build synchronized PBR textures (map, bumpMap, roughnessMap) for one document sheet.
function documentTextures(kind, id, headline, geomOpts) {
  const cover = kind === 'case' || kind === 'dossier';
  const memo = kind === 'memo';
  const W = 1408;
  const H = 1056;
  const scale = W / 1152; // Exact 1.2222x upscale from canonical 1152x864 layout coordinates
  const seed = 211 + id * 73 + (cover ? 31 : memo ? 97 : 13);
  const rand = makeRand(seed);

  const c = makeCanvas(W, H);
  const g = c.getContext('2d', { willReadFrequently: true });
  const bc = makeCanvas(W, H);
  const bg = bc.getContext('2d', { willReadFrequently: true });
  const rc = makeCanvas(W, H);
  const rg = rc.getContext('2d');

  paintPaperBase(
    g,
    bg,
    rg,
    W,
    H,
    {
      base: cover ? '#cea970' : memo ? '#f4e7cb' : '#f2e3c3',
      warmEdge: cover ? 'rgba(98,55,15,ALPHA)' : 'rgba(128,84,32,ALPHA)',
      scuffLight: cover ? 'rgba(235,209,162,ALPHA)' : 'rgba(255,249,233,ALPHA)',
      seed,
      cover,
      roughBase: cover ? 236 : 230,
      edgeWear: cover ? 1.18 : 0.92,
      fold: geomOpts.fold,
      dogEar: geomOpts.dogEar,
    },
    rand,
  );

  // Subtle archival staple/pinhole ghosts near upper-left margin on student records
  if (!cover && !memo) {
    g.save();
    for (const [px, py] of [
      [42 * scale, 48 * scale],
      [56 * scale, 42 * scale],
    ]) {
      g.fillStyle = 'rgba(48,28,12,0.42)';
      g.beginPath();
      g.arc(px, py, 1.6, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(130,72,28,0.20)';
      g.lineWidth = 1.2;
      g.beginPath();
      g.arc(px, py, 4.2, 0, Math.PI * 2);
      g.stroke();
    }
    g.restore();
  }

  // Paint all typography, rules, redactions, stamps, barcode, seal in canonical 1152x864 space
  g.save();
  g.scale(scale, scale);
  bg.save();
  bg.scale(scale, scale);
  rg.save();
  rg.scale(scale, scale);

  // Header strip
  g.font = 'bold 23px monospace';
  drawInkText(
    g,
    bg,
    rg,
    cover ? 'OFFICE OF PUBLIC RECORDS' : 'THE IRONIC INEPTOCRACY     /     FIELD RECORD',
    68,
    78,
    null,
    { color: '#211d18', typewriter: true, rand },
  );
  drawInkText(g, bg, rg, 'NO. 017  /  0' + (id + 1), 842, 78, null, {
    color: '#211d18',
    typewriter: true,
    rand,
  });

  // Top rules with slight capillary ink bleed and uneven press weight
  g.fillStyle = 'rgba(32,26,18,0.16)';
  g.fillRect(67, 101, 1018, 7);
  g.fillStyle = ink;
  g.fillRect(68, 102, 1016, 4.8);
  g.fillRect(68, 115, 1016, 1.2);
  bg.fillStyle = 'rgba(92,92,92,0.45)';
  bg.fillRect(68, 102, 1016, 5);

  // Red classification / record eyebrow
  g.font = 'bold 24px monospace';
  drawInkText(
    g,
    bg,
    rg,
    cover ? 'RESTRICTED CIRCULATION' : memo ? 'CORRESPONDENCE' : 'SUBJECT RECORD',
    70,
    189,
    null,
    {
      color: red,
      bleed: 'rgba(143,27,20,0.17)',
      typewriter: true,
      rand,
    },
  );

  // Primary deterministic Georgia serif title
  g.font = 'bold 84px Georgia,serif';
  const lines = memo
    ? (headline || 'Public Archive')
        .split(' ')
        .reduce(
          (a, word) => {
            if (a[a.length - 1].length + word.length > 18) a.push(word);
            else a[a.length - 1] += ' ' + word;
            return a;
          },
          [''],
        )
        .map((s) => s.trim())
        .slice(0, 3)
    : cover
      ? id === 2
        ? ['Garnier', 'Dossier']
        : ['Case File', 'Nº 017']
      : [
          ['Darnell', 'Covington'],
          ['Javon', 'Whitfield'],
        ][id];

  lines.forEach((line, i) => {
    drawInkText(g, bg, rg, line, 65, 285 + i * 86, memo ? 1000 : 640, {
      color: '#1b1814',
      bleed: 'rgba(32,24,16,0.15)',
      bleedR: 1.15,
      deboss: 0.42,
    });
  });

  // Subtitle
  g.font = 'bold 23px monospace';
  drawInkText(
    g,
    bg,
    rg,
    memo
      ? 'THE IRONIC INEPTOCRACY'
      : cover
        ? 'THE IRONIC INEPTOCRACY'
        : id === 0
          ? 'EAST ATLANTA    /    SAT 1600'
          : 'ROSEDALE    /    QUARTERBACK',
    70,
    lines.length === 3 ? 496 : 436,
    null,
    { color: '#211d18', typewriter: true, rand },
  );

  if (!memo) {
    // Realistic hand-stroked redaction bars + COPY 01
    drawRedaction(g, rg, 69, 483, 430, 22, rand);
    drawRedaction(g, rg, 514, 483, 83, 22, rand);
    drawRedaction(g, rg, 69, 525, 255, 21, rand);
    drawRedaction(g, rg, 339, 525, 125, 21, rand);
    g.font = '20px monospace';
    drawInkText(g, bg, rg, 'COPY 01', 478, 543, null, {
      color: '#25211b',
      typewriter: true,
      rand,
    });
    drawStamp(g, bg, rg, cover ? 'CLASSIFIED' : 'ON FILE', 79, 634, 474, -0.104, rand, cover ? '#cea970' : '#f2e3c3');
  } else {
    // Redacted correspondence blocks: crisp typed lines + one bold redaction strip on row 3
    for (let i = 0; i < 7; i++) {
      for (let x = 70; x < 840; ) {
        const segW = 24 + rand() * 102;
        if (i === 3) {
          drawRedaction(g, rg, x, 541 + i * 27 - 2, segW, 18, rand);
        } else {
          g.fillStyle = 'rgba(30,26,20,0.14)';
          g.fillRect(x - 0.8, 541 + i * 27 - 0.7, segW + 1.6, 7.2);
          g.fillStyle = `rgba(30,26,21,${(0.76 + rand() * 0.2).toFixed(2)})`;
          g.fillRect(x, 541 + i * 27, segW, 5.6);
        }
        x += segW + 16;
      }
    }
    drawStamp(g, bg, rg, 'FILED', 759, 664, 290, -0.22, rand, '#f4e7cb');
  }

  // Small authentic blind-embossed archival seal in verified open pocket (zero text/photo/fold overlap)
  if (!memo) {
    drawEmbossedSeal(g, bg, rg, 654, 695, 50, cover, -0.14 + id * 0.06);
  } else {
    drawEmbossedSeal(g, bg, rg, 956, 524, 50, false, -0.11);
  }

  // Footer rule, caption, and slightly ink-bled archival barcode
  g.fillStyle = 'rgba(32,26,18,0.14)';
  g.fillRect(68, 753.2, 1016, 3.6);
  g.fillStyle = ink;
  g.fillRect(68, 754, 1016, 2);
  g.font = '19px monospace';
  drawInkText(g, bg, rg, 'ARCHIVE   /   SUBJECT TO REVIEW', 70, 806, null, {
    color: '#25211a',
    typewriter: true,
    rand,
  });
  for (let x = 810; x < 1080; ) {
    const bw = 1 + rand() * 5.8;
    g.fillStyle = 'rgba(30,25,18,0.16)';
    g.fillRect(x - 0.5, 771.5, bw + 1, 43);
    g.fillStyle = '#1f1b16';
    g.fillRect(x, 772, bw, 42);
    x += bw + 1.2 + rand() * 4.6;
  }

  // Heavy manila folder bottom expansion score grooves (3 crisp pressed ribs)
  if (cover) {
    for (const y of [827, 837, 847]) {
      g.fillStyle = 'rgba(54,30,6,0.34)';
      g.fillRect(0, y, 1152, 2.8);
      g.fillStyle = 'rgba(255,244,212,0.36)';
      g.fillRect(0, y + 2.8, 1152, 2.0);
      bg.fillStyle = 'rgba(40,40,40,0.82)';
      bg.fillRect(0, y, 1152, 2.8);
      bg.fillStyle = 'rgba(222,222,222,0.72)';
      bg.fillRect(0, y + 2.8, 1152, 2.2);
    }
  }

  // Smooth Gaussian AO contact shadow directly beneath the clipped photograph + paperclip pinch dent
  if (!memo) {
    g.save();
    const px = (1.27 / 4.96 + 0.5) * 1152;
    const py = (0.5 - 0.23 / 3.72) * 864;
    const pw = (1.72 / 4.96) * 1152;
    const ph = (2.36 / 3.72) * 864;
    g.translate(px, py);
    g.rotate(0.104);
    g.shadowColor = 'rgba(26,15,4,0.42)';
    g.shadowBlur = 22;
    g.shadowOffsetX = 9;
    g.shadowOffsetY = 11;
    g.fillStyle = 'rgba(32,18,5,0.22)';
    g.fillRect(-pw / 2 + 2, -ph / 2 + 2, pw - 4, ph - 4);
    g.restore();

    // Subtle paperclip pinch shadow & dent at top edge around x=1.0 -> canvas x≈809
    const clipX = (1.0 / 4.96 + 0.5) * 1152 + 26;
    const pinch = g.createRadialGradient(clipX, 18, 2, clipX, 18, 34);
    pinch.addColorStop(0, 'rgba(48,26,8,0.28)');
    pinch.addColorStop(1, 'rgba(48,26,8,0)');
    g.fillStyle = pinch;
    g.fillRect(clipX - 36, 0, 72, 54);
    bg.fillStyle = 'rgba(64,64,64,0.45)';
    bg.fillRect(clipX - 18, 0, 36, 26);
  }

  g.restore();
  bg.restore();
  rg.restore();

  finishGrain(g, bg, W, H, seed + 503, cover ? 10 : 8.5, 13);

  const map = makeTex(c, true);
  const bumpMap = makeTex(bc, false);
  const roughnessMap = makeTex(rc, false);
  return { map, bumpMap, roughnessMap };
}

// Aged paper underside for turning leaves (warm stock with whisper-faint reverse ink show-through).
function backSheetMaterial(cover, seed) {
  const W = 512;
  const H = 384;
  const rand = makeRand(seed);
  const c = makeCanvas(W, H);
  const g = c.getContext('2d', { willReadFrequently: true });
  paintPaperBase(
    g,
    null,
    null,
    W,
    H,
    {
      base: cover ? '#c59e66' : '#ecdcba',
      warmEdge: cover ? 'rgba(84,46,12,ALPHA)' : 'rgba(116,74,26,ALPHA)',
      scuffLight: cover ? 'rgba(228,198,148,ALPHA)' : 'rgba(255,248,228,ALPHA)',
      seed,
      cover,
      edgeWear: 1.0,
    },
    rand,
  );
  // Whisper-faint ghost of ink soaking through reverse of thin student paper
  if (!cover) {
    g.fillStyle = 'rgba(42,32,20,0.032)';
    g.fillRect(34, 42, 444, 3);
    g.fillRect(190, 96, 240, 28);
    g.fillRect(190, 132, 210, 26);
    g.fillRect(215, 206, 175, 11);
    g.fillStyle = 'rgba(143,27,20,0.03)';
    g.fillRect(230, 268, 210, 42);
  }
  finishGrain(g, null, W, H, seed + 91, 9, 0);
  const map = makeTex(c, true);
  return new T.MeshStandardMaterial({
    map,
    roughness: cover ? 0.94 : 0.91,
    metalness: 0.0,
  });
}

// Varied archival filler stock textures for the lower folder stack weight.
function fillerStockMaterial(variant) {
  const presets = [
    { base: '#e5caa0', edge: 'rgba(104,64,20,ALPHA)', scuff: 'rgba(250,236,204,ALPHA)', rule: 'rgba(48,34,18,0.22)' },
    { base: '#edd9b3', edge: 'rgba(118,76,26,ALPHA)', scuff: 'rgba(255,246,222,ALPHA)', rule: 'rgba(54,42,24,0.16)' },
    { base: '#dbc093', edge: 'rgba(92,54,14,ALPHA)', scuff: 'rgba(242,222,184,ALPHA)', rule: 'rgba(44,28,14,0.24)' },
  ];
  const p = presets[variant % presets.length];
  const W = 512;
  const H = 384;
  const seed = 601 + variant * 43;
  const rand = makeRand(seed);
  const c = makeCanvas(W, H);
  const g = c.getContext('2d', { willReadFrequently: true });
  paintPaperBase(
    g,
    null,
    null,
    W,
    H,
    {
      base: p.base,
      warmEdge: p.edge,
      scuffLight: p.scuff,
      seed,
      cover: variant === 2,
      edgeWear: 1.25,
    },
    rand,
  );
  g.fillStyle = p.rule;
  g.fillRect(16, 22, 480, 1.5);
  g.fillRect(16, 29, 480, 2);
  finishGrain(g, null, W, H, seed + 19, 10, 0);
  const map = makeTex(c, true);
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.93,
    metalness: 0,
    side: T.DoubleSide,
  });
}

// Preserves exact photo URLs, crop, subject expressions, and captions while adding darkroom patina & satin emulsion PBR.
async function photoMaterials(id) {
  const file = ['darnell', 'javon', 'garnier'][id];
  const r = await fetch('/images/cast/char-' + file + '.webp', { credentials: 'omit' });
  if (!r.ok) throw Error('Photo unavailable');
  const image = await createImageBitmap(await r.blob());

  const W = 600;
  const H = 824;
  const sc = W / 440;
  const seed = 821 + id * 37;
  const rand = makeRand(seed);

  const c = makeCanvas(W, H);
  const g = c.getContext('2d', { willReadFrequently: true });
  const bc = makeCanvas(W, H);
  const bg = bc.getContext('2d', { willReadFrequently: true });
  const rc = makeCanvas(W, H);
  const rg = rc.getContext('2d');

  // Aged heavyweight baryta photographic paper border
  paintPaperBase(
    g,
    bg,
    rg,
    W,
    H,
    {
      base: '#f8f0dc',
      warmEdge: 'rgba(122,82,34,ALPHA)',
      scuffLight: 'rgba(255,252,242,ALPHA)',
      seed,
      cover: false,
      roughBase: 208,
      edgeWear: 0.88,
    },
    rand,
  );

  // Exact preserved portrait frame proportions & top-anchored centered crop
  const pad = Math.round(22 * sc);
  const pw = Math.round(396 * sc);
  const ph = Math.round(518 * sc);
  const scale = Math.max(pw / image.width, ph / image.height);

  g.save();
  g.beginPath();
  g.rect(pad, pad, pw, ph);
  g.clip();
  g.drawImage(image, pad + (pw - image.width * scale) / 2, pad, image.width * scale, image.height * scale);

  // Rich warm silver-gelatin darkroom grade with subtle film grain (preserves exact expression & facial clarity)
  const img = g.getImageData(pad, pad, pw, ph);
  const d = img.data;
  for (let py = 0; py < ph; py++) {
    const ny = (py / ph) * 2 - 1;
    for (let px = 0; px < pw; px++) {
      const nx = (px / pw) * 2 - 1;
      const idx = (py * pw + px) * 4;
      const lum = d[idx] * 0.3 + d[idx + 1] * 0.58 + d[idx + 2] * 0.12;
      // Gentle S-curve contrast + warm darkroom edge falloff (keeps center face crystal clear)
      const t = clamp(lum / 255);
      const curved = t * t * (3 - 2 * t) * 0.22 + t * 0.78;
      const vig = 1 - Math.max(0, (nx * nx + ny * ny - 0.65) * 0.11);
      const grain = (rand() + rand() - 1) * 7.5;
      const v = Math.min(242, Math.max(12, curved * 255 * 1.07 * vig + 5 + grain));
      d[idx] = Math.min(255, v * 1.045);
      d[idx + 1] = Math.min(255, v * 0.998);
      d[idx + 2] = Math.min(255, v * 0.892);
    }
  }
  g.putImageData(img, pad, pad);

  // Subtle darkroom negative rebate / emulsion border hairline
  g.strokeStyle = 'rgba(26,18,10,0.42)';
  g.lineWidth = 2.2;
  g.strokeRect(pad + 0.5, pad + 0.5, pw - 1, ph - 1);
  g.restore();

  // Pearl-luster double-weight baryta emulsion inside frame (no blown-out glare) vs matte fiber border outside
  rg.fillStyle = 'rgb(172,172,172)'; // ~0.67 pearl-matte silver-gelatin emulsion — crisp contrast, zero glare hotspot
  rg.fillRect(pad, pad, pw, ph);
  // Subtle micro-handling sheen variation on emulsion corners (ultra-faint, away from face)
  for (const [sx, sy] of [
    [pad + pw * 0.12, pad + ph * 0.9],
    [pad + pw * 0.88, pad + ph * 0.88],
  ]) {
    const sg = rg.createRadialGradient(sx, sy, 0, sx, sy, 68);
    sg.addColorStop(0, 'rgba(196,196,196,0.35)');
    sg.addColorStop(1, 'rgba(196,196,196,0)');
    rg.fillStyle = sg;
    rg.fillRect(sx - 70, sy - 70, 140, 140);
  }
  // Smooth out bump inside coated emulsion so photo surface reads as double-weight baryta print
  bg.fillStyle = 'rgba(128,128,128,0.78)';
  bg.fillRect(pad, pad, pw, ph);

  // Subtle paperclip pinch indentation & micro-shadow at top-left border of photo
  const clipPx = W * 0.34;
  const pinchG = g.createRadialGradient(clipPx, pad * 0.8, 2, clipPx, pad * 1.2, 46);
  pinchG.addColorStop(0, 'rgba(56,36,14,0.24)');
  pinchG.addColorStop(1, 'rgba(56,36,14,0)');
  g.fillStyle = pinchG;
  g.fillRect(clipPx - 50, 0, 100, 74);
  bg.fillStyle = 'rgba(64,64,64,0.65)';
  bg.fillRect(clipPx - 14, 4, 28, 34);

  // Preserved bottom captions with crisp typewriter ink bleed
  g.save();
  g.scale(sc, sc);
  bg.save();
  bg.scale(sc, sc);
  rg.save();
  rg.scale(sc, sc);
  g.font = 'bold 24px monospace';
  drawInkText(g, bg, rg, ['D. COVINGTON', 'J. WHITFIELD', 'D. GARNIER'][id], 24, 579, null, {
    color: '#221e19',
    typewriter: true,
    rand,
  });
  drawInkText(g, bg, rg, '017-' + (id + 1), 338, 579, null, {
    color: '#221e19',
    typewriter: true,
    rand,
  });
  g.restore();
  bg.restore();
  rg.restore();

  image.close();

  const map = makeTex(c, true);
  const bumpMap = makeTex(bc, false);
  const roughnessMap = makeTex(rc, false);
  const frontMat = bindOwnedDispose(
    new T.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.006,
      roughnessMap,
      roughness: 1.0,
      metalness: 0.0,
    }),
    [bumpMap, roughnessMap],
  );
  const backMat = new T.MeshStandardMaterial({ color: 0xe6dac0, roughness: 0.9 });
  const edgeMat = new T.MeshStandardMaterial({ color: 0xded0b4, roughness: 0.88 });
  return [frontMat, backMat, edgeMat];
}

// Sheet surface heightfield: organic curl + subtle fold crease + dog-ear lift + cover expansion score ribs.
function sheetZ(u, v, curl, opts = {}) {
  // u in [-0.5, 0.5] left->right, v in [-0.5, 0.5] bottom->top
  let z = curl * (Math.pow(2 * u, 4) * (0.64 + v * 0.62) + 0.32 * Math.sin(u * 6.8 + v) * Math.cos(v * 3.8) + 0.22);

  // Gentle real fold crease ridge across the sheet
  if (opts.fold) {
    const foldY = 0.5 - opts.fold.v - opts.fold.tilt * (u + 0.5);
    const dist = v - foldY;
    z += opts.fold.depth * Math.exp(-((dist / 0.032) ** 2));
    // Slight angular hinge break across the fold
    z += opts.fold.hinge * Math.max(0, -dist);
  }

  // Subtle exposed corner dog-ear lift
  if (opts.dogEar) {
    const { corner, size, lift = 0.038 } = opts.dogEar;
    let d = 1;
    if (corner === 'bl') d = (u + 0.5) + (v + 0.5);
    else if (corner === 'br') d = (0.5 - u) + (v + 0.5);
    else d = (u + 0.5) + (0.5 - v);
    const t = clamp(1 - d / (size * 1.45));
    z += lift * t * t;
  }

  // Heavy manila cover bottom expansion score-creases (matching canvas y = 827, 837, 847 / 864)
  if (opts.scores) {
    for (const cy of [827, 837, 847]) {
      const sv = 0.5 - cy / 864;
      const d = (v - sv) / 0.0055;
      if (Math.abs(d) < 3.5) z -= 0.0075 * Math.exp(-d * d);
    }
  }
  return z;
}

// Unified curved physical slab (front face + back face + 4 crisp cut-card perimeter edge strips).
// Eliminates seams between curled front paper and backing board, and keeps turning pages one cohesive solid.
function curvedSlabGeometry(w, h, segX, segY, thickness, curl, opts = {}) {
  const cols = segX + 1;
  const rows = segY + 1;
  const faceCount = cols * rows;
  const wear = opts.edgeWear ?? 0.0045;
  const wearSeed = opts.wearSeed ?? 71;

  // Precompute deformed grid with subtle organic worn perimeter and softly blunted corners
  const gx = new Float32Array(faceCount);
  const gy = new Float32Array(faceCount);
  const gz = new Float32Array(faceCount);
  for (let iy = 0; iy <= segY; iy++) {
    const vNorm = iy / segY; // 0 = top (+h/2), 1 = bottom (-h/2)
    const v = 0.5 - vNorm;
    for (let ix = 0; ix <= segX; ix++) {
      const uNorm = ix / segX; // 0 = left (-w/2), 1 = right (+w/2)
      const u = uNorm - 0.5;
      const idx = iy * cols + ix;
      let x = u * w;
      let y = v * h;

      const onL = ix === 0;
      const onR = ix === segX;
      const onT = iy === 0;
      const onB = iy === segY;
      if (wear > 0 && (onL || onR || onT || onB)) {
        const edgeJitter =
          Math.sin(uNorm * 41 + vNorm * 53 + wearSeed) * 0.55 +
          Math.cos(uNorm * 89 - vNorm * 71 + wearSeed * 1.7) * 0.45;
        if (onL) x += Math.abs(edgeJitter) * wear;
        if (onR) x -= Math.abs(edgeJitter) * wear;
        if (onT) y -= Math.abs(edgeJitter) * wear;
        if (onB) y += Math.abs(edgeJitter) * wear;
        // Softly blunt the 4 extreme corners so they feel handled, not laser-cut
        if ((onL || onR) && (onT || onB)) {
          x *= 1 - 0.0028;
          y *= 1 - 0.0038;
        }
      }
      gx[idx] = x;
      gy[idx] = y;
      gz[idx] = sheetZ(u, v, curl, opts);
    }
  }

  const pos = [];
  const uvs = [];
  const frontIdx = [];
  const backIdx = [];
  const edgeIdx = [];

  // Group 0: Front face (+Z)
  for (let iy = 0; iy <= segY; iy++) {
    const tv = 1 - iy / segY;
    for (let ix = 0; ix <= segX; ix++) {
      const k = iy * cols + ix;
      pos.push(gx[k], gy[k], gz[k]);
      uvs.push(ix / segX, tv);
    }
  }
  for (let iy = 0; iy < segY; iy++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iy * cols + ix;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      frontIdx.push(a, c, b, b, c, d);
    }
  }

  // Group 1: Back face (-Z)
  const backStart = pos.length / 3;
  for (let iy = 0; iy <= segY; iy++) {
    const tv = 1 - iy / segY;
    for (let ix = 0; ix <= segX; ix++) {
      const k = iy * cols + ix;
      pos.push(gx[k], gy[k], gz[k] - thickness);
      uvs.push(1 - ix / segX, tv);
    }
  }
  for (let iy = 0; iy < segY; iy++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = backStart + iy * cols + ix;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      backIdx.push(a, b, c, b, d, c);
    }
  }

  // Group 2: 4 dedicated perimeter edge strips (sharp split normals for realistic thick card edge)
  function addEdgeStrip(indicesOnGrid, flip) {
    const start = pos.length / 3;
    const len = indicesOnGrid.length;
    for (let i = 0; i < len; i++) {
      const k = indicesOnGrid[i];
      const t = i / (len - 1);
      pos.push(gx[k], gy[k], gz[k]);
      uvs.push(t, 1);
      pos.push(gx[k], gy[k], gz[k] - thickness);
      uvs.push(t, 0);
    }
    for (let i = 0; i < len - 1; i++) {
      const f0 = start + i * 2;
      const b0 = f0 + 1;
      const f1 = f0 + 2;
      const b1 = f0 + 3;
      if (flip) edgeIdx.push(f0, b0, f1, f1, b0, b1);
      else edgeIdx.push(f0, f1, b0, f1, b1, b0);
    }
  }

  const topG = [];
  const botG = [];
  for (let ix = 0; ix <= segX; ix++) {
    topG.push(ix);
    botG.push(segY * cols + ix);
  }
  const leftG = [];
  const rightG = [];
  for (let iy = 0; iy <= segY; iy++) {
    leftG.push(iy * cols);
    rightG.push(iy * cols + segX);
  }
  addEdgeStrip(topG, false); // +Y outward
  addEdgeStrip(botG, true); // -Y outward
  addEdgeStrip(rightG, false); // +X outward
  addEdgeStrip(leftG, true); // -X outward

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  const allIndices = [...frontIdx, ...backIdx, ...edgeIdx];
  geo.setIndex(allIndices);
  geo.addGroup(0, frontIdx.length, 0);
  geo.addGroup(frontIdx.length, backIdx.length, 1);
  geo.addGroup(frontIdx.length + backIdx.length, edgeIdx.length, 2);
  geo.computeVertexNormals();
  return geo;
}

function addMesh(parent, geo, mat, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

// Thin curved single-surface paper for interior filler stack leaves.
function fillerPaper(parent, w, h, z, mat, curl, opts) {
  const geo = new T.PlaneGeometry(w, h, 24, 14);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / w;
    const v = p.getY(i) / h;
    p.setZ(i, sheetZ(u, v, curl, opts));
  }
  geo.computeVertexNormals();
  return addMesh(parent, geo, mat, 0, 0, z);
}

// Sculptural aged brass Gem paperclip with rounded end caps, patina in bends, and studio specular strip highlight.
function addPaperclip(parent, x, zFront, zBack, tilt = 0) {
  const zTop = (zFront + zBack) * 0.5 + 0.008;
  const pts = [
    [0.0, 0.14, zBack],
    [0.0, 0.67, zBack],
    [0.012, 0.79, zBack * 0.4 + zTop * 0.6],
    [0.09, 0.85, zTop + 0.01],
    [0.184, 0.806, zFront + 0.004],
    [0.198, 0.62, zFront + 0.003],
    [0.196, 0.04, zFront],
    [0.122, -0.056, zFront + 0.002],
    [0.055, 0.026, zFront + 0.003],
    [0.055, 0.57, zFront + 0.004],
    [0.106, 0.626, zFront + 0.005],
    [0.147, 0.568, zFront + 0.004],
    [0.147, 0.13, zFront + 0.002],
  ];
  const radius = 0.0175;
  const curve = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)));
  const geo = new T.TubeGeometry(curve, 112, radius, 12, false);

  // Subtle brass tarnish/patina in tight wire bends via vertex colors
  const count = geo.attributes.position.count;
  const colors = new Float32Array(count * 3);
  const p = geo.attributes.position;
  for (let i = 0; i < count; i++) {
    const vy = p.getY(i);
    const bend = vy > 0.72 || vy < 0.04 ? 0.82 : 1.0;
    const micro = 0.94 + 0.06 * Math.sin(vy * 38 + p.getX(i) * 51);
    colors[i * 3] = bend * micro;
    colors[i * 3 + 1] = bend * micro * 0.98;
    colors[i * 3 + 2] = bend * micro * 0.93;
  }
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));

  const mat = new T.MeshStandardMaterial({
    color: 0xd9ba80,
    metalness: 0.72,
    roughness: 0.24,
    vertexColors: true,
  });
  // Procedural studio strip-light specular highlight (works without an HDRI, matches standard.js technique)
  mat.onBeforeCompile = (shader) => {
    const slot = '#include <emissivemap_fragment>';
    shader.fragmentShader = shader.fragmentShader.replace(
      slot,
      slot +
        `
      vec3 brRefl = reflect(-normalize(vViewPosition), normal);
      float hi1 = 1.0 - smoothstep(0.03, 0.30, abs(brRefl.x + 0.42));
      float hi2 = 1.0 - smoothstep(0.05, 0.38, abs(brRefl.x - 0.78));
      totalEmissiveRadiance += smoothstep(-0.1, 0.42, brRefl.z)
        * (hi1 * vec3(0.42, 0.34, 0.21) + hi2 * vec3(0.22, 0.16, 0.09));
    `,
    );
  };

  const clipGroup = new T.Group();
  clipGroup.position.set(x, 1.13, 0);
  clipGroup.rotation.z = tilt;
  addMesh(clipGroup, geo, mat, 0, 0, 0);

  // Rounded wire end-caps so tube ends look cleanly machined instead of hollow
  const capGeo = new T.SphereGeometry(radius, 8, 6);
  const startPt = pts[0];
  const endPt = pts[pts.length - 1];
  addMesh(clipGroup, capGeo, mat, startPt[0], startPt[1], startPt[2]);
  addMesh(clipGroup, capGeo.clone(), mat, endPt[0], endPt[1], endPt[2]);

  parent.add(clipGroup);
  return clipGroup;
}

// Beveled, worn-edge archival folder tab with fibrous stock, bump & roughness maps.
function addTab(parent, text, x, z, color, seed) {
  const shape = new T.Shape();
  shape.moveTo(-0.79, 0);
  shape.lineTo(-0.71, 0.22);
  shape.quadraticCurveTo(-0.68, 0.29, -0.62, 0.29);
  shape.lineTo(0.62, 0.29);
  shape.quadraticCurveTo(0.68, 0.29, 0.71, 0.22);
  shape.lineTo(0.79, 0);
  shape.closePath();

  const geo = new T.ExtrudeGeometry(shape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.0038,
    bevelSegments: 2,
  });

  const W = 512;
  const H = 96;
  const rand = makeRand(seed);
  const c = makeCanvas(W, H);
  const g = c.getContext('2d', { willReadFrequently: true });
  const bc = makeCanvas(W, H);
  const bg = bc.getContext('2d', { willReadFrequently: true });

  g.fillStyle = color;
  g.fillRect(0, 0, W, H);
  bg.fillStyle = '#808080';
  bg.fillRect(0, 0, W, H);

  // Subtle card tone & scuffed top finger-flip edge wear
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgba(255,244,218,0.22)');
  grad.addColorStop(0.18, 'rgba(255,244,218,0.03)');
  grad.addColorStop(0.82, 'rgba(20,10,4,0.06)');
  grad.addColorStop(1, 'rgba(18,8,2,0.26)');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);

  // Pale rubbed fiber scuffs along the top rim where clerks pull the tab
  for (let i = 0; i < 120; i++) {
    const sx = rand() * W;
    const sy = rand() * 14;
    g.fillStyle = i % 2 ? 'rgba(246,232,202,0.22)' : 'rgba(42,20,8,0.16)';
    g.fillRect(sx, sy, 2 + rand() * 11, 1 + rand() * 2);
    bg.fillStyle = i % 2 ? 'rgba(176,176,176,0.35)' : 'rgba(78,78,78,0.35)';
    bg.fillRect(sx, sy, 2 + rand() * 10, 1 + rand() * 2);
  }
  // Organic card fibers
  for (let i = 0; i < 190; i++) {
    g.fillStyle = i % 3 ? 'rgba(24,12,6,0.10)' : 'rgba(255,245,222,0.12)';
    g.fillRect(rand() * W, rand() * H, 1 + rand() * 8, 0.8 + rand() * 1.2);
  }

  // Crisp deterministic monospace tab label with subtle cream ink absorption
  g.font = 'bold 54px monospace';
  g.textAlign = 'center';
  g.fillStyle = 'rgba(255,244,216,0.22)';
  g.fillText(text, W / 2 - 0.8, 67.5, 404);
  g.fillText(text, W / 2 + 0.8, 68.5, 404);
  g.fillStyle = '#faf0d6';
  g.fillText(text, W / 2, 68, 404);

  finishGrain(g, bg, W, H, seed + 29, 9, 12);

  const uv = geo.attributes.uv;
  const p = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, clamp(p.getX(i) / 1.58 + 0.5), clamp(p.getY(i) / 0.29));
  }

  const map = makeTex(c, true);
  const bumpMap = makeTex(bc, false);
  const mat = bindOwnedDispose(
    new T.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.008,
      roughness: 0.84,
      metalness: 0.0,
      side: T.DoubleSide,
    }),
    [bumpMap],
  );
  return addMesh(parent, geo, mat, x, 1.83, z);
}

export async function folder(kind, headline) {
  const group = new T.Group();
  const layers = [];
  const memo = kind === 'memo';
  const h = 3.72;
  const w = 4.96;

  // Heavy curved manila back board for palpable archival weight
  const backEdgeMat = new T.MeshStandardMaterial({ color: 0x9b7a4b, roughness: 0.95 });
  const backFrontMat = backSheetMaterial(true, 907);
  const backGeo = curvedSlabGeometry(w + 0.13, h + 0.06, 20, 14, 0.072, 0.016, {
    edgeWear: 0.006,
    wearSeed: 19,
  });
  const back = addMesh(group, backGeo, [backFrontMat, backEdgeMat, backEdgeMat], 0, 0, -0.225);
  back.rotation.z = 0.025;

  // Multi-stock interior filler stack (8 organically staggered archival leaves)
  const fillerMats = [0, 1, 2].map(fillerStockMaterial);
  for (let i = 0; i < 8; i++) {
    const leaf = fillerPaper(
      group,
      w + (i % 2 ? 0.018 : -0.012),
      h + (i % 3 === 0 ? 0.012 : -0.008),
      -0.214 + i * 0.024,
      fillerMats[i % fillerMats.length],
      0.022 + (i % 3) * 0.004,
      {
        dogEar: i === 2 ? { corner: 'br', size: 0.14, lift: 0.028 } : null,
      },
    );
    leaf.rotation.z = Math.sin(i * 25.45) * 0.074;
    leaf.position.x = Math.cos(i * 7) * 0.056;
    leaf.position.y = Math.sin(i * 11) * 0.022;
  }

  // Preserved photo fetches (exact URLs, omitted on memo)
  const photoSets = memo ? [] : await Promise.all((kind === 'case' ? [0, 1] : [2]).map(photoMaterials));

  // Shared subtle cardboard & paper edge materials
  const coverEdgeMat = new T.MeshStandardMaterial({ color: 0x9e7d4e, roughness: 0.94 });
  const paperEdgeMat = new T.MeshStandardMaterial({ color: 0xdccaa4, roughness: 0.92 });

  function sheet(id, isCover, z, angle) {
    const pivot = new T.Group();
    const leaf = new T.Group();
    group.add(pivot);
    pivot.add(leaf);
    pivot.position.set(0, -h / 2, z);
    leaf.position.y = h / 2;
    leaf.rotation.z = angle;

    const sheetKind = isCover ? kind : 'student';
    const isHeavyCover = sheetKind === 'case' || sheetKind === 'dossier';

    // Physical fold, dog-ear, and score configuration unique to each leaf
    const geomOpts = {
      fold: isHeavyCover
        ? null
        : sheetKind === 'memo'
          ? { v: 0.44, tilt: -0.01, depth: 0.009, hinge: 0.014 }
          : {
              v: id === 0 ? 0.538 : 0.532,
              tilt: id === 0 ? -0.011 : 0.015,
              depth: 0.01,
              hinge: 0.015,
            },
      dogEar: isHeavyCover
        ? { corner: 'br', size: 0.12, lift: 0.024 }
        : id === 0
          ? { corner: 'bl', size: 0.13, lift: 0.03 }
          : { corner: 'br', size: 0.12, lift: 0.026 },
      scores: isHeavyCover,
      edgeWear: isHeavyCover ? 0.0055 : 0.0045,
      wearSeed: 41 + id * 29 + (isCover ? 7 : 0),
    };

    const { map, bumpMap, roughnessMap } = documentTextures(sheetKind, id, headline, geomOpts);
    const frontMat = bindOwnedDispose(
      new T.MeshStandardMaterial({
        map,
        bumpMap,
        bumpScale: isHeavyCover ? 0.022 : 0.018,
        roughnessMap,
        roughness: 1.0,
        metalness: 0.0,
      }),
      [bumpMap, roughnessMap],
    );
    const backMat = backSheetMaterial(isHeavyCover, 411 + id * 53 + (isCover ? 11 : 0));

    // Unified thick curved folder board (cover) or weighted archival leaf (student/memo)
    const thickness = isCover ? 0.036 : 0.011;
    const curl = isHeavyCover ? 0.032 : 0.038;
    const slabGeo = curvedSlabGeometry(w, h, 44, 34, thickness, curl, geomOpts);
    addMesh(leaf, slabGeo, [frontMat, backMat, isCover ? coverEdgeMat : paperEdgeMat], 0, 0, 0);

    // For multi-page student records in case mode, tuck one soft backing sheet inside `leaf`
    // so it adds layered physical weight and flips cleanly WITH the sheet (zero detached strip).
    if (!isCover && id === 0) {
      const sub = fillerPaper(leaf, w - 0.03, h - 0.02, -0.022, fillerMats[1], 0.026, {});
      sub.rotation.z = -0.016;
      sub.position.set(-0.025, -0.012, -0.022);
    }

    // Folder tab aligned seamlessly with the sheet's curved top surface Z
    const tabX = isCover ? -1.62 : id ? 1.62 : 0;
    const surfaceZAtTab = sheetZ(tabX / w, 1.83 / h, curl, geomOpts);
    if (isCover) {
      addTab(
        leaf,
        kind === 'case' ? 'CASE 017' : memo ? 'ARCHIVE' : 'DG  /  04',
        tabX,
        surfaceZAtTab - 0.018,
        '#992116',
        701 + id * 13,
      );
    } else {
      addTab(
        leaf,
        id ? '02   JW' : '01   DC',
        tabX,
        surfaceZAtTab - 0.01,
        id ? '#8b341b' : '#32312b',
        733 + id * 17,
      );
    }

    // Clipped double-weight silver-gelatin photograph + sculptural brass paperclip
    if (!memo) {
      const photoMatSet = photoSets[id === 2 ? 0 : id];
      const picGeo = curvedSlabGeometry(1.72, 2.36, 20, 26, 0.011, 0.032, {
        edgeWear: 0.0028,
        wearSeed: 127 + id * 19,
      });
      const picZ = 0.044;
      const pic = addMesh(leaf, picGeo, photoMatSet, 1.27, 0.23, picZ);
      pic.rotation.z = -0.104;

      // Clip hugs tightly behind the top edge of the sheet and clamps cleanly onto the front of the photo
      const zFrontClip = picZ + 0.044;
      const zBackClip = -thickness - 0.014;
      addPaperclip(leaf, 1.0, zFrontClip, zBackClip, -0.022 + (id % 2) * 0.016);
    }

    layers.push({ pivot, leaf, angle });
  }

  if (kind === 'case') {
    sheet(1, false, 0.004, -0.046);
    sheet(0, false, 0.23, 0.032);
  }
  sheet(kind === 'dossier' ? 2 : 0, true, 0.47, 0);

  return {
    group,
    update(t, progress) {
      for (let i = 1; i < layers.length; i++) {
        const { pivot, leaf, angle } = layers[i];
        const f = ease(2 * progress - (2 - i));
        pivot.rotation.x = f * 2.67;
        pivot.position.y = -h / 2 - 2.8 * ease((f - 0.69) / 0.26);
        pivot.visible = f < 0.95;
        leaf.rotation.z = angle + 0.003 * Math.sin(0.8 * t + i);
      }
    },
  };
}
