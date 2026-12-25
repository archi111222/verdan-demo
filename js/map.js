// Мини-карта: план магазина сверху, точка посетителя, переход по нажатию
export function miniMap({ el, HALLS, NAVE, HALL, POOLS, shelf, onHall, onPoint }) {
  const X0 = -15, X1 = 15, Z0 = -41.6, Z1 = 5, k = 5.4, w = (X1 - X0) * k, h = (Z1 - Z0) * k, px = x => +((x - X0) * k).toFixed(1), pz = z => +((z - Z0) * k).toFixed(1);
  const r = (x0, z0, x1, z1, c, extra = '') => `<rect x="${px(Math.min(x0, x1))}" y="${pz(Math.min(z0, z1))}" width="${Math.abs(px(x1) - px(x0))}" height="${Math.abs(pz(z1) - pz(z0))}" class="${c}" ${extra}/>`;
  const SHORT = { rings: ['Кольца'], earrings: ['Серьги'], necklaces: ['Колье'], bracelets: ['Браслеты'], brooches: ['Броши,', 'запонки'], high: ['Высокое', 'ювелирное'] };
  let s = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="План магазина">`;
  s += `<path class="sea" d="${[0, 1, 2].map(i => `M6 ${6 + i * 5}q7 -4 14 0t14 0t14 0t14 0t14 0t14 0t14 0t14 0t14 0t14 0t14 0`).join('')}"/><text class="lb sm" x="${w / 2}" y="${pz(-37.1) + 3}">Терраса у океана</text>`;
  s += r(-7.5, NAVE.z1 - 5.2, 7.5, NAVE.z1 - .6, 'ter') + r(-NAVE.x, NAVE.z1, NAVE.x, NAVE.z0, 'nave', 'data-nave="1"');
  for (const p of POOLS) s += r(p[0], p[2], p[1], p[3], 'pool');
  for (const H of HALLS) {
    const a = H.side * (NAVE.x + HALL.t), b = H.side * (NAVE.x + HALL.t + HALL.d), cx = px((a + b) / 2), cy = pz(H.z), L = SHORT[H.id] || [H.name];
    s += `<g class="hall" data-h="${H.id}" tabindex="0" role="button" aria-label="${H.name}">${r(a, H.z - HALL.w / 2, b, H.z + HALL.w / 2, 'room')}${r(H.side * NAVE.x, H.z - 2.2, a, H.z + 2.2, 'door')}${L.map((t, i) => `<text class="lb" x="${cx}" y="${cy + 3 + (i - (L.length - 1) / 2) * 9.5}">${t}</text>`).join('')}</g>`;
  }
  s += `<path class="heart" transform="translate(${px(shelf.c[0]) - 5},${pz(NAVE.z0) - 12}) scale(.42)" d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>`;
  s += `<path class="ent" d="M${px(-1.3)} ${pz(NAVE.z0)}h${2.6 * k}"/><g id="mapme"><path d="M0 -3L7.5 -15A16 16 0 0 0 -7.5 -15z" class="cone"/><circle r="3.6" class="dot"/></g></svg>`;
  el.innerHTML = s; const svg = el.firstElementChild, meEl = el.querySelector('#mapme'); let cur = null;
  svg.addEventListener('click', e => {
    const g = e.target.closest('[data-h]'); if (g) return onHall(g.dataset.h);
    const b = svg.getBoundingClientRect(), x = X0 + (e.clientX - b.left) / b.width * (X1 - X0), z = Z0 + (e.clientY - b.top) / b.height * (Z1 - Z0); onPoint(x, z);
  });
  svg.addEventListener('keydown', e => { const g = e.target.closest('[data-h]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onHall(g.dataset.h); } });
  return {
    update(me) { meEl.setAttribute('transform', `translate(${px(me.x)},${pz(me.z)}) rotate(${(-me.yaw * 180 / Math.PI).toFixed(1)})`); },
    hall(id) { if (id === cur) return; cur = id; el.querySelectorAll('.hall').forEach(g => g.classList.toggle('on', g.dataset.h === id)); }
  };
}
