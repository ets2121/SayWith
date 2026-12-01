"use client";

import Image from "next/image";
import "./LoadingSpinner.css";

interface LoadingSpinnerProps {
  message?: string;
}

const WAVE_BAR_DELAYS = ["0ms", "140ms", "280ms", "140ms"];

export const LoadingSpinner = ({
  message = "Loading your experience...",
}: LoadingSpinnerProps) => {
  return (
    <div
      className="saywith-loader-root fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#020612] text-white select-none overflow-hidden px-6"
      role="status"
      aria-live="polite"
    >
      {/* Ambient radial glow backdrop (GPU transform/opacity only) */}
      <div
        aria-hidden="true"
        className="saywith-aura-glow pointer-events-none absolute w-72 h-72 rounded-full bg-gradient-to-tr from-[#0095ff]/25 via-cyan-400/15 to-transparent blur-3xl opacity-45"
      />

      {/* Center Emblem + Orbital Progress Motion Graphic */}
      <div className="relative flex items-center justify-center w-[124px] h-[124px]">
        {/* Expanding NFC-inspired pulse rings */}
        <span
          aria-hidden="true"
          className="saywith-nfc-ripple pointer-events-none absolute inset-0 rounded-full border border-cyan-400/35 opacity-0"
        />
        <span
          aria-hidden="true"
          className="saywith-nfc-ripple-delayed pointer-events-none absolute inset-0 rounded-full border border-sky-500/30 opacity-0"
        />

        {/* Semantic indeterminate progress ring */}
        <progress
          aria-label="Loading SayWith experience"
          className="saywith-progress-ring"
        />

        {/* Brand Logo Core (CSS background renders on frame 1 before PNG completes) */}
        <div className="saywith-logo-core absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="relative w-[84px] h-[84px] rounded-full overflow-hidden bg-gradient-to-br from-[#0077e6] to-[#00b4ff] ring-2 ring-cyan-300/30 shadow-lg shadow-sky-500/20 flex items-center justify-center">
            <Image
              src="/icons/icon-192x192.png"
              alt="SayWith"
              width={84}
              height={84}
              priority
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Brand Wordmark */}
      <div className="mt-6 flex flex-col items-center text-center">
        <p className="font-headline font-bold tracking-tight text-3xl sm:text-4xl leading-none">
          <span className="text-white">Say</span>
          <span className="bg-gradient-to-r from-[#0095ff] via-sky-400 to-cyan-300 bg-clip-text text-transparent">
            With
          </span>
        </p>

        {/* Soundwave / Keepsake Motion Accent + Status Message */}
        <div className="mt-3 flex items-center gap-2.5 text-xs sm:text-sm text-slate-300/90 font-medium tracking-wide">
          <span aria-hidden="true" className="inline-flex items-center gap-1 h-3.5">
            {WAVE_BAR_DELAYS.map((delay, idx) => (
              <span
                key={idx}
                className="saywith-wave-bar w-0.5 h-3.5 rounded-full bg-gradient-to-t from-[#0095ff] to-cyan-300 origin-center"
                style={{ animationDelay: delay }}
              />
            ))}
          </span>
          <span>{message}</span>
        </div>

        {/* Sleek GPU-composited progress bar sweep */}
        <div
          aria-hidden="true"
          className="mt-4 w-36 h-0.5 rounded-full bg-slate-800/90 overflow-hidden"
        >
          <div className="saywith-shimmer-track w-1/2 h-full rounded-full bg-gradient-to-r from-transparent via-cyan-400 to-transparent" />
        </div>
      </div>
    </div>
  );
};
