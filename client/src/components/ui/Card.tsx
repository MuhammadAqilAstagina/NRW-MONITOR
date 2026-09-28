import type { ComponentPropsWithoutRef, ReactNode } from "react";

type CardProps = ComponentPropsWithoutRef<"div"> & {
  children?: ReactNode;
};

export const Card = ({ children, className = "", ...props }: CardProps) => {
  return (
    <div className={`card ${className}`} {...props}>
      {children}
    </div>
  );
};

export const CardHeader = ({ children, className = "", ...props }: CardProps) => {
  return (
    <div className={`card-header ${className}`} {...props}>
      {children}
    </div>
  );
};

export const CardBody = ({ children, className = "", ...props }: CardProps) => {
  return (
    <div className={`card-body ${className}`} {...props}>
      {children}
    </div>
  );
};
