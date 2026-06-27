import type React from "react";

type IconProps = {
  className?: string;
};

function Svg({ className, children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export function ArrowRight(props: IconProps) {
  return <Svg {...props}><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></Svg>;
}

export function BadgeCheck(props: IconProps) {
  return <Svg {...props}><path d="M8 12.5 10.5 15 16 9" /><path d="M12 3 4 7v6c0 4 3.5 7 8 8 4.5-1 8-4 8-8V7l-8-4Z" /></Svg>;
}

export function Coins(props: IconProps) {
  return <Svg {...props}><ellipse cx="12" cy="6" rx="7" ry="3" /><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6" /><path d="M5 12v4c0 1.7 3.1 3 7 3s7-1.3 7-3v-4" /></Svg>;
}

export function LockKeyhole(props: IconProps) {
  return <Svg {...props}><rect x="5" y="10" width="14" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /><path d="M12 14v2" /></Svg>;
}

export function ShieldCheck(props: IconProps) {
  return <Svg {...props}><path d="M12 3 4 7v6c0 4 3.5 7 8 8 4.5-1 8-4 8-8V7l-8-4Z" /><path d="m8.5 12 2.5 2.5L16 9" /></Svg>;
}

export function Trophy(props: IconProps) {
  return <Svg {...props}><path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" /><path d="M8 6H4v2a4 4 0 0 0 4 4" /><path d="M16 6h4v2a4 4 0 0 1-4 4" /><path d="M12 13v5" /><path d="M8 21h8" /></Svg>;
}

export function Plus(props: IconProps) {
  return <Svg {...props}><path d="M12 5v14" /><path d="M5 12h14" /></Svg>;
}

export function ClipboardCopy(props: IconProps) {
  return <Svg {...props}><rect x="8" y="8" width="11" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h1" /></Svg>;
}

export function Crown(props: IconProps) {
  return <Svg {...props}><path d="m3 8 4 4 5-7 5 7 4-4-2 11H5L3 8Z" /></Svg>;
}

export function Eye(props: IconProps) {
  return <Svg {...props}><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></Svg>;
}

export function Flame(props: IconProps) {
  return <Svg {...props}><path d="M12 22c4 0 7-3 7-7 0-3-2-5-4-7 0 3-2 4-3 4 1-4-1-7-4-10 0 5-3 7-3 11 0 5 3 9 7 9Z" /></Svg>;
}

export function Gem(props: IconProps) {
  return <Svg {...props}><path d="M6 3h12l4 6-10 12L2 9l4-6Z" /><path d="M2 9h20" /><path d="m8 9 4 12 4-12" /></Svg>;
}

export function Medal(props: IconProps) {
  return <Svg {...props}><circle cx="12" cy="14" r="5" /><path d="M8 3h8l-2 6h-4L8 3Z" /></Svg>;
}

export function Rocket(props: IconProps) {
  return <Svg {...props}><path d="M5 19c2-1 3-2 4-4" /><path d="M9 15 7 17l-3-3 2-2" /><path d="M14 4c3-1 5 0 6 0 0 1 1 3 0 6-1 4-5 8-9 10l-7-7c2-4 6-8 10-9Z" /><circle cx="15" cy="9" r="2" /></Svg>;
}

export function Shuffle(props: IconProps) {
  return <Svg {...props}><path d="M16 3h5v5" /><path d="m21 3-6 6" /><path d="M4 7h3c2 0 3 1 4 3l2 4c1 2 2 3 4 3h4" /><path d="M16 21h5v-5" /><path d="m21 21-6-6" /><path d="M4 17h3c1.5 0 2.5-.6 3.3-1.8" /></Svg>;
}

export function Sparkles(props: IconProps) {
  return <Svg {...props}><path d="m12 3 1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3Z" /><path d="m19 14 .8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8L19 14Z" /></Svg>;
}

export function Zap(props: IconProps) {
  return <Svg {...props}><path d="M13 2 4 14h7l-1 8 10-13h-7l0-7Z" /></Svg>;
}

export function Ban(props: IconProps) {
  return <Svg {...props}><circle cx="12" cy="12" r="9" /><path d="m5.7 5.7 12.6 12.6" /></Svg>;
}

export function Trash2(props: IconProps) {
  return <Svg {...props}><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M6 6l1 15h10l1-15" /><path d="M10 11v6" /><path d="M14 11v6" /></Svg>;
}

export function CheckCircle2(props: IconProps) {
  return <Svg {...props}><circle cx="12" cy="12" r="9" /><path d="m8 12 2.5 2.5L16 9" /></Svg>;
}

export function Lock(props: IconProps) {
  return <Svg {...props}><rect x="5" y="10" width="14" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></Svg>;
}
