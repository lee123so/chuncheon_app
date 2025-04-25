import { SVGProps } from "react";

export type IconSvgProps = SVGProps<SVGSVGElement> & {
  size?: number;
};

export type LogoProps = React.HTMLAttributes<HTMLImageElement> & {
  className?: string;
  width?: number;
  height?: number;
};
