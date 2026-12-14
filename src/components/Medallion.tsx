// Медальон по мотивам каракалпакского орнамента: ступенчатые ромбы, восьмиконечная звезда.
// При появлении линии прорисовываются, затем проявляется заливка (см. .medal в styles.css).

/** Ступенчатый ромб: каждая грань — лесенка из n ступеней */
function stepDiamond(cx: number, cy: number, rx: number, ry: number, n: number): string {
  const dx = rx / n, dy = ry / n;
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) { pts.push([cx + i * dx, cy - ry + i * dy]); pts.push([cx + (i + 1) * dx, cy - ry + i * dy]); }
  for (let i = 0; i < n; i++) { pts.push([cx + rx - i * dx, cy + i * dy]); pts.push([cx + rx - i * dx, cy + (i + 1) * dy]); }
  for (let i = 0; i < n; i++) { pts.push([cx - i * dx, cy + ry - i * dy]); pts.push([cx - (i + 1) * dx, cy + ry - i * dy]); }
  for (let i = 0; i < n; i++) { pts.push([cx - rx + i * dx, cy - i * dy]); pts.push([cx - rx + i * dx, cy - (i + 1) * dy]); }
  return "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
}

const diamond = (cx: number, cy: number, rx: number, ry: number) =>
  `M${cx} ${cy - ry}L${cx + rx} ${cy}L${cx} ${cy + ry}L${cx - rx} ${cy}Z`;

export default function Medallion({ className = "", size }: { className?: string; size?: number }) {
  const beads = Array.from({ length: 24 }, (_, i) => i * 15);
  const petals = Array.from({ length: 8 }, (_, i) => i * 45);
  return (
    <svg className={`medal ${className}`} viewBox="-200 -200 400 400" width={size} height={size} aria-hidden="true">
      <circle className="p" pathLength={1} r="190" fill="none" stroke="var(--m-line)" strokeWidth="1.5" style={{ "--d": "0s" } as React.CSSProperties} />
      {beads.map((a, i) => (
        <path key={a} className="p" pathLength={1} d={diamond(0, -176, 6, 10)} transform={`rotate(${a})`}
          fill={i % 2 ? "var(--m-accent)" : "var(--m-warm)"} stroke="none" style={{ "--d": `${0.15 + i * 0.02}s` } as React.CSSProperties} />
      ))}
      <circle className="p" pathLength={1} r="160" fill="none" stroke="var(--m-warm)" strokeWidth="2" style={{ "--d": "0.25s" } as React.CSSProperties} />
      {petals.map((a, i) => (
        <path key={a} className="p" pathLength={1} d={stepDiamond(0, -102, 34, 54, 4)} transform={`rotate(${a})`}
          fill="var(--m-accent)" stroke="var(--m-warm)" strokeWidth="2" style={{ "--d": `${0.4 + i * 0.06}s` } as React.CSSProperties} />
      ))}
      {petals.map((a, i) => (
        <path key={"s" + a} className="p" pathLength={1} d={diamond(0, -128, 9, 15)} transform={`rotate(${a + 22.5})`}
          fill="var(--m-warm)" stroke="none" style={{ "--d": `${0.7 + i * 0.04}s` } as React.CSSProperties} />
      ))}
      {[0, 45].map((a) => (
        <rect key={a} className="p" pathLength={1} x="-58" y="-58" width="116" height="116" transform={`rotate(${a})`}
          fill="var(--m-deep)" stroke="var(--m-warm)" strokeWidth="2" style={{ "--d": `${0.85 + a / 450}s` } as React.CSSProperties} />
      ))}
      <path className="p" pathLength={1} d={stepDiamond(0, 0, 36, 36, 3)} fill="var(--m-warm)" stroke="none" style={{ "--d": "1.05s" } as React.CSSProperties} />
      <path className="p" pathLength={1} d={diamond(0, 0, 11, 11)} fill="var(--m-accent)" stroke="none" style={{ "--d": "1.2s" } as React.CSSProperties} />
    </svg>
  );
}
