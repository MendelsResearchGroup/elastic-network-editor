export function BaseButton({
  children,
  variant = "default",
  disabled,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "primary" | "ghost" | "danger" | "success";
}) {
  const base =
    "inline-flex items-center justify-center gap-1.5 px-3 min-h-9 rounded-lg text-sm font-semibold transition-colors cursor-pointer select-none whitespace-nowrap";

  const variants: Record<string, string> = {
    default:
      "bg-white border border-slate-300 hover:bg-slate-100 active:bg-slate-200 text-slate-700",
    primary:
      "bg-slate-800 text-white hover:bg-slate-700 active:bg-slate-900",
    ghost:
      "bg-white text-slate-700 hover:bg-slate-50 border border-slate-200 active:bg-slate-100",
    success:
      "bg-teal-700 text-white hover:bg-teal-800 active:bg-teal-900",
    danger:
      "bg-rose-600 text-white hover:bg-rose-700 active:bg-rose-800 border border-rose-700",
  };

  const disabledClasses =
    "opacity-50 cursor-not-allowed";

  return (
    <button
      className={`${base} ${variants[variant]} ${disabled ? disabledClasses : ""}`}
      disabled={disabled}
      {...rest}
    >
      {children}
    </button>
  );
}
