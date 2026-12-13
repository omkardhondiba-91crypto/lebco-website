import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";

import type { ResponsiveImage } from "@/data/product-images";

export interface GallerySlide {
  image: ResponsiveImage;
  alt: string;
}

interface ProductGalleryProps {
  productName: string;
  slides: GallerySlide[];
  heroIndex?: number;
}

function BlurUpPicture({
  image,
  alt,
  sizes,
  eager = false,
  className = "",
}: {
  image: ResponsiveImage;
  alt: string;
  sizes: string;
  eager?: boolean;
  className?: string;
}) {
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [image.src]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-white">
      {image.placeholder && !loaded ? (
        <img
          src={image.placeholder}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-contain p-2 sm:p-4 blur-md transition-opacity duration-300"
        />
      ) : null}
      <picture className="relative z-10 block h-full w-full">
        {image.avifSrcset ? (
          <source type="image/avif" srcSet={image.avifSrcset} sizes={sizes} />
        ) : null}
        {image.webpSrcset ? (
          <source type="image/webp" srcSet={image.webpSrcset} sizes={sizes} />
        ) : null}
        <img
          ref={imgRef}
          src={image.src}
          srcSet={image.fallbackSrcset}
          sizes={sizes}
          alt={alt}
          width={image.width}
          height={image.height}
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : "auto"}
          decoding="async"
          onLoad={() => setLoaded(true)}
          className={`h-full w-full object-contain transition-opacity duration-200 ${
            loaded ? "opacity-100" : "opacity-0"
          } ${className}`}
        />
      </picture>
    </div>
  );
}

