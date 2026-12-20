// A deterministic three-community graph. One set of coordinates drives the
// nodes and their links so the drawing stays connected at every scroll depth.
const centers = [[158, 150], [350, 221], [195, 355]];
const nodes = centers.flatMap(([cx, cy], group) =>
  Array.from({ length: 19 }, (_, i) => {
    const angle = i * 2.399963 + group * 1.7;
    const radius = Math.sqrt(i / 18) * (group === 1 ? 100 : 91);
    const x = Math.round(cx + radius * Math.cos(angle));
    const y = Math.round(cy + radius * Math.sin(angle) * (group === 0 ? .96 : .88));
    return { x, y, group, r: i === 0 ? 7 : i % 5 === 0 ? 4.5 : i % 3 === 0 ? 3.1 : 2.2 };
  })
);
const local: string[] = [];
const bridges: string[] = [];
for (const [i, a] of nodes.entries()) {
  for (const [j, b] of nodes.entries()) {
    if (j <= i) continue;
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    const line = `M${a.x} ${a.y}L${b.x} ${b.y}`;
    if (a.group === b.group && d < 64) local.push(line);
    if (a.group !== b.group && (d < 96 || (d < 232 && (i + 3 * j) % 19 === 0))) bridges.push(line);
  }
}

export function HeroMotif() {
  return (
    <svg className="hero-motif" viewBox="0 0 500 500" aria-hidden="true" focusable="false">
      <g className="graph-frame" fill="none" stroke="currentColor">
        <circle cx="250" cy="250" r="225" opacity=".36" strokeWidth=".8" />
        <circle cx="250" cy="250" r="235" strokeDasharray="1 8.228" strokeWidth="4" opacity=".52" />
        <circle cx="250" cy="250" r="202" strokeDasharray="2 5" opacity=".43" />
        {[0, 90, 180, 270].map(turn => <path key={turn} d="M250 6v20" transform={`rotate(${turn} 250 250)`} />)}
        <path d="M25 250h450M250 25v450" strokeWidth=".7" strokeDasharray="2 6" opacity=".5" />
        <path className="graph-arc" d="M26 229A225 225 0 0 1 388 72M467 309A225 225 0 0 1 211 472" strokeWidth="1.6" />
      </g>
      <g className="graph-field">
        {centers.map(([x,y], group) => <g className={`community community-${group}`} key={group}>
          {[1, 2, 3, 4, 5].map(k => (
            <ellipse key={k} cx={x} cy={y} rx={24 + k * 19} ry={15 + k * 15}
              transform={`rotate(${[-36, 62, 18][group] + k * 3} ${x} ${y})`}
              stroke="currentColor" fill="currentColor" strokeWidth=".83" strokeOpacity={.29 - k * .029} fillOpacity=".025" />
          ))}
        </g>)}
        <path d={local.join('')} fill="none" stroke="currentColor" strokeOpacity=".62" strokeWidth=".98" />
        <path d={bridges.join('')} fill="none" stroke="currentColor" strokeOpacity=".43" strokeWidth=".9" />
        <path className="graph-trace" d="M158 150L350 221 195 355Z" pathLength="1" strokeDasharray="1" fill="none" stroke="currentColor" strokeWidth="1.6" />
        {nodes.map(({x,y,r,group}, i) => <circle key={i} cx={x} cy={y} r={r}
          className={`community community-${group}`} fill="currentColor" stroke="var(--paper)" strokeWidth="1.25" />)}
      </g>
    </svg>
  );
}
