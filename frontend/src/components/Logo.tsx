// The Kasa mark: a till receipt ("kasa fişi") with its torn edge and a K cut out of it. Inline
// SVG so it follows the theme and stays sharp at any size. The same drawing is in
// public/kasa-logo.svg, public/kasa-wordmark.svg and app/icon.svg.

export function Logo({ className = "size-8", title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <path fill="var(--accent)" d="M5 6a3 3 0 0 1 3-3h16a3 3 0 0 1 3 3v23l-3.67-2.8L19.67 29 16 26.2 12.33 29l-3.66-2.8L5 29Z" />
      <path fill="var(--accent-foreground)" d="M10.4 7.6h3.5v5.5l5-5.5h4.4l-6.2 6.7 6.5 7.9h-4.5l-4.2-5.3-1 1.1v4.2h-3.5Z" />
    </svg>
  );
}

/** Mark and name together, for the sidebar, the top bars and the sign-in page. */
export function Brand() {
  return (
    <span className="inline-flex items-center gap-2 text-lg leading-none font-semibold tracking-tight" translate="no">
      <Logo className="size-7" />
      Kasa
    </span>
  );
}
