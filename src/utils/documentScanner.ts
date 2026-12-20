// On-device document image processing for the Memo+ scanner.
// Pure canvas + typed arrays: no network, no native dependencies.

export interface Point {
  x: number;
  y: number;
}

/** Four corners in normalized (0..1) source coordinates: top-left, top-right, bottom-right, bottom-left. */
export type Quad = [Point, Point, Point, Point];

export type EnhanceFilter = 'original' | 'auto' | 'document' | 'bw' | 'gray' | 'color';

export const FILTERS: { id: EnhanceFilter; label: string }[] = [
  { id: 'original', label: 'Original' },
  { id: 'auto', label: 'Auto Enhance' },
  { id: 'document', label: 'Document' },
  { id: 'bw', label: 'Black & White' },
  { id: 'gray', label: 'Grayscale' },
  { id: 'color', label: 'Color' },
];

export const DEFAULT_QUAD: Quad = [
  { x: 0.05, y: 0.05 },
  { x: 0.95, y: 0.05 },
  { x: 0.95, y: 0.95 },
  { x: 0.05, y: 0.95 },
];

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

export function createCanvas(width: number, height: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(width));
  c.height = Math.max(1, Math.round(height));
  return c;
}

/** Copies a source into a canvas no larger than maxSide on its long edge. */
export function fitCanvas(
  source: CanvasImageSource,
  width: number,
  height: number,
  maxSide: number
): HTMLCanvasElement {
  const s = Math.min(1, maxSide / Math.max(width, height, 1));
  const c = createCanvas(width * s, height * s);
  c.getContext('2d')!.drawImage(source, 0, 0, c.width, c.height);
  return c;
}

export async function fileToCanvas(file: File, maxSide = 1600): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file);
  const c = fitCanvas(bitmap, bitmap.width, bitmap.height, maxSide);
  bitmap.close();
  return c;
}

export function canvasToJpegDataUrl(c: HTMLCanvasElement, quality = 0.9): string {
  return c.toDataURL('image/jpeg', quality);
}

function grayscaleOf(d: Uint8ClampedArray, n: number): Float32Array {
  const g = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    g[i] = 0.299 * d[o] + 0.587 * d[o + 1] + 0.114 * d[o + 2];
  }
  return g;
}

/**
 * Finds the four outer corners of the most prominent rectangular object.
 * Uses Sobel edges on a small copy, then takes the extreme edge pixels along the
 * x+y and x-y diagonals. Returns null when no plausible quadrilateral is found.
 */
export function detectDocumentQuad(canvas: HTMLCanvasElement): Quad | null {
  const s = Math.min(1, 240 / Math.max(canvas.width, canvas.height, 1));
  const w = Math.max(8, Math.round(canvas.width * s));
  const h = Math.max(8, Math.round(canvas.height * s));
  const small = createCanvas(w, h);
  const sctx = small.getContext('2d', { willReadFrequently: true })!;
  sctx.drawImage(canvas, 0, 0, w, h);
  const { data } = sctx.getImageData(0, 0, w, h);
  const gray = grayscaleOf(data, w * h);

  const mag = new Float32Array(w * h);
  let maxMag = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx =
        -gray[i - w - 1] - 2 * gray[i - 1] - gray[i + w - 1] +
        gray[i - w + 1] + 2 * gray[i + 1] + gray[i + w + 1];
      const gy =
        -gray[i - w - 1] - 2 * gray[i - w] - gray[i - w + 1] +
        gray[i + w - 1] + 2 * gray[i + w] + gray[i + w + 1];
      const m = Math.hypot(gx, gy);
      mag[i] = m;
      if (m > maxMag) maxMag = m;
    }
  }
  if (maxMag === 0) return null;

  // Keep only the strongest ~3% of edge responses.
  const BINS = 256;
  const hist = new Uint32Array(BINS);
  let count = 0;
  for (let i = 0; i < mag.length; i++) {
    if (mag[i] > 0) {
      hist[Math.min(BINS - 1, Math.floor((mag[i] / maxMag) * (BINS - 1)))]++;
      count++;
    }
  }
  if (count === 0) return null;
  let acc = 0;
  let thrBin = BINS - 1;
  for (let b = 0; b < BINS; b++) {
    acc += hist[b];
    if (acc >= count * 0.97) {
      thrBin = b;
      break;
    }
  }
  const thr = (thrBin / (BINS - 1)) * maxMag;

  const margin = Math.round(Math.min(w, h) * 0.02);
  let tl: Point | null = null;
  let tr: Point | null = null;
  let br: Point | null = null;
  let bl: Point | null = null;
  let minSum = Infinity;
  let maxDiff = -Infinity;
  let maxSum = -Infinity;
  let minDiff = Infinity;
  for (let y = margin; y < h - margin; y++) {
    for (let x = margin; x < w - margin; x++) {
      if (mag[y * w + x] < thr) continue;
      const sum = x + y;
      const diff = x - y;
      if (sum < minSum) { minSum = sum; tl = { x, y }; }
      if (diff > maxDiff) { maxDiff = diff; tr = { x, y }; }
      if (sum > maxSum) { maxSum = sum; br = { x, y }; }
      if (diff < minDiff) { minDiff = diff; bl = { x, y }; }
    }
  }
  if (!tl || !tr || !br || !bl) return null;

  const quad: Quad = [tl, tr, br, bl].map((p) => ({ x: p.x / w, y: p.y / h })) as Quad;
  // Shoelace area in normalized space; reject tiny or degenerate detections.
  let area = 0;
  for (let i = 0; i < 4; i++) {
    const a = quad[i];
    const b = quad[(i + 1) % 4];
    area += a.x * b.y - b.x * a.y;
  }
  area = Math.abs(area) / 2;
  if (area < 0.15) return null;
  return quad;
}

