import { Facebook, Instagram, Youtube } from "lucide-react";

import { businessInfo } from "@/data/products";
import { cn } from "@/lib/utils";

const icons = {
  youtube: Youtube,
  facebook: Facebook,
  instagram: Instagram,
} as const;

export function SocialLinks({ className }: { className?: string }) {
  return (
    <ul className="flex items-center gap-3">
      {businessInfo.socialLinks.map((link) => {
        const Icon = icons[link.id];
        return (
          <li key={link.id}>
            <a
              href={link.href}
              target="_blank"
              rel="noreferrer"
              aria-label={`LEBCO on ${link.label}`}
              title={link.label}
              className={cn(
                "flex size-10 items-center justify-center rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                className,
              )}
            >
              <Icon aria-hidden="true" className="size-5" />
            </a>
          </li>
        );
      })}
    </ul>
  );
}
