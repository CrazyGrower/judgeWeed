// Tête de weed vectorielle (nug), centrée en (0,0), ~ 340 de haut. Déterministe (graine).
function bud({ seed = 7, id = 'b', purple = false } = {}) {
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

// Version cartoon : contour franc, aplats + lumière + ombre, peu de détails.
function budToon({ seed = 7, id = 't', purple = false } = {}) {
  let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const C = purple ? { base: '#9c7cc8', light: '#c9b3e8', dark: '#6b4f99', tip: '#b8e08f' } : { base: '#8cc45f', light: '#c2e58f', dark: '#5f9a3f', tip: '#d9f0b0' };
  const INK = '#1f3d29';
  const L = [[2, -128, 40, 46], [-30, -80, 46, 46], [32, -74, 46, 46], [-44, -18, 52, 52], [42, -10, 52, 54], [-26, 48, 52, 50], [32, 54, 50, 48], [2, 96, 46, 38]]
    .map(([x, y, rx, ry]) => [x + (rnd() - .5) * 6, y + (rnd() - .5) * 6, rx + (rnd() - .5) * 6, ry + (rnd() - .5) * 6]);
  const blob = (cx, cy, rx, ry, k = 16) => {
    const pts = []; for (let i = 0; i < k; i++) { const a = i / k * Math.PI * 2 - Math.PI / 2, up = Math.max(0, -Math.sin(a)), r = (1 + (rnd() - .5) * .1) * (1 + .42 * Math.pow(up, 6)) * (1 - .12 * up); pts.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]); }
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], f = (p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1);
    let d = 'M' + f(mid(pts[k - 1], pts[0])); for (let i = 0; i < k; i++) d += ' Q' + f(pts[i]) + ' ' + f(mid(pts[i], pts[(i + 1) % k])); return d + 'Z';
  };
  const leaf = (x, y, ang, len, w) => {
    const pts = [[0, 0], [-w * .55, -len * .25], [-w * .35, -len * .3], [-w, -len * .5], [-w * .5, -len * .55], [-w * .6, -len * .75], [-w * .2, -len * .78], [0, -len],
      [w * .2, -len * .78], [w * .6, -len * .75], [w * .5, -len * .55], [w, -len * .5], [w * .35, -len * .3], [w * .55, -len * .25]];
    return `<g transform="translate(${x} ${y}) rotate(${ang})"><polygon points="${pts.map(p => p.join(',')).join(' ')}" fill="#3d7a4a" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M0 -4 L0 ${-len * .85}" stroke="#7fb87f" stroke-width="4" stroke-linecap="round"/></g>`;
  };
  let o = `<path d="M0 112 C4 140 -2 160 4 180" stroke="${INK}" stroke-width="20" fill="none" stroke-linecap="round"/><path d="M0 112 C4 140 -2 160 4 180" stroke="#3d7a4a" stroke-width="10" fill="none" stroke-linecap="round"/>`;
  o += leaf(-52, 40, -60, 100, 30) + leaf(56, 24, 62, 96, 30) + leaf(-24, 104, -118, 74, 24) + leaf(28, 106, 118, 72, 24) + leaf(-26, -96, -30, 70, 20);
  const ds = L.map(([x, y, rx, ry]) => blob(x, y, rx, ry));
  ds.forEach(d => o += `<path d="${d}" fill="${INK}" stroke="${INK}" stroke-width="14" stroke-linejoin="round"/>`); // contour général
  L.forEach(([x, y, rx, ry], i) => {
    const d = ds[i], cid = `${id}k${i}`;
    o += `<clipPath id="${cid}"><path d="${d}"/></clipPath><path d="${d}" fill="${C.base}"/><g clip-path="url(#${cid})">
      <ellipse cx="${x + rx * .35}" cy="${y + ry * .55}" rx="${rx * .95}" ry="${ry * .6}" fill="${C.dark}"/>
      <ellipse cx="${x - rx * .3}" cy="${y - ry * .35}" rx="${rx * .45}" ry="${ry * .32}" fill="${C.light}"/>`;
    for (let k = 0; k < 4; k++) { const cx = x + (rnd() - .5) * rx * 1.1, cy = y + (rnd() - .3) * ry, h = 12 + rnd() * 6;
      o += `<path d="M${(cx - 7).toFixed(1)} ${(cy + h * .4).toFixed(1)} Q${cx.toFixed(1)} ${(cy - h).toFixed(1)} ${(cx + 7).toFixed(1)} ${(cy + h * .4).toFixed(1)}" fill="none" stroke="${C.tip}" stroke-width="3.5" stroke-linecap="round" opacity=".9"/>`; }
    for (let k = 0; k < 4; k++) o += `<circle cx="${(x + (rnd() - .5) * rx * 1.4).toFixed(1)}" cy="${(y + (rnd() - .5) * ry * 1.4).toFixed(1)}" r="${(2.5 + rnd() * 2).toFixed(1)}" fill="#fff"/>`;
    o += `</g><path d="${d}" fill="none" stroke="${INK}" stroke-width="3.5" stroke-opacity=".75"/>`;
  });
  o += leaf(-66, -6, -80, 46, 16) + leaf(70, 20, 80, 46, 16) + leaf(-58, 70, -96, 42, 15) + leaf(62, 80, 98, 40, 15) + leaf(34, -112, 28, 44, 14);
  // pistils, d'après les vraies têtes : nombreux, fins, rouille/ambre, recourbés et COUCHÉS
  // sur la surface, répartis partout ; quelques brins dépassent de la silhouette.
  const RUST = ['#d9822f', '#c9682a', '#e39a4c', '#b85a24'];
  const curl = (x, y, ang, len, w, col) => {
    const c = Math.cos(ang), sn = Math.sin(ang), P = (u, v) => `${(x + u * c - v * sn).toFixed(1)} ${(y + u * sn + v * c).toFixed(1)}`;
    const d = `M${P(0, 0)} C${P(len * .3, -len * .35)} ${P(len * .6, len * .3)} ${P(len, 0)} S${P(len * 1.2, -len * .45)} ${P(len * .95, -len * .5)}`;
    return `<path d="${d}" stroke="#6e3316" stroke-opacity=".35" stroke-width="${w + 1.6}" fill="none" stroke-linecap="round" transform="translate(.8 1.2)"/><path d="${d}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
  };
  L.forEach(([x, y, rx, ry]) => {
    for (let k = 0; k < 3; k++) {
      const px = x + (rnd() - .5) * rx * 1.3, py = y + (rnd() - .5) * ry * 1.2, ang = (rnd() - .5) * 2.4 + (px < x ? Math.PI : 0);
      o += curl(px, py, ang, 10 + rnd() * 8, 1.9 + rnd() * 1, RUST[Math.floor(rnd() * 4)]);
    }
  });
  // brins qui débordent sur les bords
  L.forEach(([x, y, rx, ry], i) => {
    if (i === L.length - 1) return;
    [-1, 1].forEach(side => { if (rnd() < .45) return;
      const px = x + side * rx * .92, py = y - ry * (.1 + rnd() * .3);
      o += curl(px, py, side > 0 ? -.5 - rnd() * .6 : Math.PI + .5 + rnd() * .6, 14 + rnd() * 8, 2.4, RUST[Math.floor(rnd() * 4)]);
    });
  });
  o += curl(L[0][0] - 4, L[0][1] - L[0][3] * .9, -1.9, 14, 2.4, RUST[0]) + curl(L[0][0] + 4, L[0][1] - L[0][3] * .9, -1.2, 13, 2.4, RUST[2]);
  return o;
}
