// components/ui/Button.jsx

export default function Button({
  children,
  loading = false,
  variant = "primary",
  size = "md",
  className = "",
  disabled = false,
  ...props
}) {
  const variants = {
    primary:
      "bg-[#172344] hover:bg-[#092440] text-white",

    secondary:
      "bg-[#D49A17] hover:bg-[#B8820E] text-white",

    outline:
      "border-2 border-[#082A5B] text-[#082A5B] hover:bg-[#082A5B] hover:text-white",

    danger:
      "bg-red-600 hover:bg-red-700 text-white",
  };

  const sizes = {
    sm: "px-3 py-2 text-sm",
    md: "px-5 py-3",
    lg: "px-8 py-4 text-lg",
  };

  return (
    <button
      disabled={loading || disabled}
      className={`
        inline-flex
        items-center
        justify-center
        gap-2
        rounded-lg
        font-semibold
        transition-all
        duration-300
        active:scale-95
        disabled:opacity-60
        disabled:cursor-not-allowed
        ${variants[variant]}
        ${sizes[size]}
        ${className}
      `}
      {...props}
    >
      {loading && (
        <svg
          className="w-5 h-5 animate-spin"
          viewBox="0 0 24 24"
          fill="none"
        >
          <circle
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
            className="opacity-20"
          />
          <path
            fill="currentColor"
            d="M12 2a10 10 0 00-10 10h4a6 6 0 016-6V2z"
          />
        </svg>
      )}

      {children}
    </button>
  );
}