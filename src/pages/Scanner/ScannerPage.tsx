import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  Crop,
  ImagePlus,
  Loader2,
  RefreshCw,
  RotateCw,
  Save,
  ScanLine,
  Trash2,
  Zap,
} from 'lucide-react';
import { useVault } from '@/contexts/VaultContext';
import { CARD_TYPES, ID_TYPES } from '@/types';
import { runLocalIdOcr } from '@/utils/idOcrParser';
import {
  classifyScan,
  type ScanClassification,
  type ScanDestination,
} from '@/utils/documentClassifier';
import { buildScanFile, type ScanPageImage } from '@/utils/documentFile';
import {
  assessCapture,
  canvasToJpegDataUrl,
  createCanvas,
  DEFAULT_QUAD,
  detectDocumentQuad,
  enhanceCanvas,
  fileToCanvas,
  FILTERS,
  fitCanvas,
  rotateCanvas,
  warpPerspective,
  type EnhanceFilter,
  type Quad,
} from '@/utils/documentScanner';
import { cn } from '@/utils/cn';

type Step = 'capture' | 'adjust' | 'review';
type ScanMode = 'document' | 'id';

interface ScanPreview {
  url: string;
  width: number;
  height: number;
}

interface ScanPage {
  id: string;
  source: HTMLCanvasElement;
  quad: Quad;
  warped: HTMLCanvasElement;
  rotation: number;
  filter: EnhanceFilter;
  brightness: number;
  contrast: number;
  preview: ScanPreview;
}

interface Draft {
  source: HTMLCanvasElement;
  quad: Quad;
}

const SUPPORTED_ID_TYPES = ID_TYPES.filter((t) => !(CARD_TYPES as readonly string[]).includes(t));

function renderPreview(
  p: Pick<ScanPage, 'warped' | 'rotation' | 'filter' | 'brightness' | 'contrast'>,
  mode: ScanMode
): ScanPreview {
  const rotated = rotateCanvas(p.warped, p.rotation);
  const enhanced = enhanceCanvas(rotated, p.filter, p.brightness, p.contrast);
  const limited = fitCanvas(enhanced, enhanced.width, enhanced.height, mode === 'id' ? 1100 : 1600);
  return {
    url: canvasToJpegDataUrl(limited, mode === 'id' ? 0.85 : 0.9),
    width: limited.width,
    height: limited.height,
  };
}

function smoothQuad(prev: Quad, next: Quad): Quad {
  return prev.map((p, i) => ({
    x: p.x + (next[i].x - p.x) * 0.5,
    y: p.y + (next[i].y - p.y) * 0.5,
  })) as Quad;
}

function drawQuadOverlay(ctx: CanvasRenderingContext2D, quad: Quad, w: number, h: number) {
  ctx.lineWidth = Math.max(3, w / 160);
  ctx.strokeStyle = '#a855f7';
  ctx.fillStyle = 'rgba(168, 85, 247, 0.18)';
  ctx.beginPath();
  quad.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x * w, p.y * h) : ctx.lineTo(p.x * w, p.y * h)));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

const CONFIDENCE_LABEL = { high: 'High', medium: 'Medium', low: 'Low', none: 'None' } as const;

