"use client";

export default function AppLoadingScreen({
  message = "Preparing your experience",
}) {
  return (
    <div className="fixed inset-0 z-[9999] flex min-h-screen items-center justify-center overflow-hidden bg-[#0B1029]">
      {/* Background glow */}
      <div className="pointer-events-none absolute h-72 w-72 rounded-full bg-cyan-400/[0.06] blur-3xl" />

      <div className="relative flex flex-col items-center">
        {/* Animated circular loader */}
        <div className="relative flex h-28 w-28 items-center justify-center">
          <svg
            viewBox="0 0 100 100"
            className="h-full w-full overflow-visible"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <filter
                id="appLoaderGlow"
                x="-100%"
                y="-100%"
                width="300%"
                height="300%"
              >
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>

              <linearGradient
                id="appLoaderGradient"
                x1="15"
                y1="15"
                x2="85"
                y2="85"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#06B6D4" />
                <stop offset="55%" stopColor="#22D3EE" />
                <stop offset="100%" stopColor="#67E8F9" />
              </linearGradient>
            </defs>

            <circle
              cx="50"
              cy="50"
              r="34"
              stroke="#263450"
              strokeWidth="3"
            />

            <g className="app-loader-spin">
              <circle
                cx="50"
                cy="50"
                r="34"
                stroke="url(#appLoaderGradient)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray="145 214"
                filter="url(#appLoaderGlow)"
              />
            </g>

            <g className="app-loader-spin-reverse">
              <circle
                cx="50"
                cy="50"
                r="23"
                stroke="#06B6D4"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray="82 145"
                opacity="0.9"
              />
            </g>
          </svg>
        </div>

        {/* TALPLACE branding */}
        <div className="mt-7 text-center">
          <h2 className="text-lg font-bold tracking-[0.25em] text-white">
            TAL<span className="text-cyan-400">PLACE</span>
          </h2>

          <p className="mt-3 text-sm font-medium tracking-wide text-slate-300">
            {message}
          </p>

          <div className="mt-4 flex items-center justify-center gap-1.5">
            <span className="app-loader-dot h-1.5 w-1.5 rounded-full bg-cyan-400" />
            <span className="app-loader-dot app-loader-delay-1 h-1.5 w-1.5 rounded-full bg-cyan-400" />
            <span className="app-loader-dot app-loader-delay-2 h-1.5 w-1.5 rounded-full bg-cyan-400" />
          </div>
        </div>
      </div>

      <style jsx>{`
        .app-loader-spin {
          transform-origin: 50px 50px;
          animation: app-loader-spin 1.5s linear infinite;
        }

        .app-loader-spin-reverse {
          transform-origin: 50px 50px;
          animation: app-loader-spin-reverse 2s linear infinite;
        }

        .app-loader-dot {
          animation: app-loader-pulse 1s ease-in-out infinite;
        }

        .app-loader-delay-1 {
          animation-delay: 0.15s;
        }

        .app-loader-delay-2 {
          animation-delay: 0.3s;
        }

        @keyframes app-loader-spin {
          to {
            transform: rotate(360deg);
          }
        }

        @keyframes app-loader-spin-reverse {
          to {
            transform: rotate(-360deg);
          }
        }

        @keyframes app-loader-pulse {
          0%,
          80%,
          100% {
            opacity: 0.3;
            transform: scale(0.75);
          }

          40% {
            opacity: 1;
            transform: scale(1.2);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .app-loader-spin,
          .app-loader-spin-reverse,
          .app-loader-dot {
            animation-duration: 4s;
          }
        }
      `}</style>
    </div>
  );
}