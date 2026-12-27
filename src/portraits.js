// Procedural SVG hero portraits (stylized painted character busts)

const themes = {
  aldric: {
    bg1: '#5b93c9', bg2: '#1d3654', glow: '#f7d67b',
    armor: '#3d79b5', armor2: '#20446c', cloth: '#a6302a', skin: '#f0c79f', hair: '#3b2b23',
    trim: '#f1cf76', bgArt: '<path d="M0 170h30v-40h18v18h20v-30h20v52h44v-46h18v20h20v-32h18v58h32v70H0z" fill="#13283e" opacity=".65"/>'
  },
  rowan: {
    bg1: '#6bb386', bg2: '#1c4231', glow: '#b8f0a4',
    armor: '#2f7d52', armor2: '#1a4a32', cloth: '#1f4b36', skin: '#f2d2b0', hair: '#9d4f2b',
    trim: '#e9d28a', bgArt: '<path d="M20 190l25-80 25 80zm50 0l28-95 28 95zm60 0l24-75 24 75z" fill="#123324" opacity=".7"/>'
  },
  shadow: {
    bg1: '#5a699c', bg2: '#18223c', glow: '#77e0d6',
    armor: '#41466d', armor2: '#252944', cloth: '#202940', skin: '#dfba98', hair: '#242638',
    trim: '#b6c6d8', bgArt: '<path d="M0 180l40-35 40 35 40-30 40 30 40-25 40 25v60H0z" fill="#10182d" opacity=".75"/>'
  }
};

export function heroPortrait(key) {
  const t = themes[key] || themes.aldric;
  const crown = key === 'aldric'
    ? `<path d="M84 62l8-26 18 14 14-22 14 22 18-14 8 26z" fill="${t.trim}" stroke="#b98c32" stroke-width="2"/>
       <circle cx="120" cy="46" r="4" fill="#d94f42"/><circle cx="100" cy="55" r="3" fill="#59a6e0"/><circle cx="140" cy="55" r="3" fill="#59a6e0"/>`
    : key === 'rowan'
    ? `<path d="M72 92c4-42 24-58 48-58s46 16 48 58c-14-18-30-24-48-24s-34 6-48 24z" fill="${t.cloth}" stroke="${t.trim}" stroke-width="2"/>
       <path d="M78 90c8-22 22-32 42-32" stroke="#d9c48b" stroke-width="3" fill="none" opacity=".7"/>`
    : `<path d="M70 104c0-50 24-72 50-72s50 22 50 72c-10-24-24-38-50-38s-40 14-50 38z" fill="${t.cloth}" stroke="${t.trim}" stroke-width="2"/>
       <path d="M96 90c8-8 40-8 48 0" stroke="#7de2d6" stroke-width="2" fill="none" opacity=".8"/>`;
  const beard = key === 'aldric'
    ? `<path d="M96 132c4 22 14 30 24 30s20-8 24-30c-8 8-16 12-24 12s-16-4-24-12z" fill="${t.hair}"/>
       <path d="M112 146h16v18h-16z" fill="${t.hair}"/>`
    : '';
  const hairFront = key === 'rowan'
    ? `<path d="M88 92c6-24 20-32 32-32 16 0 28 10 32 30-10-8-20-12-32-12s-22 4-32 14z" fill="${t.hair}"/>
       <path d="M162 100c12-4 18 2 16 12-4 6-10 8-14 6z" fill="${t.skin}"/>`
    : `<path d="M90 96c4-22 16-32 30-32s26 10 30 32c-8-12-18-16-30-16s-22 4-30 16z" fill="${t.hair}"/>`;
  const weapon = key === 'rowan'
    ? `<path d="M196 54c22 34 22 96 0 132" stroke="#a87843" stroke-width="6" fill="none"/>
       <path d="M196 54L204 54M196 186l8 0" stroke="#ece3c5" stroke-width="2"/>`
    : key === 'shadow'
    ? `<path d="M188 120l24-44 6 4-24 44z" fill="#cad6e2"/><path d="M52 120l-24-44-6 4 24 44z" fill="#cad6e2"/>`
    : `<path d="M182 180l28-84 8 3-28 84z" fill="#d7e2ec"/><path d="M174 156l26 8" stroke="${t.trim}" stroke-width="6"/>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">
  <defs>
    <radialGradient id="bg" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="${t.bg1}"/><stop offset="1" stop-color="${t.bg2}"/></radialGradient>
    <radialGradient id="halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${t.glow}" stop-opacity=".55"/><stop offset="1" stop-color="${t.glow}" stop-opacity="0"/></radialGradient>
    <linearGradient id="armor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.armor}"/><stop offset="1" stop-color="${t.armor2}"/></linearGradient>
    <linearGradient id="face" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.skin}"/><stop offset="1" stop-color="#c89a75"/></linearGradient>
    <clipPath id="frame"><rect x="0" y="0" width="240" height="240" rx="22"/></clipPath>
  </defs>
  <g clip-path="url(#frame)">
    <rect width="240" height="240" fill="url(#bg)"/>
    <circle cx="120" cy="105" r="98" fill="url(#halo)"/>
    ${t.bgArt}
    <path d="M18 240c6-56 38-78 102-78s96 22 102 78z" fill="${t.cloth}"/>
    <path d="M40 240c8-48 34-68 80-68s72 20 80 68z" fill="url(#armor)" stroke="${t.trim}" stroke-width="3"/>
    <path d="M96 172l24 30 24-30" fill="none" stroke="${t.trim}" stroke-width="4"/>
    <path d="M120 202v38" stroke="${t.trim}" stroke-width="3" opacity=".7"/>
    <path d="M90 176l-22 64M150 176l22 64" stroke="${t.trim}" stroke-width="3" opacity=".65"/>
    <circle cx="120" cy="204" r="9" fill="${t.trim}" stroke="#8c6a2c" stroke-width="2"/>
    <rect x="108" y="144" width="24" height="30" rx="8" fill="#c89a75"/>
    <ellipse cx="120" cy="116" rx="35" ry="42" fill="url(#face)" stroke="#a97a5b" stroke-width="1.5"/>
    ${hairFront}
    ${crown}
    ${beard}
    <path d="M101 116q8-5 15 0M124 116q8-5 15 0" stroke="${t.hair}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <ellipse cx="108" cy="122" rx="3.6" ry="3" fill="${key === 'shadow' ? '#f0b23c' : '#243447'}"/>
    <ellipse cx="132" cy="122" rx="3.6" ry="3" fill="${key === 'shadow' ? '#f0b23c' : '#243447'}"/>
    <path d="M120 124l-3 14 6 1" stroke="#b68465" stroke-width="2" fill="none"/>
    <path d="M111 148q9 5 18 0" stroke="#8b5a4a" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    ${weapon}
    <rect x="3" y="3" width="234" height="234" rx="20" fill="none" stroke="#e6c97a" stroke-width="5" opacity=".85"/>
  </g></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

export const PORTRAITS = {
  aldric: heroPortrait('aldric'),
  rowan: heroPortrait('rowan'),
  shadow: heroPortrait('shadow')
};
