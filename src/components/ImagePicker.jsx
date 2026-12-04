import { useEffect, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX = 2 * 1024 * 1024;

// Lets the user pick a picture. It does not upload by itself:
// the parent form sends the file together with the other fields when you press Save.
export default function ImagePicker({ label, currentUrl = "", file, removed, onChange, round = false }) {
  const input = useRef();
  const [error, setError] = useState("");
  const [preview, setPreview] = useState("");

  useEffect(() => {
    if (!file) { setPreview(""); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const shown = preview || (removed ? "" : currentUrl);

  const pick = (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!TYPES.includes(f.type)) return setError("Please choose a JPG, PNG or WebP picture.");
    if (f.size > MAX) return setError("That picture is too big. Please use one under 2 MB.");
    setError("");
    onChange({ file: f, removed: false });
  };

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">{label}</p>
      <div className="flex items-center gap-4">
        <div className={`flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden border border-line bg-paper ${round ? "rounded-full" : "rounded-lg"}`}>
          {shown ? <img src={shown} alt="Selected" className="h-full w-full object-cover" /> : <ImagePlus className="text-ink/30" />}
        </div>
        <div className="space-y-2">
          <input ref={input} type="file" accept={TYPES.join(",")} className="sr-only" onChange={pick} aria-label={label} />
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => input.current.click()}>{shown ? "Change picture" : "Choose picture"}</Button>
            {shown && <Button type="button" size="sm" variant="ghost" onClick={() => onChange({ file: null, removed: true })}><X size={14} /> Remove</Button>}
          </div>
          <p className="text-xs text-ink/55">JPG, PNG or WebP, up to 2 MB.</p>
        </div>
      </div>
      {error && <p role="alert" className="mt-1.5 text-sm text-danger">{error}</p>}
    </div>
  );
}
