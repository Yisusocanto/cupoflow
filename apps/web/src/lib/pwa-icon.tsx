import { ImageResponse } from 'next/og';

export function renderBrandAppIcon({
  size,
  maskable = false,
}: {
  size: number;
  maskable?: boolean;
}): ImageResponse {
  const svgSize = maskable ? Math.round(size * 0.72) : Math.round(size * 0.8);
  const borderRadius = maskable ? 0 : Math.round(size * 0.22);
  const background = maskable ? '#141311' : '#1D1B18';
  const borderWidth = maskable ? 0 : Math.max(1, Math.round(size * 0.02));

  return new ImageResponse(
    (
      <div
        style={{
          width: `${size}px`,
          height: `${size}px`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: background,
          borderRadius: `${borderRadius}px`,
          border: borderWidth > 0 ? `${borderWidth}px solid #3B3833` : 'none',
        }}
      >
        <svg width={svgSize} height={svgSize} viewBox="0 0 64 64" fill="none">
          <g transform="translate(32 32) scale(0.84) translate(-32 -32)">
            <path
              d="M 47.0 18.0 A 20.5 20.5 0 1 0 30.0 52.4"
              stroke="#6B9BFF"
              strokeWidth="7.5"
              strokeLinecap="round"
            />
            <path
              d="M 24.5 34.5 C 29.5 42.5, 42.5 42.5, 49.5 31.5"
              stroke="#FF7838"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <circle cx="49.5" cy="31.5" r="3.8" fill="#F4F1EA" />
          </g>
        </svg>
      </div>
    ),
    {
      width: size,
      height: size,
    },
  );
}
