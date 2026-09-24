export default function Button({
  variant = "primary",
  size = "md",
  children,
  className = "",
  ...props
}) {
  const base = "btn";
  const variants = {
    primary: "btn-primary",
    secondary: "btn-secondary",
    danger: "btn-danger",
    ghost: "btn-ghost",
  };
  const sizes = {
    sm: "btn-sm",
    md: "btn-md",
    lg: "btn-lg",
  };
  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props}>
      {children}
    </button>
  );
}