export function ProductGallery({
  productName,
  slides,
  heroIndex = 0,
}: ProductGalleryProps) {
  const orderedSlides = useMemo((): GallerySlide[] => {
    if (slides.length <= 1 || heroIndex <= 0 || heroIndex >= slides.length) {
      return slides;
    }
    const heroSlide = slides[heroIndex];
    if (!heroSlide) return slides;
    return [heroSlide, ...slides.filter((_, idx) => idx !== heroIndex)];
  }, [slides, heroIndex]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const trackRef = useRef<HTMLDivElement | null>(null);
  const preloadedRef = useRef<Set<number>>(new Set([0]));
  const lastTapRef = useRef<number>(0);

  const count = orderedSlides.length;
  const hasMultiple = count > 1;

  // Reset to first slide when product changes
  useEffect(() => {
    setActiveIndex(0);
    setLightboxOpen(false);
    setZoomed(false);
    preloadedRef.current = new Set([0]);
    if (trackRef.current) {
      trackRef.current.scrollTo({ left: 0, behavior: "auto" });
    }
  }, [productName]);

  const preloadSlide = useCallback(
    (idx: number) => {
      if (idx < 0 || idx >= count || preloadedRef.current.has(idx)) return;
      preloadedRef.current.add(idx);
      const slide = orderedSlides[idx];
      if (!slide || typeof window === "undefined") return;
      const img = new window.Image();
      img.decoding = "async";
      img.src = slide.image.src;
    },
    [count, orderedSlides]
  );

  // Preload next slide when browser is idle
  useEffect(() => {
    if (!hasMultiple || typeof window === "undefined") return;
    const nextIdx = (activeIndex + 1) % count;
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === "function") {
      const id = w.requestIdleCallback(() => preloadSlide(nextIdx));
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(() => preloadSlide(nextIdx), 300);
    return () => window.clearTimeout(timer);
  }, [activeIndex, count, hasMultiple, preloadSlide]);

  const goToSlide = useCallback(
    (nextIndex: number) => {
      if (count === 0) return;
      const wrapped = ((nextIndex % count) + count) % count;
      setActiveIndex(wrapped);
      const slide = orderedSlides[wrapped];
      if (slide) {
        setAnnouncement(`Image ${wrapped + 1} of ${count}: ${slide.alt}`);
      }
      const track = trackRef.current;
      if (track) {
        const prefersReducedMotion =
          typeof window !== "undefined" &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        track.scrollTo({
          left: wrapped * track.clientWidth,
          behavior: prefersReducedMotion ? "auto" : "smooth",
        });
      }
    },
    [count, orderedSlides]
  );

  const handlePrev = useCallback(() => goToSlide(activeIndex - 1), [activeIndex, goToSlide]);
  const handleNext = useCallback(() => goToSlide(activeIndex + 1), [activeIndex, goToSlide]);

  // Sync activeIndex when user swipes horizontally
  const handleTrackScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return;
    const idx = Math.round(track.scrollLeft / track.clientWidth);
    if (idx !== activeIndex && idx >= 0 && idx < count) {
      setActiveIndex(idx);
      const slide = orderedSlides[idx];
      if (slide) {
        setAnnouncement(`Image ${idx + 1} of ${count}: ${slide.alt}`);
      }
    }
  }, [activeIndex, count, orderedSlides]);

  // Keyboard navigation in lightbox
  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxOpen(false);
        setZoomed(false);
      } else if (e.key === "ArrowRight" && hasMultiple) {
        e.preventDefault();
        handleNext();
      } else if (e.key === "ArrowLeft" && hasMultiple) {
        e.preventDefault();
        handlePrev();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxOpen, hasMultiple, handleNext, handlePrev]);

  if (count === 0) return null;

  const activeSlide = orderedSlides[activeIndex] ?? orderedSlides[0];
  if (!activeSlide) return null;
  const detailSizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 560px";

  const handleViewerTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      setZoomed((z) => !z);
    }
    lastTapRef.current = now;
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={`${productName} image gallery`}
      tabIndex={0}
      onKeyDown={(e) => {
        if (!hasMultiple || lightboxOpen) return;
        if (e.key === "ArrowRight") {
          e.preventDefault();
          handleNext();
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          handlePrev();
        }
      }}
      onTouchStart={() => preloadSlide((activeIndex + 1) % count)}
      className="space-y-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
    >
      {/* Screen-reader polite announcement */}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </div>

      {/* Main 1:1 Gallery Card */}
      <div className="relative overflow-hidden rounded-lg border border-border bg-white shadow-catalogue-sm">
        <div
          ref={trackRef}
          onScroll={handleTrackScroll}
          className="flex aspect-square w-full snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {orderedSlides.map((slide, idx) => (
            <button
              key={`${slide.image.src}-${idx}`}
              type="button"
              onClick={() => {
                setActiveIndex(idx);
                setZoomed(false);
                setLightboxOpen(true);
              }}
              aria-label={`View full-screen image: ${slide.alt}`}
              className="relative h-full w-full shrink-0 snap-center cursor-zoom-in bg-white p-2 sm:p-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <BlurUpPicture
                image={slide.image}
                alt={slide.alt}
                sizes={detailSizes}
                eager={idx === 0}
              />
            </button>
          ))}
        </div>

        {/* Left / Right Arrows (only when >1 image) */}
        {hasMultiple ? (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous image"
              className="absolute left-2.5 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border/70 bg-white/95 text-primary shadow-md transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <ChevronLeft aria-hidden="true" className="size-6" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next image"
              className="absolute right-2.5 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border/70 bg-white/95 text-primary shadow-md transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <ChevronRight aria-hidden="true" className="size-6" />
            </button>

            {/* Bottom Dots + Counter */}
            <div className="pointer-events-none absolute inset-x-0 bottom-2.5 z-20 flex items-center justify-center gap-2 px-3">
              <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-white/90 px-3 py-1.5 shadow-sm backdrop-blur-xs border border-border/60">
                <div className="flex items-center gap-1.5">
                  {orderedSlides.map((slide, idx) => (
                    <button
                      key={`dot-${idx}`}
                      type="button"
                      onClick={() => goToSlide(idx)}
                      aria-label={`Go to image ${idx + 1}: ${slide.alt}`}
                      aria-current={idx === activeIndex ? "true" : undefined}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        idx === activeIndex
                          ? "w-5 bg-primary"
                          : "w-2 bg-muted-foreground/40 hover:bg-muted-foreground/70"
                      }`}
                    />
                  ))}
                </div>
                <span className="ml-1 text-xs font-semibold tabular-nums text-foreground">
                  {activeIndex + 1} / {count}
                </span>
              </div>
            </div>
          </>
        ) : null}
      </div>

      {/* Desktop Thumbnail Strip (only when >1 image) */}
      {hasMultiple ? (
        <div className="hidden md:flex flex-wrap gap-2.5">
          {orderedSlides.map((slide, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={`thumb-${idx}`}
                type="button"
                onClick={() => goToSlide(idx)}
                aria-label={`Select image ${idx + 1}: ${slide.alt}`}
                aria-current={isActive ? "true" : undefined}
                className={`relative h-16 w-16 shrink-0 cursor-pointer overflow-hidden rounded-md border bg-white p-1 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  isActive
                    ? "border-primary ring-2 ring-primary"
                    : "border-border hover:border-muted-foreground/60"
                }`}
              >
                <img
                  src={slide.image.src}
                  alt=""
                  width={64}
                  height={64}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-contain"
                />
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Full-Screen Lightbox Viewer (high-res loaded only when opened) */}
      {lightboxOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${productName} full-screen image viewer`}
          className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white"
        >
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-sm font-medium text-white/90">
              {hasMultiple ? `${activeIndex + 1} / ${count}` : productName}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                aria-label={zoomed ? "Zoom out" : "Zoom in"}
                className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {zoomed ? <ZoomOut className="size-5" /> : <ZoomIn className="size-5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLightboxOpen(false);
                  setZoomed(false);
                }}
                aria-label="Close viewer"
                className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <X className="size-6" />
              </button>
            </div>
          </div>

          <div
            className="relative flex flex-1 items-center justify-center overflow-auto p-4 touch-pinch-zoom"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setLightboxOpen(false);
                setZoomed(false);
              }
            }}
          >
            {hasMultiple ? (
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous image"
                className="fixed left-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-primary shadow-lg hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <ChevronLeft aria-hidden="true" className="size-6" />
              </button>
            ) : null}

            <picture
              onClick={handleViewerTap}
              className={`flex max-h-full max-w-full items-center justify-center transition-transform duration-200 ${
                zoomed ? "scale-175 cursor-zoom-out" : "cursor-zoom-in"
              }`}
            >
              <source
                type="image/webp"
                srcSet={activeSlide.image.viewerSrcset}
                sizes="100vw"
              />
              <img
                src={activeSlide.image.viewerSrc}
                alt={activeSlide.alt}
                width={activeSlide.image.width}
                height={activeSlide.image.height}
                decoding="async"
                className="max-h-[82vh] max-w-[92vw] rounded bg-white object-contain p-2 shadow-2xl"
              />
            </picture>

            {hasMultiple ? (
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next image"
                className="fixed right-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-primary shadow-lg hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <ChevronRight aria-hidden="true" className="size-6" />
              </button>
            ) : null}
          </div>

          <p className="px-4 pb-4 text-center text-xs text-white/80">{activeSlide.alt}</p>
        </div>
      ) : null}
    </div>
  );
}
