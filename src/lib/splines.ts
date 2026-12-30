export interface Point2D {
  x: number;
  y: number;
}

/**
 * Centripetal Catmull-Rom Spline → SVG Cubic Bézier path string.
 * Eliminates cusps and overshoot when connecting unevenly spaced timeline nodes
 * (e.g., Character Journey Arcs across horizontal swimlanes).
 */
export function catmullRomToBezierPath(points: Point2D[], alpha = 0.5): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  if (points.length === 2) {
    const [a, b] = points;
    const dx = Math.abs(b.x - a.x);
    const lift = Math.min(72, Math.max(24, dx * 0.14));
    const midY = Math.min(a.y, b.y) - (Math.abs(a.y - b.y) < 12 ? lift : 0);
    return `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} Q ${((a.x + b.x) / 2).toFixed(1)} ${midY.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  }

  const distPow = (p1: Point2D, p2: Point2D) => {
    const d = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    return Math.max(1e-3, Math.pow(d, alpha));
  };

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    const t01 = distPow(p0, p1);
    const t12 = distPow(p1, p2);
    const t23 = distPow(p2, p3);

    const safeT01 = i === 0 ? t12 : t01;
    const safeT23 = i === points.length - 2 ? t12 : t23;

    const m1x = p2.x - p1.x + t12 * ((p1.x - p0.x) / safeT01 - (p2.x - p0.x) / (safeT01 + t12));
    const m1y = p2.y - p1.y + t12 * ((p1.y - p0.y) / safeT01 - (p2.y - p0.y) / (safeT01 + t12));
    const m2x = p2.x - p1.x + t12 * ((p3.x - p2.x) / safeT23 - (p3.x - p1.x) / (t12 + safeT23));
    const m2y = p2.y - p1.y + t12 * ((p3.y - p2.y) / safeT23 - (p3.y - p1.y) / (t12 + safeT23));

    const c1x = p1.x + m1x / 3;
    const c1y = p1.y + m1y / 3;
    const c2x = p2.x - m2x / 3;
    const c2y = p2.y - m2y / 3;

    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }

  return d;
}
