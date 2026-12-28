// The kit of the Japanese flat style. Every mark is drawn on a block of 6 x 6 or 8 x 8 cells with these functions only.
// Coordinates and radii are in cells. The gap between parts is applied automatically.
export const CELL = 40;
export const GAP = 8; // the hairline: one fifth of a cell
export const SIZE = 6;
const H = GAP / 2;
const n = (v) => +v.toFixed(2);

/**
 * A right-angled part. Points are [x, y, radius = 0], clockwise.
 * List them anticlockwise to get a hole. Each edge moves inwards by half a gap,
 * and rounded corners change by the same amount, so all curves stay concentric.
 */
export function part(points) {
  const P = points.map(([x, y, r = 0]) => ({ x: x * CELL, y: y * CELL, r: r * CELL }));
  const at = (i) => P[(i + P.length) % P.length];
  const dir = (a, b) => [Math.sign(b.x - a.x), Math.sign(b.y - a.y)];
  const Q = P.map((p, i) => {
    const [ax, ay] = dir(at(i - 1), p);
    const [bx, by] = dir(p, at(i + 1));
    const convex = ax * by - ay * bx > 0;
    return { ax, ay, bx, by, convex, x: p.x - (ay + by) * H, y: p.y + (ax + bx) * H, r: p.r ? p.r + (convex ? -H : H) : 0 };
  });
  const near = (i) => Q[(i + Q.length) % Q.length];
  const cut = new Set(); // square corners that an arc replaces
  // Where an arc is longer than its side, stop it exactly at the end of that side.
  const reach = (q, i) => {
    const o = near(i), side = Math.abs(o.x - q.x) + Math.abs(o.y - q.y);
    if (o.r || side >= q.r) return [q.r, 0];
    cut.add(o);
    return [side, q.r - Math.sqrt(q.r ** 2 - (q.r - side) ** 2)];
  };
  const arcs = Q.map((q, i) => {
    if (!q.r) return null;
    const [s, si] = reach(q, i - 1), [e, ei] = reach(q, i + 1);
    const start = [q.x - q.ax * s + q.bx * si, q.y - q.ay * s + q.by * si];
    const end = [q.x + q.bx * e - q.ax * ei, q.y + q.by * e - q.ay * ei];
    return `L${start.map(n).join(' ')}A${n(q.r)} ${n(q.r)} 0 0 ${q.convex ? 1 : 0} ${end.map(n).join(' ')}`;
  });
  const out = Q.map((q, i) => arcs[i] ?? (cut.has(q) ? '' : `L${n(q.x)} ${n(q.y)}`));
  return out.join('').replace(/^L/, 'M') + 'Z';
}

/** A rectangle with radii [topLeft, topRight, bottomRight, bottomLeft]. */
export const tile = (x, y, w, h, [a = 0, b = 0, c = 0, d = 0] = []) =>
  part([[x, y, a], [x + w, y, b], [x + w, y + h, c], [x, y + h, d]]);

/** The same rectangle as a hole. Add it to the part that it cuts. */
export const hole = (x, y, w, h, [a = 0, b = 0, c = 0, d = 0] = []) =>
  part([[x, y, a], [x, y + h, d], [x + w, y + h, c], [x + w, y, b]]);

/** A dot with its centre at x, y. */
export function dot(x, y, d) {
  const r = n((d * CELL) / 2 - H), cx = x * CELL, cy = y * CELL;
  return `M${n(cx - r)} ${cy}A${r} ${r} 0 1 1 ${n(cx + r)} ${cy}A${r} ${r} 0 1 1 ${n(cx - r)} ${cy}Z`;
}

/**
 * A bar that also fills the corner outside a curve of radius r. It starts in the top left corner:
 * w long, t thick, with the filled corner below its left end.
 * turn: rotate it by 180 degrees to the bottom right. flip: swap x and y.
 */
export function cove(w, r, { t = 1, turn = false, flip = false } = {}) {
  const S = SIZE * CELL, R = r * CELL + H, edge = r * CELL - H;
  const tip = (t + r) * CELL - Math.sqrt(R * R - edge * edge);
  const at = (x, y) => {
    const [a, b] = flip ? [y, x] : [x, y];
    return turn ? `${n(S - a)} ${n(S - b)}` : `${n(a)} ${n(b)}`;
  };
  const right = w * CELL - H, bottom = t * CELL - H;
  const line = right > r * CELL ? `L${at(right, bottom)}` : '';
  const end = right > r * CELL ? r * CELL : right;
  const endY = right > r * CELL ? bottom : (t + r) * CELL - Math.sqrt(R * R - (r * CELL - right) ** 2);
  return `M${at(H, H)}L${at(right, H)}${line}L${at(end, endY)}A${R} ${R} 0 0 ${flip ? 1 : 0} ${at(H, tip)}Z`;
}

/** A line of width w along right-angled centre points [x, y, radius = 0]. Ends are square. */
export function ribbon(points, w = 1) {
  const h = w / 2;
  const d = points.slice(1).map(([x, y], i) => [Math.sign(x - points[i][0]), Math.sign(y - points[i][1])]);
  const side = (k) => points.map(([x, y, r = 0], i) => {
    const a = d[Math.max(i - 1, 0)], b = d[Math.min(i, d.length - 1)];
    const turn = a[0] * b[1] - a[1] * b[0]; // 1 = right, -1 = left
    const end = !turn;
    const nx = end ? -a[1] : -(a[1] + b[1]), ny = end ? a[0] : a[0] + b[0];
    return [x + nx * h * k, y + ny * h * k, r ? Math.max(r - turn * k * h, 0) : 0];
  });
  return part([...side(-1), ...side(1).reverse()]);
}

/** A hairline cut along centre points. Add it to the part that it cuts. It can stop inside the part or start at its edge. */
export const slit = (points) => ribbon(points, (2 * GAP) / CELL);

/** A ring with outer width d and a hole of width k, and the dot that fits in the hole with a hairline around it. */
export const ring = (x, y, d, k) => dot(x, y, d) + dot(x, y, k + (2 * GAP) / CELL);

/** Layers are [pathData, colour]. The block is w x h cells. */
export const svg = (layers, title, w = SIZE, h = SIZE) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${H} ${H} ${n(w * CELL - GAP)} ${n(h * CELL - GAP)}" role="img"><title>${title}</title>${layers
    .map(([d, c]) => `<path fill="${c}" fill-rule="evenodd" d="${d}"/>`).join('')}</svg>\n`;
