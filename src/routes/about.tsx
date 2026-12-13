import { createFileRoute, Link } from "@tanstack/react-router";
import { Bed, Boxes, LayoutGrid } from "lucide-react";

import { SectionHeader } from "@/components/site/SectionHeader";
import { Button } from "@/components/ui/button";
import { businessInfo, whatsappHref } from "@/data/products";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About LEBCO | Kitchen & Furniture Hardware" },
      {
        name: "description",
        content:
          "Learn about LEBCO, offering hinges, drawer systems, kitchen storage fittings and anti-skid drawer matts for modern interiors.",
      },
      { property: "og:title", content: "About LEBCO | Kitchen & Furniture Hardware" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        property: "og:description",
        content:
          "Learn about LEBCO, offering hinges, drawer systems, kitchen storage fittings and anti-skid drawer matts for modern interiors.",
      },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <main>
      <section className="border-b border-border bg-catalogue-panel">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="max-w-3xl">
            <h1 className="text-[clamp(2.25rem,5vw,4rem)] font-extrabold tracking-[0.08em] leading-none text-primary">
              About LEBCO
            </h1>
            <h2 className="mt-4 text-[clamp(1.125rem,2vw,1.5rem)] font-medium leading-snug text-foreground">
              Hardware Solutions for Modern Spaces
            </h2>
            <p className="mt-4 text-base leading-7 text-muted-foreground">
              LEBCO supplies practical hardware solutions for kitchens, wardrobes, furniture and utility applications.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-[0.7fr_0.3fr]">
          <div className="space-y-6 text-base leading-8 text-muted-foreground">
            <p>
              LEBCO offers hinges, drawer systems (tandem box and telescopic channel), kitchen storage fittings (bottle pullouts, pantry units, corner units, baskets, cutlery trays, thali, plate, cup saucer stands and rolling shutters) and anti-skid drawer matts.
            </p>
            <p>
              The product catalogue provides trade-accurate dimensions, weight ratings, finishes, and carton packing quantities to help modular kitchen manufacturers, carpenters, and interior designers specify the right hardware with confidence.
            </p>
            <div className="pt-2">
              <Button asChild>
                <Link to="/products">Explore Complete Catalogue</Link>
              </Button>
            </div>
          </div>
          <aside className="rounded-lg border border-border bg-card p-5 shadow-catalogue-sm">
            <h2 className="text-lg font-semibold text-foreground">Applications</h2>
            <ul className="mt-4 space-y-4 text-sm text-muted-foreground">
              {[
                {
                  icon: Boxes,
                  title: "Modular kitchens",
                  desc: "Tandem boxes, pantry units, magic corners, wicker baskets, cutlery trays, thali, plate, cup saucer stands and rolling shutters",
                },
                {
                  icon: Bed,
                  title: "Wardrobes and bedroom furniture",
                  desc: "Cabinet hinges and telescopic channels",
                },
                {
                  icon: LayoutGrid,
                  title: "Drawer and cabinet organisation",
                  desc: "Anti-skid matts, cutlery trays and thali, plate, cup saucer stands",
                },
              ].map((item) => (
                <li key={item.title} className="flex gap-3">
                  <item.icon aria-hidden="true" className="mt-1 size-4 shrink-0 text-accent-strong" />
                  <div>
                    <span className="font-medium text-foreground">{item.title}:</span>{" "}
                    <span>{item.desc}</span>
                  </div>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </section>

      <section className="border-t border-border bg-catalogue-panel">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="rounded-lg border border-border bg-card p-6 shadow-catalogue-sm">
            <h2 className="text-xl font-semibold text-foreground">Contact LEBCO</h2>
            <p className="mt-3 text-muted-foreground">
              WhatsApp / Enquiries:{" "}
              <a href={whatsappHref()} target="_blank" rel="noreferrer" className="hover:text-foreground underline-offset-4 hover:underline">
                {businessInfo.whatsapp}
              </a>
            </p>
            <p className="mt-2 text-muted-foreground">
              Call:{" "}
              <a href={businessInfo.phoneHref} className="hover:text-foreground underline-offset-4 hover:underline">
                {businessInfo.phone}
              </a>
            </p>
            <p className="mt-2 break-all text-muted-foreground">
              Email:{" "}
              <a href={businessInfo.emailHref} className="hover:text-foreground underline-offset-4 hover:underline">
                {businessInfo.email}
              </a>
            </p>
            <p className="mt-2 text-muted-foreground">Business Hours: {businessInfo.hours}</p>
          </div>
        </div>
      </section>
    </main>
  );
}
