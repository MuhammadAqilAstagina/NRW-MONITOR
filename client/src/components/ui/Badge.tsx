import type { ReactNode } from "react";

type BadgeVariant = "primary" | "success" | "error" | "warning";

type BadgeProps = {
  variant?: BadgeVariant;
  children?: ReactNode;
  className?: string;
};

const Badge = ({ variant = "primary", children, className = "" }: BadgeProps) => {
  const variants = {
    primary: "badge-primary",
    success: "badge-success",
    error: "badge-error",
    warning: "badge-warning",
  };

  return <span className={`${variants[variant]} ${className}`}>{children}</span>;
};

export default Badge;
