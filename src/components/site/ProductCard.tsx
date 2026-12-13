import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, MessageCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { Product } from "@/data/products";
import { whatsappHref } from "@/data/products";
import { productGalleries, productImages } from "@/data/product-images";

export function ProductCard({
  product,
  index = 99,
  priority = false,
}: {
  product: Product;
  index?: number;
  priority?: boolean;
}) {
  // Only the first row of cards (up to 3 on desktop) is eager; all others are lazy
  const isEager = priority || index < 3;
  const heroIdx = product.heroIndex ?? 0;
  const gallery = productGalleries[product.slug];
  const responsive = gallery?.[heroIdx] ?? productImages[product.slug];
  const heroAlt = product.slideAlts?.[heroIdx] || product.imageAlt || product.name;

  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [responsive?.src]);

  const cardSizes = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 360px";

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card shadow-catalogue-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-catalogue">
      <div className="relative">
        <Link
          to="/products/$slug"
          params={{ slug: product.slug }}
          className="relative block aspect-square w-full overflow-hidden bg-white p-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          {responsive?.placeholder && !loaded ? (
            <img
              src={responsive.placeholder}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-contain p-3 blur-md"
            />
          ) : null}
          <picture className="relative z-10 block h-full w-full">
            {responsive?.avifSrcset ? (
              <source type="image/avif" srcSet={responsive.avifSrcset} sizes={cardSizes} />
            ) : null}
            {responsive?.webpSrcset ? (
              <source type="image/webp" srcSet={responsive.webpSrcset} sizes={cardSizes} />
            ) : null}
            <img
              ref={imgRef}
              src={responsive?.src || product.image}
              srcSet={responsive?.fallbackSrcset}
              sizes={cardSizes}
              alt={heroAlt}
              width={responsive?.width ?? 640}
              height={responsive?.height ?? 640}
              loading={isEager ? "eager" : "lazy"}
              fetchPriority={isEager ? "high" : "low"}
              decoding="async"
              onLoad={() => setLoaded(true)}
              className={`h-full w-full object-contain transition-opacity duration-200 ${
                loaded ? "opacity-100" : "opacity-0"
              }`}
            />
          </picture>
        </Link>
      </div>
      <div className="flex flex-1 flex-col p-4 min-[390px]:p-5">
        <div className="mb-2">
          <span className="inline-block rounded bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
            {product.category}
          </span>
        </div>
        <h3 className="text-xl font-semibold text-foreground">{product.name}</h3>
        <p className="mt-3 flex-1 text-sm leading-6 text-muted-foreground">
          {product.cardSummary}
        </p>
        <div className="mt-auto pt-4 grid grid-cols-1 min-[360px]:grid-cols-2 gap-2 sm:grid-cols-2">
          <Button asChild variant="outline" size="sm" className="w-full min-h-[44px]">
            <Link to="/products/$slug" params={{ slug: product.slug }}>
              View Details <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild size="sm" className="w-full min-h-[44px]">
            <a href={whatsappHref(product.name)} target="_blank" rel="noreferrer">
              <MessageCircle aria-hidden="true" /> Enquire Now
            </a>
          </Button>
        </div>
      </div>
    </article>
  );
}
