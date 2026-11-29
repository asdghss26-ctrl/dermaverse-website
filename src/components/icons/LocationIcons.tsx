import type { SVGProps } from "react";

interface LocationIconProps
  extends Omit<SVGProps<SVGSVGElement>, "width" | "height" | "strokeWidth"> {
  size?: number;
  strokeWidth?: number;
}

function LocationSvg({
  size,
  strokeWidth = 1.75,
  children,
  ...props
}: LocationIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export function MapPinIcon({ size = 22, ...props }: LocationIconProps) {
  return (
    <LocationSvg size={size} {...props}>
      <path d="M20 10c0 5.5-8 12-8 12S4 15.5 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </LocationSvg>
  );
}

export function NavigationIcon({ size = 18, ...props }: LocationIconProps) {
  return (
    <LocationSvg size={size} {...props}>
      <path d="M3 11 21 3l-8 18-2-8-8-2Z" />
    </LocationSvg>
  );
}
