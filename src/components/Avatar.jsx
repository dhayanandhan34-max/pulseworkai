import { cn, thumb } from "@/lib/utils";

const initials = (name = "") => name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();

// Shows the Cloudinary picture, or the person's initials if there is none.
export default function Avatar({ name, src, size = 40, className }) {
  const style = { width: size, height: size, fontSize: size * 0.38 };
  return src ? (
    <img src={thumb(src, size * 2)} alt={name ? `Photo of ${name}` : ""} style={style} className={cn("shrink-0 rounded-full object-cover", className)} />
  ) : (
    <span style={style} aria-hidden="true" className={cn("flex shrink-0 items-center justify-center rounded-full bg-sun font-display font-bold", className)}>{initials(name)}</span>
  );
}
