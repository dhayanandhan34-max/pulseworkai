import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", {
  variants: {
    variant: {
      neutral: "bg-ink/10 text-ink/75",
      good: "bg-brand-tint text-brand",
      warn: "bg-sun/40 text-ink",
      bad: "bg-danger/10 text-danger",
    },
  },
  defaultVariants: { variant: "neutral" },
});
export const Badge = ({ className, variant, ...p }) => <span className={cn(badgeVariants({ variant }), className)} {...p} />;
