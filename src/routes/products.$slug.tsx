import { createFileRoute, notFound, redirect } from "@tanstack/react-router";

import { ProductDetail } from "@/components/site/ProductDetail";
import { getProduct } from "@/data/products";
import { productGalleries, productImages } from "@/data/product-images";

export const Route = createFileRoute("/products/$slug")({
  beforeLoad: ({ params }) => {
    // 301 redirect for renamed Plate, Cup and Saucer Stand
    if (params.slug === "plate-cup-saucer-stand") {
      throw redirect({
        to: "/products/$slug",
        params: { slug: "thali-stand" },
        statusCode: 301,
      });
    }

    // 301 redirects for removed products
    if (["model-202", "bed-fitting", "table-bracket"].includes(params.slug)) {
      throw redirect({
        to: "/products",
        statusCode: 301,
      });
    }
  },
  loader: ({ params }) => {
    const product = getProduct(params.slug);
    if (!product) throw notFound();
    return { product };
  },
  head: ({ loaderData }) => {
    const product = loaderData?.product;
    if (!product) {
      return {
        meta: [{ title: "Product Details — LEBCO" }],
      };
    }

    const title = `${product.name} - Sizes & Specifications | LEBCO`;

    const description = product.cardSummary;
    const gallery = productGalleries[product.slug];
    const heroIndex = product.heroIndex ?? 0;
    const responsive = gallery?.[heroIndex] ?? productImages[product.slug];
    const absoluteImage = responsive?.src
      ? responsive.src.startsWith("http")
        ? responsive.src
        : `https://lebco.netlify.app${responsive.src.startsWith("/") ? "" : "/"}${responsive.src}`
      : "https://lebco.netlify.app/og-image.jpg";

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:type", content: "website" },
        { property: "og:image", content: absoluteImage },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:image", content: absoluteImage },
        { property: "og:description", content: description },
      ],
      links: responsive?.src
        ? [
            {
              rel: "preload",
              as: "image",
              href: responsive.src,
              imageSrcSet: responsive.avifSrcset || responsive.webpSrcset,
              imageSizes: "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 560px",
              fetchPriority: "high",
            },
          ]
        : [],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Product",
            name: product.name,
            description: product.description,
            image: absoluteImage,
            brand: {
              "@type": "Brand",
              name: "LEBCO",
            },
            category: product.category,
            offers: {
              "@type": "Offer",
              price: "0",
              priceCurrency: "INR",
              availability: "https://schema.org/InStock",
            },
          }),
        },
      ],
    };
  },
  component: ProductDetailPage,
});

function ProductDetailPage() {
  const { product } = Route.useLoaderData();
  return <ProductDetail product={product} />;
}