function solveLinear(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
    }
    [M[col], M[pivot]] = [M[pivot], M[col]];
    const p = M[col][col] || 1e-12;
    for (let r = col + 1; r < n; r++) {
      const f = M[r][col] / p;
      for (let c = col; c <= n; c++) M[r][c] -= f * M[col][c];
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = M[r][n];
    for (let c = r + 1; c < n; c++) s -= M[r][c] * x[c];
    x[r] = s / (M[r][r] || 1e-12);
  }
  return x;
}

/** Homography h (h0..h7, h8 = 1) mapping each `from` point to the matching `to` point. */
function homography(from: Point[], to: Point[]): number[] {
  const A: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const { x: u, y: v } = from[i];
    const { x, y } = to[i];
    A.push([u, v, 1, 0, 0, 0, -x * u, -x * v]);
    b.push(x);
    A.push([0, 0, 0, u, v, 1, -y * u, -y * v]);
    b.push(y);
  }
  return solveLinear(A, b);
}

/** Straightens the quadrilateral into an upright rectangle (perspective correction + crop). */
export function warpPerspective(source: HTMLCanvasElement, quad: Quad, maxSide = 1600): HTMLCanvasElement {
  const W = source.width;
  const H = source.height;
  const [tl, tr, br, bl] = quad.map((p) => ({ x: p.x * W, y: p.y * H })) as Quad;
  const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
  const outW0 = Math.max(dist(tl, tr), dist(bl, br));
  const outH0 = Math.max(dist(tl, bl), dist(tr, br));
  const s = Math.min(1, maxSide / Math.max(outW0, outH0, 1));
  const DW = Math.max(2, Math.round(outW0 * s));
  const DH = Math.max(2, Math.round(outH0 * s));

  const h = homography(
    [{ x: 0, y: 0 }, { x: DW - 1, y: 0 }, { x: DW - 1, y: DH - 1 }, { x: 0, y: DH - 1 }],
    [tl, tr, br, bl]
  );
  const src = source.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, W, H).data;

  const out = createCanvas(DW, DH);
  const octx = out.getContext('2d')!;
  const img = octx.createImageData(DW, DH);
  const dst = img.data;
  for (let v = 0; v < DH; v++) {
    for (let u = 0; u < DW; u++) {
      const den = h[6] * u + h[7] * v + 1;
      const sx = (h[0] * u + h[1] * v + h[2]) / den;
      const sy = (h[3] * u + h[4] * v + h[5]) / den;
      const o = (v * DW + u) * 4;
      if (sx < -1 || sy < -1 || sx > W || sy > H) {
        dst[o] = dst[o + 1] = dst[o + 2] = 255;
        dst[o + 3] = 255;
        continue;
      }
      const x0 = clamp(Math.floor(sx), 0, W - 1);
      const y0 = clamp(Math.floor(sy), 0, H - 1);
      const x1 = clamp(x0 + 1, 0, W - 1);
      const y1 = clamp(y0 + 1, 0, H - 1);
      const fx = clamp(sx - x0, 0, 1);
      const fy = clamp(sy - y0, 0, 1);
      const i00 = (y0 * W + x0) * 4;
      const i10 = (y0 * W + x1) * 4;
      const i01 = (y1 * W + x0) * 4;
      const i11 = (y1 * W + x1) * 4;
      for (let c = 0; c < 3; c++) {
        dst[o + c] =
          (src[i00 + c] * (1 - fx) + src[i10 + c] * fx) * (1 - fy) +
          (src[i01 + c] * (1 - fx) + src[i11 + c] * fx) * fy;
      }
      dst[o + 3] = 255;
    }
  }
  octx.putImageData(img, 0, 0);
  return out;
}

export function rotateCanvas(src: HTMLCanvasElement, degrees: number): HTMLCanvasElement {
  const k = ((degrees % 360) + 360) % 360;
  if (k === 0) return src;
  const swap = k === 90 || k === 270;
  const out = createCanvas(swap ? src.height : src.width, swap ? src.width : src.height);
  const ctx = out.getContext('2d')!;
  ctx.translate(out.width / 2, out.height / 2);
  ctx.rotate((k * Math.PI) / 180);
  ctx.drawImage(src, -src.width / 2, -src.height / 2);
  return out;
}

