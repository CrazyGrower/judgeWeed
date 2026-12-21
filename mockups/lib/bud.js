// Tête de weed vectorielle (nug), centrée en (0,0), ~ 340 de haut. Déterministe (graine).
export function bud({ seed = 7, id = 'b', purple = false } = {}) {
  let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const P = purple ? ['#b9a3d6', '#7d5fa6', '#3d2a5a'] : ['#cde7a2', '#86b766', '#3a6837'];
  const defs = `<defs>
   <radialGradient id="${id}g" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="${P[0]}"/><stop offset=".5" stop-color="${P[1]}"/><stop offset="1" stop-color="${P[2]}"/></radialGradient>
   <radialGradient id="${id}k" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#e2f2c4"/><stop offset=".6" stop-color="#93c06f"/><stop offset="1" stop-color="#4f7d45"/></radialGradient>
   <linearGradient id="${id}lf" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#244c2d"/><stop offset="1" stop-color="#3f7a46"/></linearGradient>
   <radialGradient id="${id}sh" cx=".35" cy=".25" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".6" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
   <filter id="${id}bl" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3.5"/></filter>
  </defs>`;
  // lobes : [x, y, rx, ry] du haut (pointe) vers le bas
  const L = [[4, -140, 30, 42], [-22, -98, 40, 44], [26, -92, 38, 42], [0, -60, 48, 46], [-42, -30, 44, 50], [38, -22, 48, 52],
    [-6, 8, 54, 52], [-44, 52, 44, 46], [40, 56, 46, 46], [0, 92, 46, 40]];
  const jit = (v, a) => v + (rnd() - .5) * a;
  const lobes = L.map(([x, y, rx, ry]) => [jit(x, 8), jit(y, 6), jit(rx, 6) + 9, jit(ry, 6) + 7]);
  const blob = (cx, cy, rx, ry, k = 12) => { // ellipse bosselée, lissée
    const pts = []; for (let i = 0; i < k; i++) { const a = i / k * Math.PI * 2, r = 1 + (rnd() - .5) * .14;
      pts.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]); }
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], f = (p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1);
    let d = 'M' + f(mid(pts[k - 1], pts[0]));
    for (let i = 0; i < k; i++) d += ' Q' + f(pts[i]) + ' ' + f(mid(pts[i], pts[(i + 1) % k]));
    return d + 'Z';
  };
  const leaf = (x, y, ang, len, w, frost = 10) => {
    let A = '', B = ''; const n = 9;
    for (let i = 0; i <= n; i++) { const t = i / n, ww = w * Math.pow(Math.sin(t * Math.PI), .8) * (i % 2 ? 1 : .7) * (1 - t * .3);
      A += `${(-ww).toFixed(1)},${(-t * len).toFixed(1)} `; B = `${ww.toFixed(1)},${(-t * len).toFixed(1)} ` + B; }
    let f = ''; for (let i = 0; i < frost; i++) f += `<circle cx="${((rnd() - .5) * w * 1.1).toFixed(1)}" cy="${(-rnd() * len * .85).toFixed(1)}" r="${(1 + rnd() * 1.5).toFixed(1)}" fill="#f6fff0" opacity=".9"/>`;
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang})"><polygon points="0,0 ${A}0,${-len} ${B}" fill="url(#${id}lf)"/><path d="M0 0 L0 ${-len * .92}" stroke="#a8d095" stroke-width="2" opacity=".5"/>${f}</g>`;
  };
  let out = defs;
  // feuilles de sucre qui dépassent
  out += leaf(-48, 30, -58, 110, 20) + leaf(54, 10, 62, 104, 19) + leaf(-30, 100, -112, 84, 16) + leaf(34, 104, 116, 80, 16) + leaf(-28, -90, -32, 80, 14) + leaf(30, -110, 26, 74, 13);
  out += `<path d="M2 118 C6 146 0 168 6 190" stroke="#2c5a36" stroke-width="15" fill="none" stroke-linecap="round"/>`;
  // ombre / contour des lobes (crevasses)
  lobes.forEach(([x, y, rx, ry]) => out += `<path d="${blob(x, y, rx + 3, ry + 3)}" fill="#203f27"/>`);
  // lobes + calices clippés
  lobes.forEach(([x, y, rx, ry], i) => {
    const cid = `${id}cl${i}`, d = blob(x, y, rx, ry);
    out += `<path d="${d}" fill="none" stroke="#16301c" stroke-width="9" stroke-opacity=".55" filter="url(#${id}bl)"/><clipPath id="${cid}"><path d="${d}"/></clipPath><path d="${d}" fill="url(#${id}g)"/>`;
    let c = '';
    for (let yy = y - ry; yy < y + ry + 14; yy += 17) for (let xx = x - rx; xx < x + rx + 14; xx += 20) {
      const cx = xx + (rnd() - .5) * 14 + (Math.round((yy - y) / 17) % 2 ? 10 : 0), cy = yy + (rnd() - .5) * 10, h = 14 + rnd() * 10, w = 9 + rnd() * 5;
      const rot = (cx - x) / rx * 25 + (rnd() - .5) * 20;
      c += `<path transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${rot.toFixed(0)})" d="M0 ${-h} C${w} ${-h * .3} ${w} ${h * .5} 0 ${h * .6} C${-w} ${h * .5} ${-w} ${-h * .3} 0 ${-h}Z" fill="url(#${id}k)" stroke="#2f5a30" stroke-width=".9" stroke-opacity=".45" opacity=".9"/>`;
    }
    out += `<g clip-path="url(#${cid})">${c}<ellipse cx="${x - rx * .25}" cy="${y - ry * .3}" rx="${rx * .9}" ry="${ry * .9}" fill="url(#${id}sh)"/><path d="${d}" fill="none" stroke="#1d3b22" stroke-width="14" stroke-opacity=".28" filter="url(#${id}bl)"/><ellipse cx="${x + rx * .1}" cy="${y + ry * 1.05}" rx="${rx * 1.1}" ry="${ry * .38}" fill="#1d3b22" opacity=".3"/>`;
    // givre dense
    for (let k = 0; k < rx * ry / 55; k++) out += `<circle cx="${(x + (rnd() - .5) * rx * 2).toFixed(1)}" cy="${(y + (rnd() - .5) * ry * 2).toFixed(1)}" r="${(.8 + rnd() * 1.5).toFixed(1)}" fill="#fbfff6" opacity="${(.5 + rnd() * .45).toFixed(2)}"/>`;
    out += `</g>`;
  });
  // petites feuilles rentrées entre les lobes
  out += leaf(-60, -10, -78, 46, 11, 6) + leaf(66, 40, 84, 44, 11, 6) + leaf(-56, 84, -96, 40, 10, 5);
  // pistils en touffes
  for (let t = 0; t < 13; t++) {
    const [x, y, rx, ry] = lobes[Math.floor(rnd() * lobes.length)];
    const bx = x + (rnd() - .5) * rx * 1.2, by = y + (rnd() - .5) * ry * 1.2, dir = bx >= 0 ? 1 : -1;
    for (let h = 0; h < 3 + Math.floor(rnd() * 3); h++) {
      const len = 16 + rnd() * 20, a = -Math.PI / 2 + dir * (.3 + rnd() * 1.1), ex = bx + Math.cos(a) * len, ey = by + Math.sin(a) * len;
      const col = ['#f08a3c', '#d9682b', '#f4a259'][Math.floor(rnd() * 3)];
      out += `<path d="M${bx.toFixed(1)} ${by.toFixed(1)} Q${((bx + ex) / 2 + dir * 6).toFixed(1)} ${((by + ey) / 2 + 4).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)} q${dir * 5} -3 ${dir * 2} -8" stroke="${col}" stroke-width="${(1.8 + rnd() * 1.2).toFixed(1)}" fill="none" stroke-linecap="round"/>`;
    }
  }
  return out;
}
