import Image from "next/image";
import { ScrollWarp } from "@/components/motion/ScrollWarp";
import { canResize } from "@/lib/project";

/** Fills its parent, which sets the shape and clips it. Check the address with `imageUrl` first. */
export function Screenshot({
  src,
  alt,
  sizes,
  eager = false,
  className = "",
}: {
  src: string;
  alt: string;
  sizes: string;
  /** For the first picture on a page. */
  eager?: boolean;
  className?: string;
}) {
  return (
    <ScrollWarp>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        unoptimized={!canResize(src)}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : "auto"}
        className={`object-cover grayscale contrast-[1.04] ${className}`}
      />
    </ScrollWarp>
  );
}