function percentileLut(hist: Uint32Array, total: number, lowPct: number, highPct: number): Uint8ClampedArray {
  let acc = 0;
  let lo = 0;
  let hi = 255;
  let foundLo = false;
  for (let v = 0; v < 256; v++) {
    acc += hist[v];
    if (!foundLo && acc >= total * lowPct) { lo = v; foundLo = true; }
    if (acc >= total * highPct) { hi = v; break; }
  }
  const lut = new Uint8ClampedArray(256);
  const span = Math.max(1, hi - lo);
  for (let v = 0; v < 256; v++) lut[v] = ((v - lo) * 255) / span;
  return lut;
}

/** Applies a named enhancement, plus optional brightness (-100..100) and contrast (-100..100). */
export function enhanceCanvas(
  src: HTMLCanvasElement,
  filter: EnhanceFilter,
  brightness = 0,
  contrast = 0
): HTMLCanvasElement {
  const out = createCanvas(src.width, src.height);
  const ctx = out.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(src, 0, 0);
  const { width: w, height: h } = out;
  const n = w * h;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;

  if (brightness !== 0 || contrast !== 0) {
    const k = (100 + contrast) / 100;
    for (let i = 0; i < d.length; i += 4) {
      for (let c = 0; c < 3; c++) d[i + c] = clamp((d[i + c] - 128) * k + 128 + brightness, 0, 255);
    }
  }

  if (filter === 'bw' || filter === 'gray') {
    const g = grayscaleOf(d, n);
    if (filter === 'gray') {
      for (let i = 0; i < n; i++) {
        const v = g[i];
        d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v;
      }
    } else {
      // Adaptive threshold via integral image: copes with uneven lighting.
      const integral = new Float64Array((w + 1) * (h + 1));
      for (let y = 0; y < h; y++) {
        let row = 0;
        for (let x = 0; x < w; x++) {
          row += g[y * w + x];
          integral[(y + 1) * (w + 1) + (x + 1)] = integral[y * (w + 1) + (x + 1)] + row;
        }
      }
      const r = Math.max(8, Math.round(Math.min(w, h) / 25));
      for (let y = 0; y < h; y++) {
        const y0 = Math.max(0, y - r);
        const y1 = Math.min(h, y + r + 1);
        for (let x = 0; x < w; x++) {
          const x0 = Math.max(0, x - r);
          const x1 = Math.min(w, x + r + 1);
          const sum =
            integral[y1 * (w + 1) + x1] - integral[y0 * (w + 1) + x1] -
            integral[y1 * (w + 1) + x0] + integral[y0 * (w + 1) + x0];
          const mean = sum / ((x1 - x0) * (y1 - y0));
          const v = g[y * w + x] < mean - 12 ? 0 : 255;
          const o = (y * w + x) * 4;
          d[o] = d[o + 1] = d[o + 2] = v;
        }
      }
    }
  } else if (filter !== 'original') {
    // Per-channel percentile stretch removes gray cast and lifts paper toward white.
    const low = filter === 'color' ? 0.01 : 0.005;
    const high = filter === 'color' ? 0.99 : 0.995;
    for (let c = 0; c < 3; c++) {
      const hist = new Uint32Array(256);
      for (let i = c; i < d.length; i += 4) hist[d[i]]++;
      const lut = percentileLut(hist, n, low, high);
      if (filter === 'auto') {
        for (let v = 0; v < 256; v++) lut[v] = 255 * Math.pow(lut[v] / 255, 0.85);
      }
      for (let i = c; i < d.length; i += 4) d[i] = lut[d[i]];
    }
    if (filter === 'document') {
      // Document mode: grayscale, stretched and whitened, for text-first pages.
      const g = grayscaleOf(d, n);
      const hist = new Uint32Array(256);
      for (let i = 0; i < n; i++) hist[clamp(Math.round(g[i]), 0, 255)]++;
      const lut = percentileLut(hist, n, 0.01, 0.99);
      for (let i = 0; i < n; i++) {
        const v = 255 * Math.pow(lut[clamp(Math.round(g[i]), 0, 255)] / 255, 0.8);
        d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v;
      }
    }
  }

  ctx.putImageData(img, 0, 0);
  return out;
}

export interface CaptureQuality {
  blurry: boolean;
  dark: boolean;
  sharpness: number;
  meanLuma: number;
}

/** Heuristic blur (variance of Laplacian) and lighting checks on a 320px copy. */
export function assessCapture(canvas: HTMLCanvasElement): CaptureQuality {
  const c = fitCanvas(canvas, canvas.width, canvas.height, 320);
  const w = c.width;
  const h = c.height;
  const { data } = c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h);
  const g = grayscaleOf(data, w * h);
  let sum = 0;
  for (let i = 0; i < g.length; i++) sum += g[i];
  const meanLuma = sum / g.length;

  let lapSum = 0;
  let lapSq = 0;
  let count = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const lap = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w];
      lapSum += lap;
      lapSq += lap * lap;
      count++;
    }
  }
  const mean = count ? lapSum / count : 0;
  const sharpness = count ? lapSq / count - mean * mean : 0;
  return { blurry: sharpness < 35, dark: meanLuma < 70, sharpness, meanLuma };
}
