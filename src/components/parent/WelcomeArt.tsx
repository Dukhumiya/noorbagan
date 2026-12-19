import { Character2D } from "@/game/flat/Character2D";

/** A small welcome picture for parents: নূর and আমিনা in the garden, both faceless. */
export function WelcomeArt({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 200"
      className={className}
      role="img"
      aria-label="বাগানে নূর ও আমিনা"
      style={
        {
          "--c2d-skin": "#e9c2a0",
          "--c2d-noor": "#5aa9a3",
          "--c2d-amina": "#e79aa0",
          "--c2d-hijab": "#f6e3b8",
          "--c2d-light": "#fbf8ef",
          "--c2d-shoe": "#8a6a4f",
        } as React.CSSProperties
      }
    >
      <defs>
        <linearGradient id="welcome-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#cfe6f5" />
          <stop offset="1" stopColor="#fbf3d9" />
        </linearGradient>
        <clipPath id="welcome-frame">
          <rect width="360" height="200" rx="28" />
        </clipPath>
      </defs>
      <g clipPath="url(#welcome-frame)">
        <rect width="360" height="200" fill="url(#welcome-sky)" />
        <circle cx="286" cy="52" r="46" fill="#fdf3cd" opacity="0.7" />
        <circle cx="286" cy="52" r="26" fill="#fbe7a6" />
        <ellipse cx="60" cy="168" rx="170" ry="52" fill="#b5dc97" />
        <ellipse cx="320" cy="176" rx="170" ry="48" fill="#b5dc97" />
        <rect y="160" width="360" height="40" fill="#9ccf7c" />
        <g transform="translate(52 150) scale(0.62)">
          <rect x="-7" y="-10" width="14" height="52" rx="5" fill="#a47850" />
          <g className="g2d-sway">
            <circle cx="0" cy="-34" r="38" fill="#6fb56a" />
            <circle cx="16" cy="-58" r="22" fill="#8fca78" />
          </g>
        </g>
        {(
          [
            [104, 178, "#f6a6b8"],
            [262, 182, "#f9d46b"],
            [312, 170, "#ffffff"],
            [22, 184, "#c9a7ec"],
          ] as const
        ).map(([x, y, color]) => (
          <g key={x}>
            <rect x={x - 1} y={y} width="2" height="12" fill="#7fbd66" />
            <circle cx={x} cy={y} r="4.5" fill={color} />
          </g>
        ))}
        <Character2D welcome variant="noor" pose="encouraging" x={150} y={98} />
        <Character2D welcome variant="amina" pose="idle" x={214} y={98} />
      </g>
    </svg>
  );
}
