import { cn } from "@/lib/utils";
import logoIcon from "@/assets/hirebest-icon.png";

interface BrandLoaderProps {
  className?: string;
  label?: string;
  fullScreen?: boolean;
}

/**
 * Brand-consistent loading indicator. Shows the HireBest mark with a
 * pulsing primary-colored ring. Used for full-screen route loaders
 * and large in-page loading states so the brand stays present even
 * during waits.
 */
export function BrandLoader({ className, label, fullScreen = false }: BrandLoaderProps) {
  const inner = (
    <div className={cn("flex flex-col items-center gap-3", className)}>
      <div className="relative grid place-items-center">
        <span
          aria-hidden
          className="absolute inset-0 rounded-2xl bg-primary/15 blur-xl animate-pulse"
        />
        <span
          aria-hidden
          className="absolute -inset-1 rounded-2xl border-2 border-primary/40 border-t-primary animate-spin"
          style={{ animationDuration: "1.1s" }}
        />
        <span className="relative grid h-12 w-12 place-items-center rounded-xl bg-background ring-1 ring-border shadow-sm">
          <img src={logoIcon} alt="" width={32} height={32} className="h-8 w-8 object-contain" draggable={false} />
        </span>
      </div>
      <p className="text-sm font-medium text-muted-foreground">
        {label ?? "Loading…"}
      </p>
    </div>
  );

  if (!fullScreen) return inner;
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-screen grid place-items-center bg-background"
    >
      {inner}
    </div>
  );
}

export default BrandLoader;
