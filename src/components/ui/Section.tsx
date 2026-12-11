import { ReactNode, HTMLAttributes } from "react";

type Props = {
  children: ReactNode;
} & HTMLAttributes<HTMLElement>;

const Section = ({ children, className = "", ...rest }: Props) => {
  return (
    <section className={`py-2.5 ${className}`} {...rest}>
      {children}
    </section>
  );
};

export default Section;
