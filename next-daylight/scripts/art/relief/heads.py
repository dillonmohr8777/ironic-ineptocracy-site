# Lay the re-photographed heads and the three deeper pictures of his skin onto the
# full-length costume plates. Everything ends up in the plate's own 887 x 1774 pixels.
#   ART_ROOT/site   this repository
#   ART_ROOT/heads  head-, cheek- and pore-{harvard,military}.png from the prompts beside this file
import json, os
import cv2
import numpy as np

ROOT = os.environ['ART_ROOT'].rstrip('/') + '/'
RELIEF, HEADS = ROOT + 'site/next-daylight/public/relief/', ROOT + 'heads/'
BOX = (308, 14, 240, 300)  # FACE in room/shot.mjs
SPOT = {'harvard': (437.4, 204.4), 'military': (438.7, 211.4)}  # TARGET in room/shot.mjs
WINDOW, SIZE = 230, 1254  # each deeper picture shows 230 pixels of the one above it


def soft(im, s): return cv2.GaussianBlur(im, (0, 0), s)
def ease(a, b, v): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def grey(im): return cv2.cvtColor(np.clip(im, 0, 1).astype(np.float32), cv2.COLOR_BGR2GRAY)
def detail(im, s): d = soft(im, s) - soft(im, s * 6); return (d / (soft(d * d, s * 4) ** .5 + .01)).astype(np.float32)
def grid(h, w): y, x = np.mgrid[0:h, 0:w].astype(np.float32); return x, y


