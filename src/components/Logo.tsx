import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import logoIcon from "@/assets/hirebest-icon.png";

interface LogoProps {
  className?: string;
  iconClassName?: string;
  textClassName?: string;
  showText?: boolean;
  to?: string;
}

/**
 * HireBest brand logo.
 * Uses the official icon mark from the uploaded brand asset, paired with
 * a styled "HireBest" wordmark (slate "Hire" + brand-blue "Best").
 */
export function Logo({
  className,
  iconClassName,
  textClassName,
  showText = true,
  to = "/",
}: LogoProps) {
  const inner = (
    <>
      <img
        src={logoIcon}
        alt={showText ? "" : "HireBest — AI Resume Screener Logo"}
        width={32}
        height={32}
        className={cn(
          "h-8 w-8 object-contain transition-transform duration-300 group-hover:scale-105",
          iconClassName,
        )}
        draggable={false}
      />
      {showText && (
        <span
          className={cn(
            "text-lg font-extrabold tracking-tight leading-none",
            textClassName,
          )}
        >
          <span className="text-foreground">Hire</span>
          <span className="text-primary">Best</span>
        </span>
      )}
    </>
  );

  if (!to) {
    return <span className={cn("group inline-flex items-center gap-2", className)}>{inner}</span>;
  }

  return (
    <Link
      to={to}
      className={cn("group inline-flex items-center gap-2", className)}
      aria-label="HireBest — home"
    >
      {inner}
    </Link>
  );
}

export default Logo;
