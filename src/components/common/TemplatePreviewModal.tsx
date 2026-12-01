"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Sparkles,
  VolumeX,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { TemplateItem } from "@/data/templateCatalog";

interface TemplatePreviewModalProps {
  template: TemplateItem | null;
  templates: TemplateItem[];
  onSelectTemplate: (template: TemplateItem | null) => void;
  getOrderLink: (template: TemplateItem) => string;
}

export function TemplatePreviewModal({
  template,
  templates,
  onSelectTemplate,
  getOrderLink,
}: TemplatePreviewModalProps) {
  const modalVideoRef = useRef<HTMLVideoElement>(null);
  const [isMutedFallback, setIsMutedFallback] = useState(false);

  const currentIndex = template
    ? templates.findIndex((t) => t.id === template.id)
    : -1;
  const hasNav = templates.length > 1 && currentIndex !== -1;

  const playActiveWithSound = useCallback(() => {
    const v = modalVideoRef.current;
    if (!v) return;
    v.muted = false;
    v.volume = 1;
    setIsMutedFallback(false);
    const playPromise = v.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        // Fallback if browser restricts unmuted playback without direct click gesture
        v.muted = true;
        setIsMutedFallback(true);
        v.play().catch(() => {});
      });
    }
  }, []);

  const handlePrev = useCallback(() => {
    if (!hasNav) return;
    const prevIdx = (currentIndex - 1 + templates.length) % templates.length;
    if (modalVideoRef.current) {
      modalVideoRef.current.muted = false;
    }
    onSelectTemplate(templates[prevIdx]);
  }, [hasNav, currentIndex, templates, onSelectTemplate]);

  const handleNext = useCallback(() => {
    if (!hasNav) return;
    const nextIdx = (currentIndex + 1) % templates.length;
    if (modalVideoRef.current) {
      modalVideoRef.current.muted = false;
    }
    onSelectTemplate(templates[nextIdx]);
  }, [hasNav, currentIndex, templates, onSelectTemplate]);

  // Reload & auto-play with sound whenever selected template changes
  useEffect(() => {
    const v = modalVideoRef.current;
    if (!v || !template || template.previewType !== "video" || !template.previewUrl) {
      return;
    }
    setIsMutedFallback(false);
    v.muted = false;
    v.volume = 1;
    v.currentTime = 0;
    v.load();
    playActiveWithSound();
  }, [template, playActiveWithSound]);

  // Frame-accurate custom loop duration clamp
  useEffect(() => {
    const v = modalVideoRef.current;
    if (!v || !template) return;
    const limit = template.durationMs
      ? template.durationMs / 1000
      : template.duration;
    if (!limit || limit <= 0) return;

    let animId: number;
    const checkTime = () => {
      if (v && !v.paused && v.currentTime >= limit) {
        v.currentTime = 0;
      }
      animId = requestAnimationFrame(checkTime);
    };
    animId = requestAnimationFrame(checkTime);
    return () => cancelAnimationFrame(animId);
  }, [template]);

  // Keyboard arrow navigation while modal is open
  useEffect(() => {
    if (!template || !hasNav) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        handlePrev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [template, hasNav, handlePrev, handleNext]);

  return (
    <Dialog
      open={!!template}
      onOpenChange={(open) => !open && onSelectTemplate(null)}
    >
      <DialogContent className="w-[calc(100%-1rem)] sm:max-w-2xl max-h-[100dvh] overflow-y-auto overscroll-contain bg-slate-950 border border-slate-800 p-3.5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6 text-white rounded-3xl">
        {template && (
          <div>
            <DialogHeader className="mb-3 sm:mb-4 pr-8 text-left">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-white/10 text-primary">
                    #{template.num}
                  </span>
                  <span className="text-xs uppercase tracking-wider text-slate-300">
                    {template.category}
                  </span>
                </div>
                {hasNav && (
                  <span className="text-[11px] font-mono text-slate-400 bg-slate-900 border border-slate-800 px-2.5 py-0.5 rounded-full">
                    {currentIndex + 1} / {templates.length}
                  </span>
                )}
              </div>
              <DialogTitle className="text-xl sm:text-2xl font-bold mt-2 text-white">
                {template.name}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-300 mt-1">
                {template.desc}
              </DialogDescription>
            </DialogHeader>

            {/* Phone Frame with Visible Left / Right Navigation Arrows */}
            <div className="relative flex items-center justify-center gap-2 sm:gap-5 my-3 sm:my-4">
              {hasNav && (
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Previous template"
                  title="Previous template (Left Arrow)"
                  className="shrink-0 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-slate-900/90 hover:bg-primary border border-slate-700 hover:border-primary text-white flex items-center justify-center shadow-lg transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
                </button>
              )}

              {/* Full Mobile Screen Frame */}
              <div className="relative w-full aspect-[9/16] max-w-[235px] min-[400px]:max-w-[280px] sm:max-w-[330px] rounded-[28px] sm:rounded-[32px] bg-black border-[5px] sm:border-[6px] border-slate-700 shadow-2xl overflow-hidden">
                {/* Speaker notch */}
                <div className="absolute top-3 left-1/2 -translate-x-1/2 w-14 sm:w-16 h-2.5 sm:h-3 bg-slate-900 rounded-full z-20 pointer-events-none" />

                {template.previewUrl ? (
                  template.previewType === "video" ? (
                    <>
                      {isMutedFallback && (
                        <button
                          type="button"
                          onClick={playActiveWithSound}
                          className="absolute top-8 right-2.5 z-30 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/90 hover:bg-primary text-white text-[11px] font-semibold shadow-lg backdrop-blur-md transition-transform active:scale-95 cursor-pointer"
                        >
                          <VolumeX className="w-3.5 h-3.5" />
                          <span>Tap for Sound</span>
                        </button>
                      )}
                      <video
                        ref={modalVideoRef}
                        src={template.previewUrl}
                        poster={template.posterUrl || undefined}
                        controls
                        autoPlay
                        loop
                        playsInline
                        preload="auto"
                        width={330}
                        height={587}
                        onVolumeChange={(e) => {
                          if (!e.currentTarget.muted) {
                            setIsMutedFallback(false);
                          }
                        }}
                        onTimeUpdate={(e) => {
                          const limit = template.durationMs
                            ? template.durationMs / 1000
                            : template.duration;
                          if (
                            limit &&
                            limit > 0 &&
                            e.currentTarget.currentTime >= limit
                          ) {
                            e.currentTarget.currentTime = 0;
                          }
                        }}
                        className="w-full h-full object-cover"
                      />
                    </>
                  ) : (
                    <img
                      src={template.previewUrl}
                      alt={`${template.name} full view`}
                      width={330}
                      height={587}
                      className="w-full h-full object-cover"
                      decoding="async"
                    />
                  )
                ) : (
                  <div
                    className={cn(
                      "w-full h-full p-6 pt-10 flex flex-col justify-between bg-gradient-to-br text-white",
                      template.accent
                    )}
                  >
                    <div className="flex justify-between items-center text-xs opacity-75">
                      <span>9:41</span>
                      <span className="font-mono">SayWith</span>
                    </div>

                    <div className="my-auto text-center p-4 rounded-2xl bg-black/30 backdrop-blur-md border border-white/10">
                      <Sparkles className="w-8 h-8 mx-auto mb-2 text-white/90 animate-pulse" />
                      <h4 className="font-headline font-bold text-xl">
                        {template.name}
                      </h4>
                      <p className="text-xs text-white/80 mt-2 leading-relaxed">
                        {template.desc}
                      </p>
                      <span className="inline-block mt-3 text-[10px] font-mono bg-white/20 px-2.5 py-1 rounded-full">
                        Tag: {template.tag}
                      </span>
                    </div>

                    <div className="text-center text-xs text-white/70">
                      <span>Mobile Safari &amp; Chrome Compatible</span>
                    </div>
                  </div>
                )}
              </div>

              {hasNav && (
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Next template"
                  title="Next template (Right Arrow)"
                  className="shrink-0 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-slate-900/90 hover:bg-primary border border-slate-700 hover:border-primary text-white flex items-center justify-center shadow-lg transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
                </button>
              )}
            </div>

            {/* Bottom Controls: Direct Order + Quick Prev/Next Label Bar + Close */}
            <div className="mt-4 sm:mt-6 flex flex-col sm:flex-row gap-2.5 sm:gap-3">
              <a
                href={getOrderLink(template)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full"
              >
                <Button className="w-full gap-2 py-5 sm:py-6 bg-primary text-white">
                  <MessageCircle className="w-4 h-4" />
                  Message to Order Template #{template.num}
                </Button>
              </a>
              <Button
                variant="outline"
                onClick={() => onSelectTemplate(null)}
                className="w-full sm:w-auto py-5 sm:py-6 border-slate-700 text-slate-300 hover:bg-slate-800"
              >
                Close Preview
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
