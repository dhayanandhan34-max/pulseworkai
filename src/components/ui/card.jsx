import * as React from "react";
import { cn } from "@/lib/utils";

const Card = React.forwardRef(({ className, ...p }, ref) => (
  <div ref={ref} className={cn("rounded-xl border border-line bg-white", className)} {...p} />
));
Card.displayName = "Card";
const CardHeader = ({ className, ...p }) => <div className={cn("space-y-1.5 p-6 pb-3", className)} {...p} />;
const CardTitle = ({ className, ...p }) => <h3 className={cn("text-2xl font-bold", className)} {...p} />;
const CardDescription = ({ className, ...p }) => <p className={cn("text-sm text-ink/65", className)} {...p} />;
const CardContent = ({ className, ...p }) => <div className={cn("p-6 pt-3", className)} {...p} />;
const CardFooter = ({ className, ...p }) => <div className={cn("flex items-center p-6 pt-0", className)} {...p} />;
export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter };
