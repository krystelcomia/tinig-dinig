import Link from "next/link";

export function BrandLogo({
  href = "/",
  inverted = false,
  compact = false,
}: {
  href?: string;
  inverted?: boolean;
  compact?: boolean;
}) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 group focus:outline-none">
      <div
        className={`relative flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${
          inverted
            ? "bg-white/15 border border-white/20 text-white"
            : "bg-gradient-to-br from-[#0b1f3a] via-[#1d4ed8] to-[#0ea5e9] text-white shadow-sm shadow-blue-900/20"
        }`}
      >
        <svg
          viewBox="0 0 32 32"
          fill="none"
          className="h-6 w-6"
          aria-hidden="true"
        >
          {/* Open literary book base */}
          <path
            d="M5 9.5C5 8.4 5.9 7.5 7 7.5H13.5C14.88 7.5 16 8.62 16 10V23.5C14.5 22.3 12.6 21.8 10.5 21.8H7C5.9 21.8 5 20.9 5 19.8V9.5Z"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M27 9.5C27 8.4 26.1 7.5 25 7.5H18.5C17.12 7.5 16 8.62 16 10V23.5C17.5 22.3 19.4 21.8 21.5 21.8H25C26.1 21.8 27 20.9 27 19.8V9.5Z"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          {/* Soundwave arc */}
          <path
            d="M11 4.8C13.9 2.9 18.1 2.9 21 4.8"
            stroke="#93c5fd"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <path
            d="M9.5 13.5V16.5M12 12V18M20 12V18M22.5 13.5V16.5"
            stroke="#bae6fd"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </div>
      {!compact && (
        <div className="flex flex-col leading-tight">
          <span
            className={`text-lg font-extrabold tracking-tight ${
              inverted ? "text-white" : "text-[#0b1f3a]"
            }`}
          >
            TINIG-DINIG
          </span>
          <span
            className={`text-[10px] font-semibold tracking-wider uppercase ${
              inverted ? "text-blue-200" : "text-[#1d4ed8]"
            }`}
          >
            Panitikang Pilipino
          </span>
        </div>
      )}
    </Link>
  );
}
