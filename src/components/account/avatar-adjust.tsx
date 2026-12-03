"use client";

import * as React from "react";
import { RotateCcw, RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { publicError } from "@/lib/error-text";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const VIEW = 264;
const OUTPUT = 512;

function wrapDegrees(value: number) {
  return ((((value + 180) % 360) + 360) % 360) - 180;
}

function coverSize(width: number, height: number, zoom: number) {
  const base = Math.max(VIEW / width, VIEW / height);
  return { width: width * base * zoom, height: height * base * zoom };
}

function panLimits(displayWidth: number, displayHeight: number, rotation: number) {
  const radians = (rotation * Math.PI) / 180;
  const cos = Math.abs(Math.cos(radians));
  const sin = Math.abs(Math.sin(radians));
  const boxWidth = displayWidth * cos + displayHeight * sin;
  const boxHeight = displayWidth * sin + displayHeight * cos;
  return {
    x: Math.max(0, (boxWidth - VIEW) / 2),
    y: Math.max(0, (boxHeight - VIEW) / 2),
  };
}

function clampPan(x: number, y: number, limits: { x: number; y: number }) {
  return {
    x: Math.min(limits.x, Math.max(-limits.x, x)),
    y: Math.min(limits.y, Math.max(-limits.y, y)),
  };
}

export function AvatarAdjustDialog({
  file,
  onClose,
  onSave,
}: {
  file: File | null;
  onClose: () => void;
  onSave: (file: File) => Promise<void>;
}) {
  const imgRef = React.useRef<HTMLImageElement>(null);
  const drag = React.useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const [zoom, setZoom] = React.useState(1);
  const [rotation, setRotation] = React.useState(0);
  const [pan, setPan] = React.useState({ x: 0, y: 0 });
  const [natural, setNatural] = React.useState<{ width: number; height: number } | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");

  const url = React.useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  React.useEffect(() => {
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [url]);

  React.useEffect(() => {
    setZoom(1);
    setRotation(0);
    setPan({ x: 0, y: 0 });
    setNatural(null);
    setError("");
  }, [file]);

  const sized = natural ? coverSize(natural.width, natural.height, zoom) : null;
  const limits = sized ? panLimits(sized.width, sized.height, rotation) : { x: 0, y: 0 };

  React.useEffect(() => {
    setPan((current) => clampPan(current.x, current.y, limits));
  }, [limits.x, limits.y]);

  const save = async () => {
    const image = imgRef.current;
    if (!image || !sized) return;
    setSaving(true);
    setError("");
    try {
      const canvas = document.createElement("canvas");
      canvas.width = OUTPUT;
      canvas.height = OUTPUT;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not prepare the photo");
      const ratio = OUTPUT / VIEW;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, OUTPUT, OUTPUT);
      ctx.save();
      ctx.translate(OUTPUT / 2 + pan.x * ratio, OUTPUT / 2 + pan.y * ratio);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.drawImage(image, (-sized.width * ratio) / 2, (-sized.height * ratio) / 2, sized.width * ratio, sized.height * ratio);
      ctx.restore();
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((result) => (result ? resolve(result) : reject(new Error("Could not save the photo"))), "image/jpeg", 0.92);
      });
      await onSave(new File([blob], "avatar.jpg", { type: "image/jpeg" }));
      onClose();
    } catch (err) {
      setError(publicError(err, "Could not save the photo"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={!!file} onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="sm:max-w-[380px]">
        <DialogHeader>
          <DialogTitle>Adjust photo</DialogTitle>
          <DialogDescription>Drag to reposition. Zoom and rotate, then save the circle that shows on your profile.</DialogDescription>
        </DialogHeader>

        <div
          className="relative mx-auto size-[264px] cursor-grab touch-none overflow-hidden rounded-full bg-muted ring-1 ring-black/10 active:cursor-grabbing"
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = { x: event.clientX, y: event.clientY, px: pan.x, py: pan.y };
          }}
          onPointerMove={(event) => {
            if (!drag.current) return;
            const next = clampPan(drag.current.px + event.clientX - drag.current.x, drag.current.py + event.clientY - drag.current.y, limits);
            setPan(next);
          }}
          onPointerUp={() => {
            drag.current = null;
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
        >
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              ref={imgRef}
              src={url}
              alt=""
              draggable={false}
              onLoad={(event) => setNatural({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })}
              className="absolute left-1/2 top-1/2 max-w-none select-none"
              style={{
                width: sized?.width ?? VIEW,
                height: sized?.height ?? VIEW,
                transform: `translate(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px)) rotate(${rotation}deg)`,
              }}
            />
          ) : null}
        </div>

        <div className="space-y-3">
          <label className="block">
            <span className="mb-1.5 flex items-center justify-between text-[12.5px] font-medium">
              Zoom
              <span className="font-normal text-muted-foreground">{zoom.toFixed(1)}×</span>
            </span>
            <input
              type="range"
              min={1}
              max={3}
              step={0.01}
              value={zoom}
              aria-label="Zoom"
              className="w-full accent-primary"
              onChange={(event) => setZoom(Number(event.target.value))}
            />
          </label>
          <div>
            <div className="mb-1.5 flex items-center justify-between text-[12.5px] font-medium">
              Rotate
              <span className="font-normal text-muted-foreground">{Math.round(rotation)}°</span>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="icon-sm" aria-label="Rotate left" onClick={() => setRotation((value) => wrapDegrees(value - 90))}>
                <RotateCcw />
              </Button>
              <input
                type="range"
                min={-180}
                max={180}
                step={1}
                value={rotation}
                aria-label="Rotate"
                className="w-full accent-primary"
                onChange={(event) => setRotation(Number(event.target.value))}
              />
              <Button type="button" variant="outline" size="icon-sm" aria-label="Rotate right" onClick={() => setRotation((value) => wrapDegrees(value + 90))}>
                <RotateCw />
              </Button>
            </div>
          </div>
        </div>

        {error ? <p className="text-[12.5px] text-destructive">{error}</p> : null}

        <DialogFooter>
          <Button type="button" variant="outline" disabled={saving} onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" variant="ink" disabled={saving || !natural} onClick={() => void save()}>
            {saving ? "Saving…" : "Save photo"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
