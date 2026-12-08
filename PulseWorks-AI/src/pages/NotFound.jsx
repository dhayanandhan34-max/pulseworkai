import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-5xl font-bold text-brand">Page not found</h1>
      <p className="max-w-sm text-ink/70">This page does not exist. Please go back to the home page.</p>
      <Button asChild><Link to="/">Go to home</Link></Button>
    </div>
  );
}
