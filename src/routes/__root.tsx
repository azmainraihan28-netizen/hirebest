import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Outlet, createRootRouteWithContext, useRouter, HeadContent, Scripts, Link } from "@tanstack/react-router";
import { Toaster } from "sonner";
import { LanguageProvider } from "@/lib/i18n";
import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <p className="mt-2 text-sm text-muted-foreground">This page doesn't exist.</p>
        <Link to="/" className="mt-6 inline-flex rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Go home</Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  console.error(error);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold">Something went wrong</h1>
        <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
        <button onClick={() => { router.invalidate(); reset(); }} className="mt-6 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Try again</button>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { property: "og:image", content: "https://hirebest.online/og-card.png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "HireBest — AI Resume Screener" },
      { name: "twitter:image", content: "https://hirebest.online/og-card.png" },
      { name: "twitter:image:alt", content: "HireBest — AI Resume Screener" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "HireBest" },
      { name: "google-site-verification", content: "Rkqrc6AH0D0CnI_yJ2LaQFnN_rKeFFWfX00gd2xcRiQ" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "HireBest",
          url: "https://hirebest.online",
          logo: "https://hirebest.online/assets/hirebest-icon-Cu5WD813.png",
          description: "AI Resume Screener for hiring teams. Score 100 CVs in 38 seconds with reasoning.",
          founder: { "@type": "Person", name: "Azmain Raihan" },
          sameAs: [],
          contactPoint: {
            "@type": "ContactPoint",
            email: "contact@hirebest.online",
            telephone: "+8801324419060",
            contactType: "customer support",
          },
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "HireBest",
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          description: "AI resume screener that scores hundreds of CVs against a job description in seconds, with reasoning, missing-skill analysis, and auto-generated interview questions.",
          url: "https://hirebest.online",
          offers: {
            "@type": "AggregateOffer",
            priceCurrency: "USD",
            lowPrice: "400",
            highPrice: "1300",
          },
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify([
          { "@context": "https://schema.org", "@type": "Offer", name: "Basic", price: "400", priceCurrency: "USD", priceSpecification: { "@type": "UnitPriceSpecification", price: "400", priceCurrency: "USD", billingDuration: "P1Y" }, url: "https://hirebest.online/checkout?plan=basic" },
          { "@context": "https://schema.org", "@type": "Offer", name: "Advanced", price: "900", priceCurrency: "USD", priceSpecification: { "@type": "UnitPriceSpecification", price: "900", priceCurrency: "USD", billingDuration: "P1Y" }, url: "https://hirebest.online/checkout?plan=advanced" },
          { "@context": "https://schema.org", "@type": "Offer", name: "Custom Integrated", price: "1300", priceCurrency: "USD", priceSpecification: { "@type": "UnitPriceSpecification", price: "1300", priceCurrency: "USD", billingDuration: "P1Y" }, url: "https://hirebest.online/checkout?plan=custom" },
          { "@context": "https://schema.org", "@type": "Offer", name: "Monthly Retainer", price: "200", priceCurrency: "USD", priceSpecification: { "@type": "UnitPriceSpecification", price: "200", priceCurrency: "USD", billingDuration: "P1M" }, url: "https://hirebest.online/checkout?plan=retainer" },
        ]),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "HireBest",
          url: "https://hirebest.online",
        }),
      },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/x-icon", href: "/favicon.ico" },
      { rel: "icon", type: "image/png", sizes: "256x256", href: "/favicon-256.png" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "preload", as: "style", href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head><HeadContent /></head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <Outlet />
        <Toaster richColors position="top-right" />
      </LanguageProvider>
    </QueryClientProvider>
  );
}