def head(name):
    plate = cv2.imread(RELIEF + f'darnell-{name}.webp', cv2.IMREAD_UNCHANGED).astype(np.float32) / 255
    new = cv2.imread(HEADS + f'head-{name}.png', cv2.IMREAD_UNCHANGED).astype(np.float32) / 255
    x, y, w, h = BOX
    H, W = new.shape[:2]
    crop = plate[y:y + h, x:x + w]
    big, bg = cv2.resize(crop, (W, H), interpolation=cv2.INTER_CUBIC), np.float32([.45] * 3)
    a = grey(big[..., :3] * big[..., 3:] + bg * (1 - big[..., 3:]))
    b = grey(new[..., :3] * new[..., 3:] + bg * (1 - new[..., 3:]))
    M = np.eye(2, 3, dtype=np.float32)
    for s in (21, 11, 5):
        score, M = cv2.findTransformECC(soft(a, s), soft(b, s), M, cv2.MOTION_AFFINE, (3, 120, 1e-6), None, 5)
    pre = new * np.dstack([new[..., 3]] * 3 + [np.ones((H, W), np.float32)])
    warp = cv2.warpAffine(pre, M, (W, H), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
    # A smooth residual motion makes the collar, neck and temples meet the plate.
    byte = lambda im: (np.clip(soft(im, 4), 0, 1) * 255).astype(np.uint8)
    flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM).calc(byte(a), byte(grey(warp[..., :3] + bg * (1 - warp[..., 3:]))), None)
    flow, (gx, gy) = soft(np.clip(flow, -14, 14), 38), grid(H, W)
    warp = cv2.remap(warp, gx + flow[..., 0], gy + flow[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    alpha, rgb = np.clip(warp[..., 3:], 0, 1), np.clip(warp[..., :3], 0, 1)
    low = lambda c, m: soft(c, 60) / (soft(m, 60)[..., None] + 1e-3)
    rgb = np.clip(rgb * np.clip((low(big[..., :3] * big[..., 3:], big[..., 3]) + .03) / (low(rgb, alpha[..., 0]) + .03), .6, 1.6) ** .55, 0, 1)
    out = np.clip(np.dstack([np.where(alpha > 1e-3, rgb / np.maximum(alpha, 1e-3), rgb), alpha]), 0, 1)
    # Feather into the plate below the jaw, sooner at the shoulders than at the neck.
    small = cv2.resize(np.dstack([out[..., :3] * out[..., 3:], out[..., 3:]]), (w, h), interpolation=cv2.INTER_AREA)
    sx, sy = grid(h, w)
    mask, neck = ease(h - 6, h - 46, sy), ease(20, 44, sx) * ease(w - 8, w - 30, sx)
    mask = (mask * np.where(sy > 232, neck + (1 - neck) * ease(262, 232, sy), 1))[..., None]
    mix = small * mask + np.dstack([crop[..., :3] * crop[..., 3:], crop[..., 3:]]) * (1 - mask)
    mix[..., :3] = np.where(mix[..., 3:] > 1e-3, mix[..., :3] / np.maximum(mix[..., 3:], 1e-3), crop[..., :3])
    plate[y:y + h, x:x + w] = np.clip(mix, 0, 1)
    return plate, out, float(score)


def lay(base, top, cx, cy, start=(0, 0)):
    """Warp a deeper picture onto its window of the one above. Matches texture, not colour."""
    H = top.shape[0]
    under = cv2.warpAffine(base, np.float32([[WINDOW / H, 0, cx - WINDOW / 2], [0, WINDOW / H, cy - WINDOW / 2]]), (H, H),
                           flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
    a, b, M, score = grey(under), grey(top), np.float32([[1, 0, start[0]], [0, 1, start[1]]]), 0
    for mode in (cv2.MOTION_TRANSLATION, cv2.MOTION_AFFINE):
        for s in (16, 9, 5):
            try: q, N = cv2.findTransformECC(detail(a, s), detail(b, s), M.copy(), mode, (3, 150, 1e-6), None, 5)
            except cv2.error: continue
            # Never accept a match that shears, scales or wanders.
            if q > .25 and abs(N[:, :2] - np.eye(2)).max() < .12 and abs(N[:, 2] - M[:, 2]).max() < 130: score, M = q, N
    assert score > .5, 'no reliable match'
    out = cv2.warpAffine(top, M, (H, H), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REFLECT_101)
    byte = lambda im: np.clip(detail(im, 5) * 40 + 128, 0, 255).astype(np.uint8)
    flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM).calc(byte(a), byte(grey(out)), None)
    flow, (gx, gy) = soft(np.clip(flow, -24, 24), H / 22), grid(H, H)
    out = cv2.remap(out, gx + flow[..., 0], gy + flow[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT_101)
    out = np.clip(out * np.clip((soft(under, H / 16) + .02) / (soft(out, H / 16) + .02), .45, 2.2), 0, 1)
    mid = np.float32([H / 2 + flow[H // 2, H // 2, 0], H / 2 + flow[H // 2, H // 2, 1], 1])
    return out, float(score), M @ mid - H / 2


def webp(name, im, size, quality):
    im = cv2.resize(im, size, interpolation=cv2.INTER_AREA) if size else im
    assert cv2.imwrite(RELIEF + name, (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, quality])


report = {}
for name, (tx, ty) in SPOT.items():
    plate, face, first = head(name)
    ground = np.float32([.77, .82, .85] if name == 'harvard' else [.16, .11, .08])
    flat = face[..., :3] * face[..., 3:] + ground * (1 - face[..., 3:])
    load = lambda part: cv2.imread(HEADS + f'{part}-{name}.png')[..., :3].astype(np.float32) / 255
    cheek, second, shift = lay(flat, load('cheek'), (tx - BOX[0]) * face.shape[1] / BOX[2], (ty - BOX[1]) * face.shape[0] / BOX[3])
    pore, third, _ = lay(cheek, load('pore'), SIZE / 2, SIZE / 2, shift * SIZE / WINDOW)
    webp(f'darnell-{name}.webp', plate, None, 90)
    webp(f'darnell-{name}-face.webp', face, (1024, 1280), 84)
    webp(f'darnell-{name}-cheek.webp', cheek, (1024, 1024), 76)
    webp(f'darnell-{name}-pore.webp', pore[113:1141, 113:1141], (896, 896), 72)
    report[name] = [round(v, 3) for v in (first, second, third)]
print(json.dumps(report))
