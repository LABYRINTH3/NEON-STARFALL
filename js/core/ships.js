/* NEON STARFALL | js/core/ships.js | 6 cosmetic starship designs (identical hitbox & performance) */

const SHIPS = [
  {
    id: 'starfighter',
    name: '스타파이터',
    code: 'STARFIGHTER',
    accent: '#22d3ee',
    trail: '#22d3ee',
    flame: 'rgba(34, 211, 238, 0.88)',
    hullStops: ['#ffffff', '#67e8f9', '#3b82f6'],
    cockpitOuter: '#0f172a',
    cockpitInner: '#e0f2fe',
    svg: '<svg viewBox="-22 -24 44 48" fill="none"><defs><linearGradient id="sg-sf" x1="0" y1="-21" x2="0" y2="15" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffffff"/><stop offset="0.55" stop-color="#67e8f9"/><stop offset="1" stop-color="#3b82f6"/></linearGradient></defs><path d="M0 -21 L17 13 L6 9 L0 15 L-6 9 L-17 13 Z" fill="url(#sg-sf)"/><path d="M0 -10 L5 3 L0 6 L-5 3 Z" fill="#0f172a"/><path d="M0 -8 L2.6 1 L0 3 L-2.6 1 Z" fill="#e0f2fe"/><path d="M-4.5 13 L4.5 13 L0 21 Z" fill="#22d3ee" opacity="0.85"/></svg>'
  },
  {
    id: 'interceptor',
    name: '트윈 팽',
    code: 'TWIN FANG',
    accent: '#c084fc',
    trail: '#a855f7',
    flame: 'rgba(192, 132, 252, 0.9)',
    hullStops: ['#faf5ff', '#c084fc', '#6366f1'],
    cockpitOuter: '#1e1b4b',
    cockpitInner: '#f3e8ff',
    svg: '<svg viewBox="-22 -24 44 48" fill="none"><defs><linearGradient id="sg-tf" x1="0" y1="-21" x2="0" y2="15" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#faf5ff"/><stop offset="0.52" stop-color="#c084fc"/><stop offset="1" stop-color="#6366f1"/></linearGradient></defs><path d="M-8 -20 L-3 -5 L3 -5 L8 -20 L14 0 L18 13 L9 15 L6 8 L-6 8 L-9 15 L-18 13 L-14 0 Z" fill="url(#sg-tf)"/><path d="M0 -4 L4.5 3.5 L0 7 L-4.5 3.5 Z" fill="#1e1b4b"/><path d="M0 -2 L2.3 3 L0 5 L-2.3 3 Z" fill="#f3e8ff"/><path d="M-12 14 L-6 14 L-9 21 Z M6 14 L12 14 L9 21 Z" fill="#c084fc" opacity="0.9"/></svg>'
  },
  {
    id: 'stealth',
    name: '팬텀 델타',
    code: 'PHANTOM',
    accent: '#34d399',
    trail: '#10b981',
    flame: 'rgba(52, 211, 153, 0.88)',
    hullStops: ['#ecfdf5', '#34d399', '#0f766e'],
    cockpitOuter: '#042f2e',
    cockpitInner: '#a7f3d0',
    svg: '<svg viewBox="-22 -24 44 48" fill="none"><defs><linearGradient id="sg-st" x1="0" y1="-20" x2="0" y2="14" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ecfdf5"/><stop offset="0.5" stop-color="#34d399"/><stop offset="1" stop-color="#0f766e"/></linearGradient></defs><path d="M0 -20 L19 7 L14 14 L7 9 L0 14 L-7 9 L-14 14 L-19 7 Z" fill="url(#sg-st)"/><path d="M0 -11 L7 1 L0 4 L-7 1 Z" fill="#042f2e"/><path d="M-4.8 -1 L0 -6 L4.8 -1 L0 1.2 Z" fill="#a7f3d0"/><path d="M-5.5 12 L5.5 12 L0 19.5 Z" fill="#34d399" opacity="0.85"/></svg>'
  },
  {
    id: 'phoenix',
    name: '솔라 피닉스',
    code: 'PHOENIX',
    accent: '#fbbf24',
    trail: '#f59e0b',
    flame: 'rgba(251, 191, 36, 0.92)',
    hullStops: ['#fefce8', '#fbbf24', '#ea580c'],
    cockpitOuter: '#451a03',
    cockpitInner: '#fef08a',
    svg: '<svg viewBox="-22 -24 44 48" fill="none"><defs><linearGradient id="sg-px" x1="0" y1="-21" x2="0" y2="16" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fefce8"/><stop offset="0.52" stop-color="#fbbf24"/><stop offset="1" stop-color="#ea580c"/></linearGradient></defs><path d="M0 -21 L6 -5 L19 2 L12 7 L16 15 L5 10 L0 16 L-5 10 L-16 15 L-12 7 L-19 2 L-6 -5 Z" fill="url(#sg-px)"/><path d="M0 -11 L4 3 L0 7 L-4 3 Z" fill="#451a03"/><path d="M0 -8.5 L2.2 1.8 L0 4.2 L-2.2 1.8 Z" fill="#fef08a"/><path d="M-4 14 L4 14 L0 22 Z" fill="#fbbf24" opacity="0.9"/></svg>'
  },
  {
    id: 'valkyrie',
    name: '크림슨 발키리',
    code: 'VALKYRIE',
    accent: '#fb7185',
    trail: '#f43f5e',
    flame: 'rgba(251, 113, 133, 0.9)',
    hullStops: ['#fff1f2', '#fb7185', '#be123c'],
    cockpitOuter: '#3b0718',
    cockpitInner: '#fecdd3',
    svg: '<svg viewBox="-22 -24 44 48" fill="none"><defs><linearGradient id="sg-vk" x1="0" y1="-22" x2="0" y2="15" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff1f2"/><stop offset="0.5" stop-color="#fb7185"/><stop offset="1" stop-color="#be123c"/></linearGradient></defs><path d="M0 -22 L4 -8 L13 -5 L6 0 L18 14 L7 11 L4 15 L0 11 L-4 15 L-7 11 L-18 14 L-6 0 L-13 -5 L-4 -8 Z" fill="url(#sg-vk)"/><path d="M0 -12 L3.4 2 L0 6 L-3.4 2 Z" fill="#3b0718"/><path d="M0 -9.5 L1.9 1.2 L0 3.6 L-1.9 1.2 Z" fill="#fecdd3"/><path d="M-7 13 L-2 13 L-4.5 20.5 Z M2 13 L7 13 L4.5 20.5 Z" fill="#fb7185" opacity="0.9"/></svg>'
  },
  {
    id: 'saucer',
    name: '코스모 UFO',
    code: 'COSMO UFO',
    accent: '#2dd4bf',
    trail: '#2dd4bf',
    flame: 'rgba(45, 212, 191, 0.85)',
    hullStops: ['#e0f2fe', '#a855f7', '#4f46e5'],
    cockpitOuter: '#0f172a',
    cockpitInner: '#5eead4',
    svg: '<svg viewBox="-22 -22 44 44" fill="none"><defs><radialGradient id="sg-uf" cx="38%" cy="32%" r="68%"><stop offset="0" stop-color="#e0f2fe"/><stop offset="0.48" stop-color="#a855f7"/><stop offset="1" stop-color="#312e81"/></radialGradient></defs><circle cx="0" cy="0" r="16.5" fill="url(#sg-uf)" stroke="#5eead4" stroke-width="1.6"/><circle cx="0" cy="0" r="8.2" fill="#0f172a" stroke="#99f6e4" stroke-width="1.4"/><circle cx="-1.5" cy="-1.5" r="4.2" fill="#5eead4" opacity="0.9"/><circle cx="0" cy="-12.5" r="1.9" fill="#5eead4"/><circle cx="12.5" cy="0" r="1.9" fill="#f0abfc"/><circle cx="0" cy="12.5" r="1.9" fill="#5eead4"/><circle cx="-12.5" cy="0" r="1.9" fill="#f0abfc"/></svg>'
  }
];

const SHIP_BY_ID = Object.create(null);
for (let _si = 0; _si < SHIPS.length; _si++) {
  SHIP_BY_ID[SHIPS[_si].id] = SHIPS[_si];
}

function getShipById(id) {
  return (id && SHIP_BY_ID[id]) || SHIPS[0];
}

function getCurrentShip() {
  return (typeof selectedShipId === 'string' && SHIP_BY_ID[selectedShipId]) || SHIPS[0];
}
