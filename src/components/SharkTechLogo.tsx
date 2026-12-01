export function SharkTechLogo({ size = 40 }: { size?: number }) {
  return (
    <div
      style={{ width: size, height: size }}
      className="rounded-xl bg-gradient-to-br from-cyan-500 via-indigo-500 to-purple-600 shadow-lg shadow-cyan-500/25 flex items-center justify-center shrink-0 overflow-hidden"
    >
      <svg
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-4/5 h-4/5"
      >
        {/* Dolphin leaping above sea level */}
        <path
          d="M11 26C12 18 19 11 28 11C32 11 35.5 12.8 37.5 15.5C35.2 15 33.4 15.6 32.5 16.5C34.2 17.4 35.5 19.2 35.8 21.5C33.5 19.8 30.5 19.2 27.5 19.8C25.5 20.2 23.8 21.4 22.8 23L25.5 26.2C23.2 26 21.3 25 20.1 23.5C18.5 24.8 17.5 26.8 17.3 28.8L11 26Z"
          fill="white"
        />
        {/* Dorsal fin */}
        <path d="M21 13L24 7.5L26.5 11.8L21 13Z" fill="white" />
        {/* Eye */}
        <circle cx="31.5" cy="14.5" r="1.1" fill="#1e1b4b" />
        {/* Sea-level waves */}
        <path
          d="M4 33C8 30.5 12 30.5 16 33C20 35.5 24 35.5 28 33C32 30.5 36 30.5 40 33C42 34.2 44 34.5 45 34.2"
          stroke="white"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M6 39C9.5 37 13 37 16.5 39C20 41 23.5 41 27 39C30.5 37 34 37 37.5 39C39.5 40 41.5 40.3 43 40"
          stroke="rgba(255,255,255,0.65)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