export const ScannerPage: React.FC = () => {
  const navigate = useNavigate();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  const { addIdCard, uploadDocument } = useVault();

  const [step, setStep] = useState<Step>('capture');
  const [mode, setMode] = useState<ScanMode>('document');
  const [pages, setPages] = useState<ScanPage[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [replaceIdx, setReplaceIdx] = useState<number | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [captureWarnings, setCaptureWarnings] = useState<string[]>([]);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [tooFar, setTooFar] = useState(false);
  const tooFarRef = useRef(false);

  const [analysis, setAnalysis] = useState<'idle' | 'running' | 'done' | 'failed'>('idle');
  const [classification, setClassification] = useState<ScanClassification | null>(null);
  const [destination, setDestination] = useState<ScanDestination | null>(null);
  const [title, setTitle] = useState('');
  const [idType, setIdType] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [holderName, setHolderName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Refs so async analysis respects choices the user already made.
  const destinationTouchedRef = useRef(false);
  const titleTouchedRef = useRef(false);
  const analyzedPageIdRef = useRef<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const viewCanvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<HTMLCanvasElement | null>(null);
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const [flashMode, setFlashMode] = useState<'off' | 'on' | 'auto'>('off');
  const [torchSupported, setTorchSupported] = useState(false);
  const liveQuadRef = useRef<Quad | null>(null);

  const adjustCanvasRef = useRef<HTMLCanvasElement>(null);
  const adjustBoxRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<number | null>(null);

  // Live camera with edge overlay (capture step only).
  useEffect(() => {
    if (step !== 'capture') return;
    const video = videoRef.current;
    const view = viewCanvasRef.current;
    if (!video || !view || !navigator.mediaDevices?.getUserMedia) {
      setCameraError('Live camera is not available here. Use the photo buttons below.');
      return;
    }
    let cancelled = false;
    let stream: MediaStream | null = null;
    let timer: number | null = null;

    navigator.mediaDevices
      .getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      })
      .then(async (s) => {
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        const track = s.getVideoTracks()[0] ?? null;
        trackRef.current = track;
        const caps = track?.getCapabilities?.() as { torch?: boolean } | undefined;
        setTorchSupported(Boolean(caps?.torch));
        video.srcObject = s;
        await video.play();
        const frame = createCanvas(video.videoWidth || 1280, video.videoHeight || 960);
        frameRef.current = frame;
        setCameraError(null);
        timer = window.setInterval(() => {
          if (video.readyState < 2) return;
          const fctx = frame.getContext('2d')!;
          fctx.drawImage(video, 0, 0, frame.width, frame.height);
          const detected = detectDocumentQuad(frame);
          const prev = liveQuadRef.current;
          liveQuadRef.current = detected ? (prev ? smoothQuad(prev, detected) : detected) : null;
          // Warn when the detected card or page covers less than ~60% of the frame width.
          const q = liveQuadRef.current;
          const far = q ? Math.max(...q.map((p) => p.x)) - Math.min(...q.map((p) => p.x)) < 0.6 : false;
          if (far !== tooFarRef.current) {
            tooFarRef.current = far;
            setTooFar(far);
          }
          if (view.width !== frame.width || view.height !== frame.height) {
            view.width = frame.width;
            view.height = frame.height;
          }
          const vctx = view.getContext('2d')!;
          vctx.drawImage(frame, 0, 0);
          if (liveQuadRef.current) drawQuadOverlay(vctx, liveQuadRef.current, view.width, view.height);
        }, 250);
      })
      .catch(() => {
        setCameraError('Camera permission was denied or no camera was found. Use the photo buttons below.');
      });

    return () => {
      cancelled = true;
      if (timer !== null) window.clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
      trackRef.current = null;
      setTorchSupported(false);
      frameRef.current = null;
      tooFarRef.current = false;
      setTooFar(false);
    };
  }, [step]);

  // Draw the source image for manual corner adjustment.
  useEffect(() => {
    if (step !== 'adjust' || !draft) return;
    const c = adjustCanvasRef.current;
    if (!c) return;
    c.width = draft.source.width;
    c.height = draft.source.height;
    c.getContext('2d')!.drawImage(draft.source, 0, 0);
    // Only the source image should reset the canvas; corner moves do not need a redraw.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, draft?.source]);

  // Run on-device OCR and classification once per first page.
  useEffect(() => {
    if (step !== 'review' || pages.length === 0) return;
    const first = pages[0];
    if (analyzedPageIdRef.current === first.id) return;
    analyzedPageIdRef.current = first.id;
    void runAnalysis(first);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, pages]);

  const runAnalysis = async (page: ScanPage) => {
    setAnalysis('running');
    try {
      const fields = await runLocalIdOcr(page.preview.url);
      // The raw OCR text stays in memory only: it is not stored or logged.
      const result = classifyScan(fields.rawText);
      setClassification(result);
      setAnalysis('done');

      if (mode === 'id') {
        setDestination('ids');
      } else if (!destinationTouchedRef.current) {
        setDestination(result.destination);
      }
      if (!titleTouchedRef.current) setTitle(result.suggestedTitle);
      if (result.idType) setIdType(result.idType);
      if (result.idFields.idNumber) setIdNumber((prev) => prev || result.idFields.idNumber || '');
      if (result.idFields.fullName) setHolderName((prev) => prev || result.idFields.fullName || '');
    } catch {
      setAnalysis('failed');
      setClassification(null);
      if (!destinationTouchedRef.current && mode !== 'id') setDestination(null);
      if (!titleTouchedRef.current) setTitle(`Scanned document ${new Date().toLocaleDateString()}`);
    }
  };

  const beginCrop = (source: HTMLCanvasElement, quad: Quad | null) => {
    setDraft({ source, quad: quad ?? detectDocumentQuad(source) ?? DEFAULT_QUAD });
    setCaptureWarnings(
      (() => {
        const q = assessCapture(source);
        const w: string[] = [];
        if (q.blurry) w.push('The image looks blurry. Retake it in better focus if the text is hard to read.');
        if (q.dark) w.push('The image is dark. Try better lighting or turn on the flash.');
        return w;
      })()
    );
    setStep('adjust');
  };

  const captureLive = () => {
    const frame = frameRef.current;
    if (!frame) return;
    const source = fitCanvas(frame, frame.width, frame.height, 1600);
    beginCrop(source, liveQuadRef.current);
  };

  const onFilePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const source = await fileToCanvas(file, 1600);
      beginCrop(source, null);
    } catch {
      setError('That file could not be opened as an image.');
    }
  };

  const onAdjustPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const i = dragRef.current;
    const box = adjustBoxRef.current;
    if (i === null || !box) return;
    const r = box.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    setDraft((d) => (d ? { ...d, quad: d.quad.map((p, j) => (j === i ? { x, y } : p)) as Quad } : d));
  };

  const confirmCrop = () => {
    if (!draft) return;
    const warped = warpPerspective(draft.source, draft.quad, 1600);
    const base = {
      warped,
      rotation: 0,
      filter: (mode === 'id' ? 'auto' : 'document') as EnhanceFilter,
      brightness: 0,
      contrast: 0,
    };
    const page: ScanPage = {
      id: crypto.randomUUID(),
      source: draft.source,
      quad: draft.quad,
      ...base,
      preview: renderPreview(base, mode),
    };
    const next =
      replaceIdx !== null && replaceIdx < pages.length
        ? pages.map((p, i) => (i === replaceIdx ? page : p))
        : [...pages, page];
    setPages(next);
    setActiveIdx(replaceIdx !== null && replaceIdx < pages.length ? replaceIdx : next.length - 1);
    setReplaceIdx(null);
    setDraft(null);
    setStep('review');
  };

  const updateActive = (patch: Partial<Pick<ScanPage, 'rotation' | 'filter' | 'brightness' | 'contrast'>>) => {
    setPages((prev) =>
      prev.map((p, i) => {
        if (i !== activeIdx) return p;
        const merged = { ...p, ...patch };
        return { ...merged, preview: renderPreview(merged, mode) };
      })
    );
  };

  const startCapture = (replace: number | null) => {
    setReplaceIdx(replace);
    setDraft(null);
    setError(null);
    setStep('capture');
  };

  const resetAll = () => {
    setPages([]);
    setActiveIdx(0);
    setReplaceIdx(null);
    setClassification(null);
    setAnalysis('idle');
    setDestination(null);
    setTitle('');
    setIdType('');
    setIdNumber('');
    setHolderName('');
    destinationTouchedRef.current = false;
    titleTouchedRef.current = false;
    analyzedPageIdRef.current = null;
    setStep('capture');
  };

  const removePage = (idx: number) => {
    const next = pages.filter((_, i) => i !== idx);
    if (next.length === 0) {
      resetAll();
      return;
    }
    setPages(next);
    setActiveIdx(Math.min(activeIdx, next.length - 1));
  };

  const canSave =
    !saving &&
    pages.length > 0 &&
    (mode !== 'id' || pages.length >= 2) &&
    destination !== null &&
    (destination === 'docs' ? title.trim().length > 0 : idType.trim().length > 0);

  const handleSave = async () => {
    if (!canSave || destination === null) return;
    setSaving(true);
    setError(null);
    try {
      if (destination === 'ids') {
        const usesSuggestedFields = classification?.idType === idType;
        await addIdCard({
          idType,
          idNumber: idNumber.trim(),
          fullName: holderName.trim(),
          issueDate: usesSuggestedFields ? classification?.idFields.issueDate : undefined,
          expiryDate: usesSuggestedFields ? classification?.idFields.expiryDate : undefined,
          issuingAgency: usesSuggestedFields ? classification?.idFields.issuingAgency : undefined,
          frontImageBase64: pages[0].preview.url,
          backImageBase64: pages[1]?.preview.url,
          notes: '',
        });
        navigate('/ids');
      } else {
        const images: ScanPageImage[] = pages.map((p) => ({
          dataUrl: p.preview.url,
          width: p.preview.width,
          height: p.preview.height,
        }));
        const file = buildScanFile(images, title.trim());
        const category = classification?.docsCategory ?? 'Other';
        await uploadDocument(file, category, [], title.trim());
        navigate('/documents');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The scan could not be saved.');
      setSaving(false);
    }
  };

  const activePage = pages[activeIdx];

  return (
    <div className="space-y-5 pt-4 pb-0 animate-fade-in max-w-3xl mx-auto">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => (step === 'capture' && pages.length === 0 ? navigate(-1) : step === 'adjust' ? setStep(pages.length ? 'review' : 'capture') : step === 'review' ? startCapture(null) : navigate(-1))}
          className="p-2 rounded-xl bg-white dark:bg-navy-900 hover:bg-slate-100 dark:hover:bg-navy-800"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-xl font-extrabold flex items-center gap-2">
            <ScanLine className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            Smart Scanner
          </h1>
          <p className="text-xs text-slate-500">Edges, cropping, and text recognition</p>
        </div>
      </div>

      {step === 'capture' && (
        <section className="space-y-4">
          {pages.length === 0 && (
            <div className="inline-flex rounded-xl bg-white dark:bg-navy-900 p-0.5">
              {(
                [
                  { id: 'document', label: 'Document' },
                  { id: 'id', label: 'ID card (front & back)' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors',
                    mode === m.id ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>
          )}

          {mode === 'id' ? (
            <p className="text-sm font-semibold text-purple-700 dark:text-purple-300">
              {pages.length === 0
                ? 'Step 1 of 2: Scan the FRONT of the ID'
                : 'Step 2 of 2: Scan the BACK of the same ID'}
              <span className="block text-xs font-normal text-slate-500">Both sides are saved as one ID record.</span>
            </p>
          ) : (
            <p className="text-xs text-slate-500">
              Hold the page flat in good light. Scan more pages to build one multi-page file.
            </p>
          )}

          <div className="relative w-full h-[52vh] min-h-[280px] rounded-2xl overflow-hidden bg-black">
            <video ref={videoRef} muted playsInline className="absolute w-px h-px opacity-0 pointer-events-none" />
            <canvas ref={viewCanvasRef} className="w-full h-full object-contain" />
            {torchSupported && !cameraError && (
              <button
                type="button"
                onClick={async () => {
                  const next: 'off' | 'on' | 'auto' =
                    flashMode === 'off' ? 'on' : flashMode === 'on' ? 'auto' : 'off';
                  setFlashMode(next);
                  const track = trackRef.current;
                  if (!track) return;
                  let enable = next === 'on';
                  if (next === 'auto' && frameRef.current) {
                    const ctx = frameRef.current.getContext('2d');
                    if (ctx) {
                      const { data } = ctx.getImageData(
                        0,
                        0,
                        Math.min(64, frameRef.current.width),
                        Math.min(64, frameRef.current.height)
                      );
                      let sum = 0;
                      for (let i = 0; i < data.length; i += 4) {
                        sum += (data[i] + data[i + 1] + data[i + 2]) / 3;
                      }
                      enable = sum / (data.length / 4) < 75;
                    }
                  }
                  try {
                    await track.applyConstraints({
                      advanced: [{ torch: enable } as MediaTrackConstraintSet],
                    });
                  } catch {
                    // Ignore if device rejects torch constraint
                  }
                }}
                aria-label={`Flash ${flashMode}`}
                className={`absolute top-3 right-3 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold backdrop-blur-md transition-colors ${
                  flashMode === 'off'
                    ? 'bg-black/55 text-white/90'
                    : flashMode === 'on'
                    ? 'bg-amber-500 text-white shadow'
                    : 'bg-purple-600 text-white shadow'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                {flashMode === 'off' ? 'Light Off' : flashMode === 'on' ? 'Light On' : 'Auto'}
              </button>
            )}
            <div
              aria-hidden="true"
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 border-2 border-dashed border-white/80 rounded-xl pointer-events-none"
              style={
                mode === 'id'
                  ? { width: '82%', aspectRatio: '1.586 / 1' }
                  : { height: '80%', aspectRatio: '0.707 / 1' }
              }
            />
            {tooFar && (
              <div className="absolute inset-x-0 bottom-3 flex justify-center pointer-events-none">
                <span className="px-3 py-1.5 rounded-full bg-amber-500 text-white text-xs font-semibold shadow">
                  Move closer: the card or page fills less than 60% of the frame
                </span>
              </div>
            )}
          </div>

          {cameraError && (
            <p className="flex items-start gap-2 text-xs text-amber-600 dark:text-amber-400">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {cameraError}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={captureLive}
              disabled={!!cameraError}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white text-sm font-semibold disabled:opacity-40"
            >
              <Camera className="w-4 h-4" /> Capture
            </button>
            <div className="grid grid-cols-2 gap-2.5 w-full">
            <label className="inline-flex items-center justify-center gap-2 px-3 py-3 rounded-xl bg-white dark:bg-navy-900 text-xs sm:text-sm font-semibold cursor-pointer">
              <Camera className="w-4 h-4 shrink-0" /> Take photo
              <input type="file" accept="image/*" capture="environment" onChange={onFilePicked} className="hidden" />
            </label>
            <label className="inline-flex items-center justify-center gap-2 px-3 py-3 rounded-xl bg-white dark:bg-navy-900 text-xs sm:text-sm font-semibold cursor-pointer">
              <ImagePlus className="w-4 h-4 shrink-0" /> From gallery
              <input type="file" accept="image/*" onChange={onFilePicked} className="hidden" />
            </label>
            </div>
          </div>

          {pages.length > 0 && (
            <button
              type="button"
              onClick={() => setStep('review')}
              className="w-full px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
            >
              Review {pages.length} scanned {pages.length === 1 ? 'page' : 'pages'}
            </button>
          )}
          {error && <p className="text-xs text-rose-500">{error}</p>}
        </section>
      )}

      {step === 'adjust' && draft && (
        <section className="space-y-4">
          <p className="text-xs text-slate-500">
            Drag the four corners onto the edges of the document. Auto-crop and perspective correction apply when you continue.
          </p>
          {captureWarnings.map((w) => (
            <p key={w} className="flex items-start gap-2 text-xs text-amber-600 dark:text-amber-400">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {w}
            </p>
          ))}
          <div
            ref={adjustBoxRef}
            onPointerMove={onAdjustPointerMove}
            onPointerUp={() => (dragRef.current = null)}
            onPointerCancel={() => (dragRef.current = null)}
            className="relative select-none touch-none rounded-2xl overflow-hidden bg-black"
          >
            <canvas ref={adjustCanvasRef} className="block w-full h-auto" />
            <svg viewBox="0 0 1 1" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none">
              <polygon
                points={draft.quad.map((p) => `${p.x},${p.y}`).join(' ')}
                fill="rgba(168,85,247,0.18)"
                stroke="#a855f7"
                strokeWidth="0.004"
              />
            </svg>
            {draft.quad.map((p, i) => (
              <div
                key={i}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  dragRef.current = i;
                }}
                className="absolute w-8 h-8 -translate-x-1/2 -translate-y-1/2 rounded-full bg-purple-500/80 border-2 border-white shadow-lg touch-none"
                style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}
              />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setDraft({ ...draft, quad: detectDocumentQuad(draft.source) ?? DEFAULT_QUAD })}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-navy-900 text-sm font-semibold"
            >
              <RefreshCw className="w-4 h-4" /> Auto detect
            </button>
            <button
              type="button"
              onClick={confirmCrop}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
            >
              <Crop className="w-4 h-4" /> Crop &amp; continue
            </button>
          </div>
        </section>
      )}

      {step === 'review' && activePage && (
        <section className="space-y-5">
          {mode === 'id' && (
            <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
              {(['Front', 'Back'] as const).map((side, i) => (
                <div
                  key={side}
                  className={cn(
                    'px-3 py-2 rounded-xl',
                    pages[i]
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                      : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                  )}
                >
                  {side}: {pages[i] ? 'Captured' : 'Missing'}
                </div>
              ))}
            </div>
          )}

          <div className="flex gap-2 overflow-x-auto pb-1">
            {pages.map((p, i) => (
              <div key={p.id} className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveIdx(i)}
                  className={cn(
                    'block w-20 h-24 rounded-lg overflow-hidden bg-white dark:bg-navy-900 ring-2',
                    i === activeIdx ? 'ring-purple-500' : 'ring-transparent'
                  )}
                  aria-label={`Page ${i + 1}`}
                >
                  <img src={p.preview.url} alt="" className="w-full h-full object-cover" />
                </button>
                <span className="absolute bottom-1 left-1 text-[10px] px-1.5 rounded bg-black/60 text-white">
                  {mode === 'id' ? (i === 0 ? 'Front' : 'Back') : i + 1}
                </span>
                <button
                  type="button"
                  onClick={() => removePage(i)}
                  className="absolute -top-1.5 -right-1.5 p-1 rounded-full bg-rose-500 text-white"
                  aria-label={`Remove page ${i + 1}`}
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>

          <div className="rounded-2xl overflow-hidden bg-slate-200 dark:bg-navy-950 flex items-center justify-center">
            <img src={activePage.preview.url} alt="Scanned preview" className="max-h-[60vh] w-auto object-contain" />
          </div>

          <div className="space-y-3 p-4 rounded-2xl bg-white dark:bg-navy-900">
            <div className="flex flex-wrap gap-2">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => updateActive({ filter: f.id })}
                  className={cn(
                    'px-3 py-1.5 rounded-full text-xs font-semibold',
                    activePage.filter === f.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-navy-850 text-slate-600 dark:text-slate-300'
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <label className="block text-xs text-slate-500">
              Brightness
              <input
                type="range"
                min={-60}
                max={60}
                value={activePage.brightness}
                onChange={(e) => updateActive({ brightness: Number(e.target.value) })}
                className="w-full"
              />
            </label>
            <label className="block text-xs text-slate-500">
              Contrast
              <input
                type="range"
                min={-60}
                max={60}
                value={activePage.contrast}
                onChange={(e) => updateActive({ contrast: Number(e.target.value) })}
                className="w-full"
              />
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => updateActive({ rotation: (activePage.rotation + 90) % 360 })}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-850 text-xs font-semibold"
              >
                <RotateCw className="w-3.5 h-3.5" /> Rotate
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraft({ source: activePage.source, quad: activePage.quad });
                  setReplaceIdx(activeIdx);
                  setStep('adjust');
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-850 text-xs font-semibold"
              >
                <Crop className="w-3.5 h-3.5" /> Re-crop
              </button>
              <button
                type="button"
                onClick={() => startCapture(activeIdx)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-850 text-xs font-semibold"
              >
                <Camera className="w-3.5 h-3.5" /> Retake
              </button>
            </div>
          </div>

          <div className="space-y-2 p-4 rounded-2xl bg-white dark:bg-navy-900 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] uppercase tracking-wider text-slate-500">Detected</span>
              {classification && analysis === 'done' && classification.confidence !== 'none' && (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">
                  Confidence: {CONFIDENCE_LABEL[classification.confidence]}
                </span>
              )}
            </div>
            {analysis === 'running' && (
              <p className="flex items-center gap-2 text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin" /> Reading text on this device…
              </p>
            )}
            {analysis === 'failed' && (
              <p className="text-amber-600 dark:text-amber-400">
                Text recognition is unavailable. Choose the destination and type manually.
              </p>
            )}
            {analysis === 'done' && <p className="font-semibold">{classification?.label}</p>}
            {analysis === 'idle' && <p className="text-slate-500">Not analyzed yet.</p>}
            {analysis !== 'running' && (
              <button
                type="button"
                onClick={() => runAnalysis(pages[0])}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400"
              >
                Analyze again
              </button>
            )}
          </div>

          <div className="space-y-3 p-4 rounded-2xl bg-white dark:bg-navy-900">
            {mode === 'document' ? (
              <>
                <p className="text-[11px] uppercase tracking-wider text-slate-500">Save to</p>
                <div className="grid grid-cols-2 gap-2">
                  {(['ids', 'docs'] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={destination === d}
                      onClick={() => {
                        destinationTouchedRef.current = true;
                        setDestination(d);
                      }}
                      className={cn(
                        'px-3 py-2.5 rounded-xl text-sm font-semibold',
                        destination === d
                          ? 'bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white'
                          : 'bg-slate-100 dark:bg-navy-850 text-slate-600 dark:text-slate-300'
                      )}
                    >
                      {d === 'ids' ? 'IDs' : 'Docs'}
                    </button>
                  ))}
                </div>
                {destination === null && (
                  <p className="text-xs text-amber-600 dark:text-amber-400">
                    Document detected — Choose where to save.
                  </p>
                )}
              </>
            ) : (
              <p className="text-xs text-slate-500">This scan will be saved to Digital IDs as one record.</p>
            )}

            {destination === 'docs' && (
              <label className="block text-xs text-slate-500">
                Document name
                <input
                  type="text"
                  value={title}
                  onChange={(e) => {
                    titleTouchedRef.current = true;
                    setTitle(e.target.value);
                  }}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-purple-500"
                />
              </label>
            )}

            {destination === 'ids' && (
              <div className="space-y-3">
                <label className="block text-xs text-slate-500">
                  ID type
                  <select
                    value={idType}
                    onChange={(e) => setIdType(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm text-slate-900 dark:text-slate-100 outline-none"
                  >
                    <option value="">Choose ID type…</option>
                    {SUPPORTED_ID_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs text-slate-500">
                  Holder name
                  <input
                    type="text"
                    value={holderName}
                    onChange={(e) => setHolderName(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm text-slate-900 dark:text-slate-100 outline-none"
                  />
                </label>
                <label className="block text-xs text-slate-500">
                  ID number
                  <input
                    type="text"
                    value={idNumber}
                    onChange={(e) => setIdNumber(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm text-slate-900 dark:text-slate-100 outline-none font-mono"
                  />
                </label>
              </div>
            )}

            {mode === 'id' && pages.length < 2 && (
              <button
                type="button"
                onClick={() => startCapture(null)}
                className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-navy-850 border border-dashed border-purple-400/60 text-sm font-semibold text-purple-700 dark:text-purple-300"
              >
                Scan back side
              </button>
            )}
            {mode === 'document' && (
              <button
                type="button"
                onClick={() => startCapture(null)}
                className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-navy-850 border border-dashed border-purple-400/60 text-sm font-semibold text-purple-700 dark:text-purple-300"
              >
                Add another page
              </button>
            )}
          </div>

          {error && <p className="text-xs text-rose-500">{error}</p>}

          <button
            type="button"
            onClick={handleSave}
            disabled={!canSave}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white text-sm font-semibold disabled:opacity-40"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {destination === 'ids' ? 'Save to IDs' : destination === 'docs' ? 'Save to Docs' : 'Choose a destination to save'}
          </button>
        </section>
      )}
    </div>
  );
};
