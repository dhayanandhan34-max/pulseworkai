import { useState } from "react";
import { cn } from "@/lib/utils";

// A real photo. If it cannot load (no internet, link changed) a soft green block is shown instead,
// so the page never shows a broken-image icon.
export default function Photo({ src, alt = "", className, priority = false }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <div className={cn("bg-brand-tint", className)} role="img" aria-label={alt} />;
  return (
    <img src={src} alt={alt} loading={priority ? "eager" : "lazy"} decoding="async"
      onError={() => setFailed(true)} className={cn("object-cover", className)} />
  );
}
