'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Download,
  Type,
  PenTool,
  Loader2,
  Trash2,
  Move,
  ChevronLeft,
  ChevronRight,
  Check,
  Undo2,
  Calendar,
  CheckSquare,
  RefreshCw,
} from 'lucide-react';
import { UnicornFrame } from './components/UnicornFrame';

type PlacedText = { x: number; y: number; text: string; size: number; id: number; page: number };
type PlacedSignature = { x: number; y: number; width: number; height: number; dataUrl: string; id: number; page: number };

export default function PDFKillerApp() {
  const [file, setFile] = useState<File | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [editMode, setEditMode] = useState<'text' | 'draw' | 'date' | 'check' | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [numPages, setNumPages] = useState(0);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [pdfProxy, setPdfProxy] = useState<any>(null);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [activeType, setActiveType] = useState<'text' | 'sig' | null>(null);
  const [placedTexts, setPlacedTexts] = useState<PlacedText[]>([]);
  const [placedSignatures, setPlacedSignatures] = useState<PlacedSignature[]>([]);
  const [hasDrawnAnything, setHasDrawnAnything] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef(false);
  const strokeHistoryRef = useRef<string[]>([]);
  const globalBoundsRef = useRef<{ minX: number; minY: number; maxX: number; maxY: number } | null>(null);
  const activeDragRef = useRef<{ id: number; type: 'text' | 'sig'; startX: number; startY: number; elem: HTMLElement | null } | null>(null);

  const getCanvasPoint = (canvas: HTMLCanvasElement, clientX: number, clientY: number) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
  };

  const renderPage = async (pageNum: number, proxy = pdfProxy) => {
    if (!proxy || !canvasRef.current || typeof window === 'undefined') return;
    setIsAnalyzing(true);
    try {
      const page = await proxy.getPage(pageNum);
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d')!;
      const viewport = page.getViewport({ scale: 2.5 });
      canvas.height = viewport.height;
      canvas.width = viewport.width;
      await page.render({ canvasContext: context, viewport }).promise;
    } catch (error) {
      console.error(error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  useEffect(() => {
    if (!canvasRef.current || !drawCanvasRef.current) return;
    const obs = new ResizeObserver(() => {
      if (!canvasRef.current || !drawCanvasRef.current) return;
      drawCanvasRef.current.width = canvasRef.current.width;
      drawCanvasRef.current.height = canvasRef.current.height;
    });
    obs.observe(canvasRef.current);
    return () => obs.disconnect();
  }, [file]);

  useEffect(() => {
    if (editMode !== 'draw' && drawCanvasRef.current) {
      drawCanvasRef.current.getContext('2d')!.clearRect(0, 0, drawCanvasRef.current.width, drawCanvasRef.current.height);
      strokeHistoryRef.current = [];
      globalBoundsRef.current = null;
      setHasDrawnAnything(false);
    }
  }, [editMode]);

  const loadPdfFile = async (uploadedFile: File) => {
    setErrorMsg(null);
    setIsAnalyzing(true);
    setFile(uploadedFile);
    setPlacedTexts([]);
    setPlacedSignatures([]);
    setCurrentPage(1);
    setEditMode(null);
    try {
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
      const arrayBuffer = await uploadedFile.arrayBuffer();
      const loadingTask = pdfjs.getDocument({
        data: arrayBuffer,
        cMapUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version}/cmaps/`,
        cMapPacked: true,
      });
      const pdf = await loadingTask.promise;
      setPdfProxy(pdf);
      setNumPages(pdf.numPages);
      setTimeout(() => void renderPage(1, pdf), 40);
    } catch (error) {
      console.error(error);
      setErrorMsg('Could not open PDF file. Make sure it is not password protected.');
      setFile(null);
      setIsAnalyzing(false);
    }
  };

  const changePage = (offset: number) => {
    const newPage = currentPage + offset;
    if (newPage >= 1 && newPage <= numPages) {
      setEditMode(null);
      setCurrentPage(newPage);
      setActiveId(null);
      setActiveType(null);
      void renderPage(newPage);
    }
  };

  const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (editMode !== 'draw' || !drawCanvasRef.current) return;
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    strokeHistoryRef.current.push(drawCanvasRef.current.toDataURL());
    isDrawing.current = true;
    const { x, y } = getCanvasPoint(drawCanvasRef.current, e.clientX, e.clientY);
    const ctx = drawCanvasRef.current.getContext('2d')!;
    ctx.beginPath();
    ctx.moveTo(x, y);
    if (!globalBoundsRef.current) {
      globalBoundsRef.current = { minX: x, minY: y, maxX: x, maxY: y };
    }
  };

  const duringDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing.current || editMode !== 'draw' || !drawCanvasRef.current) return;
    const { x, y } = getCanvasPoint(drawCanvasRef.current, e.clientX, e.clientY);
    const ctx = drawCanvasRef.current.getContext('2d')!;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000';
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
    const b = globalBoundsRef.current!;
    b.minX = Math.min(b.minX, x);
    b.minY = Math.min(b.minY, y);
    b.maxX = Math.max(b.maxX, x);
    b.maxY = Math.max(b.maxY, y);
  };

  const endDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing.current) return;
    isDrawing.current = false;
    (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    setHasDrawnAnything(true);
  };

  const handleUndo = () => {
    if (!drawCanvasRef.current || strokeHistoryRef.current.length === 0) return;
    const prev = strokeHistoryRef.current.pop()!;
    const ctx = drawCanvasRef.current.getContext('2d')!;
    const img = new window.Image();
    img.src = prev;
    img.onload = () => {
      ctx.clearRect(0, 0, drawCanvasRef.current!.width, drawCanvasRef.current!.height);
      ctx.drawImage(img, 0, 0);
    };
    if (strokeHistoryRef.current.length === 0) {
      setHasDrawnAnything(false);
      globalBoundsRef.current = null;
    }
  };

  const handleDone = () => {
    if (!drawCanvasRef.current || !canvasRef.current || !globalBoundsRef.current) return;
    const b = globalBoundsRef.current;
    const pad = 16;
    const bx = Math.max(0, b.minX - pad);
    const by = Math.max(0, b.minY - pad);
    const bw = Math.min(drawCanvasRef.current.width - bx, b.maxX - b.minX + pad * 2);
    const bh = Math.min(drawCanvasRef.current.height - by, b.maxY - b.minY + pad * 2);

    const cropCanvas = document.createElement('canvas');
    cropCanvas.width = bw;
    cropCanvas.height = bh;
    cropCanvas.getContext('2d')!.drawImage(drawCanvasRef.current, bx, by, bw, bh, 0, 0, bw, bh);
    const dataUrl = cropCanvas.toDataURL();

    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = rect.width / canvasRef.current.width;
    const scaleY = rect.height / canvasRef.current.height;

    const newSig: PlacedSignature = {
      id: Date.now(),
      page: currentPage,
      dataUrl,
      x: bx * scaleX,
      y: by * scaleY,
      width: bw * scaleX,
      height: bh * scaleY,
    };

    setPlacedSignatures((prev) => [...prev, newSig]);
    setActiveId(newSig.id);
    setActiveType('sig');
    setEditMode(null);
  };

  const handleDragEnd = (e: React.PointerEvent) => {
    if (!activeDragRef.current) return;
    const { id, type, startX, startY, elem } = activeDragRef.current;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (elem) elem.style.transform = 'none';
    if (type === 'text') {
      setPlacedTexts((prev) =>
        prev.map((t) => (t.id === id ? { ...t, x: t.x + dx, y: t.y + dy } : t))
      );
    } else {
      setPlacedSignatures((prev) =>
        prev.map((s) => (s.id === id ? { ...s, x: s.x + dx, y: s.y + dy } : s))
      );
    }
    activeDragRef.current = null;
    if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    }
  };

  const finalizeAndDownload = async () => {
    if (!file || !pdfProxy || typeof window === 'undefined') return;
    setIsAnalyzing(true);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const pdfDoc = await PDFDocument.create();
      const displayRect = canvasRef.current?.getBoundingClientRect();
      const displayWidth = displayRect?.width || 1;
      const displayHeight = displayRect?.height || 1;

      for (let i = 1; i <= numPages; i++) {
        const page = await pdfProxy.getPage(i);
        const viewport = page.getViewport({ scale: 2.5 });
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = viewport.width;
        tempCanvas.height = viewport.height;
        const tempCtx = tempCanvas.getContext('2d')!;
        await page.render({ canvasContext: tempCtx, viewport }).promise;

        const scaleX = tempCanvas.width / displayWidth;
        const scaleY = tempCanvas.height / displayHeight;

        const sigsForPage = placedSignatures.filter((s) => s.page === i);
        for (const sig of sigsForPage) {
          const img = new window.Image();
          img.src = sig.dataUrl;
          await new Promise<void>((res) => {
            img.onload = () => {
              tempCtx.drawImage(
                img,
                sig.x * scaleX,
                sig.y * scaleY,
                sig.width * scaleX,
                sig.height * scaleY
              );
              res();
            };
          });
        }

        placedTexts
          .filter((t) => t.page === i)
          .forEach((t) => {
            if (!t.text.trim()) return;
            tempCtx.font = `bold ${t.size * scaleX}px Arial, sans-serif`;
            tempCtx.fillStyle = 'black';
            tempCtx.textBaseline = 'top';
            tempCtx.textAlign = 'left';
            tempCtx.fillText(t.text, t.x * scaleX, t.y * scaleY);
          });

        const imgData = tempCanvas.toDataURL('image/png', 1.0);
        const img = await pdfDoc.embedPng(imgData);
        const newPage = pdfDoc.addPage([img.width / 2.5, img.height / 2.5]);
        newPage.drawImage(img, {
          x: 0,
          y: 0,
          width: newPage.getWidth(),
          height: newPage.getHeight(),
        });
      }

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes as BlobPart], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Signed_${file.name}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setSavedFeedback(true);
      setTimeout(() => setSavedFeedback(false), 2400);
    } catch (error) {
      console.error(error);
      setErrorMsg('PDF export failed. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div
      dir="ltr"
      className="relative z-10 min-h-[100dvh] bg-black text-[#f4f4f6] flex flex-col"
      style={{ WebkitTextSizeAdjust: 'none' } as React.CSSProperties}
      onPointerMove={(e) => {
        if (activeDragRef.current) {
          const { startX, startY, elem } = activeDragRef.current;
          if (elem) elem.style.transform = `translate(${e.clientX - startX}px, ${e.clientY - startY}px)`;
        }
      }}
      onPointerUp={handleDragEnd}
      onPointerCancel={handleDragEnd}
    >
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept="application/pdf"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void loadPdfFile(f);
          e.target.value = '';
        }}
        aria-label="Upload PDF document"
      />

      <section
        aria-label="PDF Killer Form Filler & Contract Signer"
        className="h-[100dvh] min-h-[620px] w-full flex flex-col pt-[72px] px-3 pb-3 sm:px-5 sm:pb-5"
      >
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingFile(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) {
              setIsDraggingFile(false);
            }
          }}
          onDrop={(e) => {
            e.preventDefault();
            setIsDraggingFile(false);
            const f = e.dataTransfer.files?.[0];
            if (f && f.name.toLowerCase().endsWith('.pdf')) void loadPdfFile(f);
          }}
          className="relative flex-1 w-full rounded-[6px] bg-[#040407] overflow-hidden flex flex-col"
        >
          <UnicornFrame mode={file ? 'editor' : 'hero'} isDraggingFile={isDraggingFile} />

          {!file ? (
            /* ─────────────── UPLOAD STATE ─────────────── */
            <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-6 sm:px-10">
              <div className="px-2.5 py-1 rounded-[4px] bg-[#040407]/80 border border-white/[0.11] text-[10px] sm:text-[11px] text-white/60 tracking-wide mb-5">
                <span className="text-emerald-400 mr-1.5">•</span>
                Sign Contracts · Fill Forms · Zero Uploads
              </div>

              <h1 className="text-[32px] sm:text-[52px] md:text-[58px] font-medium tracking-[-0.035em] leading-[1.05] text-white max-w-[680px]">
                <span className="hidden sm:inline">
                  Fill &amp; Sign Any PDF
                  <br />
                  in One{' '}
                  <span className="font-editorial font-normal text-[58px] md:text-[66px] tracking-normal text-emerald-50">
                    Drop
                  </span>
                </span>
                <span className="sm:hidden">
                  Sign Any PDF in
                  <br />
                  One{' '}
                  <span className="font-editorial font-normal text-[38px] tracking-normal text-emerald-50">
                    Drop
                  </span>
                </span>
              </h1>

              <p className="mt-3.5 text-[12px] sm:text-[14px] text-white/45 max-w-[440px] leading-relaxed">
                Add typed text, freehand signatures, dates, and checkmarks to contracts and split sheets — 100% private in browser.
              </p>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-7 px-6 py-2.5 rounded-[5px] bg-[#22c55e] hover:bg-[#4ade80] active:bg-[#16a34a] text-black text-[13px] font-semibold tracking-[-0.01em] transition-colors cursor-pointer"
              >
                Upload PDF
              </button>

              <p className="mt-4 font-mono text-[10px] tracking-[0.14em] uppercase text-white/30">
                {isDraggingFile
                  ? 'Drop PDF document to open'
                  : 'PDF CONTRACTS · FORMS · SPLIT SHEETS — or drop anywhere'}
              </p>

              {errorMsg && (
                <div className="mt-4 px-3 py-1.5 rounded-[4px] bg-red-500/10 border border-red-500/30 text-[11px] text-red-300">
                  {errorMsg}
                </div>
              )}
            </div>
          ) : (
            /* ─────────────── ACTIVE PDF SIGNING WORKSPACE ─────────────── */
            <div className="relative z-10 flex flex-col flex-1 justify-between px-4 py-5 md:px-10 md:py-7 min-h-0 gap-2.5">
              {/* Top Workspace Bar */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-2.5 py-1 rounded-[4px] bg-[#0b0b0f]/90 hover:bg-white/[0.09] border border-white/[0.1] text-[10px] sm:text-[11px] text-white/75 flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span className="hidden sm:inline">New PDF</span>
                  </button>
                  <div className="flex items-center gap-1.5 bg-[#0b0b0f]/90 px-2.5 py-1 rounded-[4px] border border-white/[0.1]">
                    <button
                      type="button"
                      onClick={() => changePage(-1)}
                      disabled={currentPage === 1}
                      className="disabled:opacity-25 hover:text-emerald-400 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-mono text-[10px] text-white/75 min-w-[40px] text-center">
                      {currentPage} / {numPages || 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => changePage(1)}
                      disabled={currentPage === numPages}
                      className="disabled:opacity-25 hover:text-emerald-400 cursor-pointer"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Desktop Export CTA */}
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={finalizeAndDownload}
                  className="hidden md:flex items-center gap-1.5 px-4 py-1.5 rounded-[5px] bg-[#22c55e] hover:bg-[#4ade80] active:bg-[#16a34a] text-black text-[12px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Saving PDF…
                    </>
                  ) : savedFeedback ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Saved PDF
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5" />
                      Save &amp; Download PDF
                    </>
                  )}
                </button>
              </div>

              {/* PDF Document Stage */}
              <div
                className="flex-1 min-h-0 w-full max-w-4xl mx-auto rounded-[5px] bg-[#1a1a1f] border border-white/[0.12] relative overflow-y-auto overflow-x-hidden flex justify-center p-2 sm:p-5 overscroll-contain"
                style={{ WebkitOverflowScrolling: 'touch' }}
                onPointerDown={(e) => {
                  if (
                    !canvasRef.current ||
                    (e.target as HTMLElement).tagName === 'INPUT' ||
                    (e.target as HTMLElement).closest('button')
                  ) {
                    return;
                  }
                  if (editMode === 'text' || editMode === 'date' || editMode === 'check') {
                    const rect = canvasRef.current.getBoundingClientRect();
                    const newId = Date.now();
                    const today = new Date();
                    const dateStr = `${today.getDate().toString().padStart(2, '0')}/${(
                      today.getMonth() + 1
                    )
                      .toString()
                      .padStart(2, '0')}/${today.getFullYear()}`;
                    const initialText =
                      editMode === 'date' ? dateStr : editMode === 'check' ? '✓' : '';
                    setPlacedTexts((prev) => [
                      ...prev,
                      {
                        x: e.clientX - rect.left,
                        y: e.clientY - rect.top,
                        text: initialText,
                        size: editMode === 'check' ? 20 : 15,
                        id: newId,
                        page: currentPage,
                      },
                    ]);
                    setActiveId(newId);
                    setActiveType('text');
                    setEditMode(null);
                  } else if (editMode !== 'draw') {
                    setActiveId(null);
                    setActiveType(null);
                  }
                }}
              >
                {isAnalyzing && (
                  <div className="absolute inset-0 z-50 bg-black/65 flex items-center justify-center">
                    <Loader2 className="animate-spin text-emerald-400" size={28} />
                  </div>
                )}

                {editMode && editMode !== 'draw' && (
                  <div className="fixed md:absolute top-3 left-1/2 -translate-x-1/2 z-40 px-3 py-1 rounded-[4px] bg-emerald-500 text-black font-mono text-[10px] font-semibold pointer-events-none">
                    Tap anywhere on document to place{' '}
                    {editMode === 'date' ? 'date' : editMode === 'check' ? 'checkmark' : 'text'}
                  </div>
                )}

                <div className="relative h-max pointer-events-none">
                  <canvas
                    ref={canvasRef}
                    className="max-w-full h-auto bg-white shadow-2xl block"
                    style={{ pointerEvents: 'none' }}
                  />

                  <canvas
                    ref={drawCanvasRef}
                    className="absolute inset-0 max-w-full h-auto"
                    style={{
                      pointerEvents: editMode === 'draw' ? 'auto' : 'none',
                      touchAction: editMode === 'draw' ? 'none' : 'auto',
                      cursor: editMode === 'draw' ? 'crosshair' : 'default',
                    }}
                    onPointerDown={startDraw}
                    onPointerMove={duringDraw}
                    onPointerUp={endDraw}
                  />

                  <div className="absolute inset-0 pointer-events-none">
                    {placedSignatures
                      .filter((s) => s.page === currentPage)
                      .map((sig) => (
                        <div
                          key={sig.id}
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            setActiveId(sig.id);
                            setActiveType('sig');
                            activeDragRef.current = {
                              id: sig.id,
                              type: 'sig',
                              startX: e.clientX,
                              startY: e.clientY,
                              elem: e.currentTarget as HTMLElement,
                            };
                            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                          }}
                          style={{
                            left: sig.x,
                            top: sig.y,
                            width: sig.width,
                            height: sig.height,
                            touchAction: 'none',
                          }}
                          className={`absolute pointer-events-auto cursor-pointer transition-colors ${
                            activeId === sig.id && activeType === 'sig'
                              ? 'border-2 border-dashed border-emerald-500 bg-emerald-500/5 z-30'
                              : 'border-2 border-transparent z-20'
                          }`}
                        >
                          {activeId === sig.id && activeType === 'sig' && (
                            <div className="absolute -top-9 left-0 flex gap-1.5">
                              <div className="bg-emerald-500 p-1.5 rounded-[3px] text-black shadow-lg cursor-move touch-none flex items-center justify-center">
                                <Move size={12} />
                              </div>
                              <button
                                type="button"
                                onPointerDown={(e) => {
                                  e.stopPropagation();
                                  setPlacedSignatures((prev) => prev.filter((s) => s.id !== sig.id));
                                  setActiveId(null);
                                  setActiveType(null);
                                }}
                                className="bg-red-500 p-1.5 rounded-[3px] text-white shadow-lg touch-none flex items-center justify-center"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          )}
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={sig.dataUrl}
                            alt="signature"
                            className="w-full h-full object-contain pointer-events-none select-none"
                            draggable={false}
                          />
                        </div>
                      ))}

                    {placedTexts
                      .filter((t) => t.page === currentPage)
                      .map((t) => (
                        <div
                          key={t.id}
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            setActiveId(t.id);
                            setActiveType('text');
                            activeDragRef.current = {
                              id: t.id,
                              type: 'text',
                              startX: e.clientX,
                              startY: e.clientY,
                              elem: e.currentTarget as HTMLElement,
                            };
                            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                          }}
                          style={{ left: t.x - 12, top: t.y - 12, touchAction: 'none' }}
                          className={`absolute flex items-center p-2 transition-colors pointer-events-auto ${
                            activeId === t.id && activeType === 'text'
                              ? 'border-2 border-dashed border-emerald-500 bg-emerald-500/5 z-30'
                              : 'border-2 border-transparent z-20 cursor-pointer'
                          }`}
                        >
                          {activeId === t.id && activeType === 'text' && (
                            <div className="absolute -top-9 -left-1 flex gap-1.5">
                              <div className="bg-emerald-500 p-1.5 rounded-[3px] text-black shadow-lg cursor-move touch-none flex items-center justify-center">
                                <Move size={12} />
                              </div>
                              <button
                                type="button"
                                onPointerDown={(e) => {
                                  e.stopPropagation();
                                  setPlacedTexts((prev) => prev.filter((pt) => pt.id !== t.id));
                                  setActiveId(null);
                                  setActiveType(null);
                                }}
                                className="bg-red-500 p-1.5 rounded-[3px] text-white shadow-lg touch-none flex items-center justify-center"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          )}

                          <input
                            ref={(el) => {
                              if (el && activeId === t.id && document.activeElement !== el) {
                                setTimeout(() => el.focus({ preventScroll: true }), 10);
                              }
                            }}
                            type="text"
                            value={t.text}
                            onChange={(e) =>
                              setPlacedTexts((prev) =>
                                prev.map((pt) => (pt.id === t.id ? { ...pt, text: e.target.value } : pt))
                              )
                            }
                            className="bg-transparent border-none outline-none text-black font-bold p-0 m-0"
                            style={{
                              fontSize: `${t.size}px`,
                              lineHeight: 1.0,
                              width: `${Math.max(2, t.text.length + 1)}ch`,
                            }}
                          />

                          {activeId === t.id && activeType === 'text' && (
                            <div className="absolute -bottom-9 left-0 flex items-center gap-1.5 bg-[#0b0b0f] p-1.5 rounded-[4px] border border-white/15 shadow-xl touch-none z-50 w-max">
                              <span className="font-mono text-[8px] text-white/50 uppercase">Size</span>
                              <input
                                type="range"
                                min="8"
                                max="48"
                                value={t.size}
                                onChange={(e) =>
                                  setPlacedTexts((prev) =>
                                    prev.map((pt) =>
                                      pt.id === t.id ? { ...pt, size: parseInt(e.target.value, 10) } : pt
                                    )
                                  )
                                }
                                onPointerDown={(e) => e.stopPropagation()}
                                className="w-16 md:w-24 accent-emerald-500"
                              />
                            </div>
                          )}
                        </div>
                      ))}
                  </div>
                </div>
              </div>

              {/* Bottom Sharp Flat Dock (Tools + Mobile Export) */}
              <div className="w-full max-w-4xl mx-auto rounded-[6px] bg-[#0b0b0f]/95 border border-white/[0.11] p-2 sm:p-2.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
                <div className="flex items-center justify-center sm:justify-start gap-1.5 flex-wrap">
                  {editMode === 'draw' ? (
                    <>
                      {hasDrawnAnything && (
                        <button
                          type="button"
                          onClick={handleUndo}
                          className="px-3 py-1.5 rounded-[4px] bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.1] font-mono text-[10px] text-white/75 flex items-center gap-1.5 cursor-pointer"
                        >
                          <Undo2 className="w-3.5 h-3.5" /> Undo
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setEditMode(null)}
                        className="px-3 py-1.5 rounded-[4px] bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.09] font-mono text-[10px] text-white/55 cursor-pointer"
                      >
                        Cancel
                      </button>
                      {hasDrawnAnything && (
                        <button
                          type="button"
                          onClick={handleDone}
                          className="px-3.5 py-1.5 rounded-[4px] bg-[#22c55e] text-black font-mono text-[10px] font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" /> Place Signature
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditMode(editMode === 'text' ? null : 'text');
                          setActiveId(null);
                          setActiveType(null);
                        }}
                        className={`px-3 py-1.5 rounded-[4px] border font-mono text-[10px] sm:text-[11px] flex items-center gap-1.5 cursor-pointer ${
                          editMode === 'text'
                            ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                            : 'bg-white/[0.04] border-white/[0.08] text-white/65 hover:text-white'
                        }`}
                      >
                        <Type className="w-3.5 h-3.5" /> Text
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditMode('draw');
                          setActiveId(null);
                          setActiveType(null);
                        }}
                        className="px-3 py-1.5 rounded-[4px] bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] font-mono text-[10px] sm:text-[11px] text-white/65 hover:text-white flex items-center gap-1.5 cursor-pointer"
                      >
                        <PenTool className="w-3.5 h-3.5" /> Sign
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditMode(editMode === 'date' ? null : 'date');
                          setActiveId(null);
                          setActiveType(null);
                        }}
                        className={`px-3 py-1.5 rounded-[4px] border font-mono text-[10px] sm:text-[11px] flex items-center gap-1.5 cursor-pointer ${
                          editMode === 'date'
                            ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                            : 'bg-white/[0.04] border-white/[0.08] text-white/65 hover:text-white'
                        }`}
                      >
                        <Calendar className="w-3.5 h-3.5" /> Date
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditMode(editMode === 'check' ? null : 'check');
                          setActiveId(null);
                          setActiveType(null);
                        }}
                        className={`px-3 py-1.5 rounded-[4px] border font-mono text-[10px] sm:text-[11px] flex items-center gap-1.5 cursor-pointer ${
                          editMode === 'check'
                            ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                            : 'bg-white/[0.04] border-white/[0.08] text-white/65 hover:text-white'
                        }`}
                      >
                        <CheckSquare className="w-3.5 h-3.5" /> Check
                      </button>
                    </>
                  )}
                </div>

                <span className="hidden md:inline font-mono text-[10px] text-white/35 pr-2">
                  {placedTexts.length + placedSignatures.length} items placed · 100% private
                </span>

                {/* Mobile Export CTA */}
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={finalizeAndDownload}
                  className="md:hidden w-full py-2.5 rounded-[5px] bg-[#22c55e] active:bg-[#16a34a] text-black text-[12px] font-semibold flex items-center justify-center gap-1.5"
                >
                  {isAnalyzing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : savedFeedback ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  {savedFeedback ? 'Saved Signed PDF' : 'Save & Download PDF'}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Discreet Below-the-Fold SEO Strip */}
      <footer className="w-full bg-black border-t border-white/[0.07] px-6 py-14 sm:px-10">
        <div className="max-w-5xl mx-auto space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-5 rounded-[6px] bg-[#060609] border border-white/[0.08]">
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-emerald-400/90 mb-2">
                01 · Fast Form Filling
              </div>
              <h2 className="text-[15px] font-medium text-white mb-1.5">
                Text, Dates &amp; Checkmarks
              </h2>
              <p className="text-[12px] text-white/45 leading-relaxed">
                Click anywhere on multi-page PDF forms, split sheets, or agreements to type text, stamp today&apos;s date, or drop checkmarks with instant size control.
              </p>
            </div>
            <div className="p-5 rounded-[6px] bg-[#060609] border border-white/[0.08]">
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-emerald-400/90 mb-2">
                02 · Freehand Signatures
              </div>
              <h2 className="text-[15px] font-medium text-white mb-1.5">
                Draw, Drag &amp; Sign on Mobile or Desktop
              </h2>
              <p className="text-[12px] text-white/45 leading-relaxed">
                Sign directly on your phone screen or trackpad with smooth stroke undo, drag into exact position, and download a flattened signed PDF.
              </p>
            </div>
            <div className="p-5 rounded-[6px] bg-[#060609] border border-white/[0.08]">
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-emerald-400/90 mb-2">
                03 · Private Contracts
              </div>
              <h2 className="text-[15px] font-medium text-white mb-1.5">
                100% Client-Side Privacy
              </h2>
              <p className="text-[12px] text-white/45 leading-relaxed">
                Sensitive agreements, IDs, and artist contracts never leave your device — zero uploads, zero watermarks, zero sign-up.
              </p>
            </div>
          </div>

          <div className="pt-6 border-t border-white/[0.07] flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-white/35">
            <span>PDF Killer — Free Private PDF Form Filler &amp; Signer by deVee Studio</span>
            <a
              href="https://www.devee-music.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/50 hover:text-emerald-400 transition-colors"
            >
              More Free Tools at devee-music.com →
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
