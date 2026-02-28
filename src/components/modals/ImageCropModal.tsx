/* ═══════════════════════════════════════════════════════
   Image Crop Modal – circular crop for avatars,
   rectangular crop for banners. Drag to pan, slider to zoom.
   ═══════════════════════════════════════════════════════ */

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, ZoomIn, ZoomOut } from 'lucide-react';

interface Props {
  imageUrl: string;
  shape: 'circle' | 'rectangle';
  /** Output dimensions */
  outputWidth: number;
  outputHeight: number;
  onCrop: (croppedDataUrl: string) => void;
  onClose: () => void;
}

export const ImageCropModal: React.FC<Props> = ({
  imageUrl, shape, outputWidth, outputHeight, onCrop, onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, ox: 0, oy: 0 });
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgNatural, setImgNatural] = useState({ w: 1, h: 1 });

  // Viewport size for the crop area
  const viewW = shape === 'circle' ? 280 : 440;
  const viewH = shape === 'circle' ? 280 : 176;

  // Load image
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setImgNatural({ w: img.naturalWidth, h: img.naturalHeight });
      setImgLoaded(true);
      // Auto-fit: zoom so image covers the viewport
      const scaleW = viewW / img.naturalWidth;
      const scaleH = viewH / img.naturalHeight;
      const fitZoom = Math.max(scaleW, scaleH);
      setZoom(fitZoom);
      setOffset({ x: 0, y: 0 });
    };
    img.src = imageUrl;
  }, [imageUrl, viewW, viewH]);

  // Mouse drag start
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
  }, [offset]);

  // Mouse drag move
  useEffect(() => {
    if (!dragging) return;
    const handleMouseMove = (e: MouseEvent) => {
      const dx = e.clientX - dragStart.current.x;
      const dy = e.clientY - dragStart.current.y;
      setOffset({ x: dragStart.current.ox + dx, y: dragStart.current.oy + dy });
    };
    const handleMouseUp = () => setDragging(false);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [dragging]);

  // Escape to close
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  // Perform the crop using canvas
  const handleApply = useCallback(() => {
    const img = imgRef.current;
    if (!img) return;
    const canvas = document.createElement('canvas');
    canvas.width = outputWidth;
    canvas.height = outputHeight;
    const ctx = canvas.getContext('2d')!;

    // The image is drawn at position offset, scaled by zoom.
    // In the crop viewport: image center = (viewW/2 + offset.x, viewH/2 + offset.y)
    // We need to map the crop viewport rect to image coordinates.
    const imgDrawW = img.naturalWidth * zoom;
    const imgDrawH = img.naturalHeight * zoom;
    const imgDrawX = (viewW - imgDrawW) / 2 + offset.x;
    const imgDrawY = (viewH - imgDrawH) / 2 + offset.y;

    // The crop area is (0, 0, viewW, viewH) in viewport coords
    // Map to image coords: srcX = (0 - imgDrawX) / zoom, etc.
    const srcX = -imgDrawX / zoom;
    const srcY = -imgDrawY / zoom;
    const srcW = viewW / zoom;
    const srcH = viewH / zoom;

    if (shape === 'circle') {
      // Draw with circular clip
      ctx.beginPath();
      ctx.arc(outputWidth / 2, outputHeight / 2, outputWidth / 2, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
    }

    ctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, outputWidth, outputHeight);
    onCrop(canvas.toDataURL('image/png'));
  }, [zoom, offset, viewW, viewH, outputWidth, outputHeight, shape, onCrop]);

  // Zoom limits
  const minZoom = imgLoaded ? Math.max(viewW / imgNatural.w, viewH / imgNatural.h) * 0.5 : 0.1;
  const maxZoom = minZoom * 8;

  return createPortal(
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center"
      style={{ backgroundColor: 'rgba(0,0,0,0.85)' }}
      onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div
        className="rounded-lg shadow-2xl animate-fade-in flex flex-col"
        style={{ backgroundColor: 'var(--bg-floating)', width: Math.max(viewW + 64, 400) }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <h2 className="text-lg font-bold text-dc-primary">
            {shape === 'circle' ? 'Edit Avatar' : 'Edit Banner'}
          </h2>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-dc-hover text-dc-interactive transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Crop viewport */}
        <div className="flex items-center justify-center px-5 py-4">
          <div
            ref={containerRef}
            className="relative overflow-hidden cursor-grab active:cursor-grabbing"
            style={{
              width: viewW,
              height: viewH,
              borderRadius: shape === 'circle' ? '50%' : 8,
              backgroundColor: '#000',
            }}
            onMouseDown={handleMouseDown}
          >
            {imgLoaded && (
              <img
                src={imageUrl}
                alt="Crop preview"
                className="absolute select-none pointer-events-none max-w-none max-h-none"
                draggable={false}
                style={{
                  width: imgNatural.w * zoom,
                  height: imgNatural.h * zoom,
                  left: (viewW - imgNatural.w * zoom) / 2 + offset.x,
                  top: (viewH - imgNatural.h * zoom) / 2 + offset.y,
                }}
              />
            )}
            {/* Grid overlay for visual aid */}
            {shape === 'rectangle' && (
              <div className="absolute inset-0 pointer-events-none" style={{
                backgroundImage: 'linear-gradient(rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.08) 1px, transparent 1px)',
                backgroundSize: `${viewW / 3}px ${viewH / 3}px`,
              }} />
            )}
          </div>
        </div>

        {/* Zoom slider */}
        <div className="flex items-center gap-3 px-8 pb-3">
          <ZoomOut size={16} className="text-dc-muted shrink-0" />
          <input
            type="range"
            min={minZoom}
            max={maxZoom}
            step={0.001}
            value={zoom}
            onChange={(e) => setZoom(parseFloat(e.target.value))}
            className="flex-1 accent-[var(--brand)]"
          />
          <ZoomIn size={16} className="text-dc-muted shrink-0" />
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 px-5 pb-4">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded text-sm font-medium text-dc-secondary hover:underline transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleApply}
            className="px-4 py-2 rounded text-sm font-medium text-white transition-colors"
            style={{ backgroundColor: 'var(--brand)' }}
          >
            Apply
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
