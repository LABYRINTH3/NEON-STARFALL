/* NEON STARFALL | js/augments/data.js | Augment catalog and getAug() */

// 10 Balanced Augments with Bespoke Vector Icons & Max Level Caps
const AUGMENTS = [
  {
    id: 'magnet',
    cat: 'UTILITY',
    accent: '#22d3ee',
    accentSoft: 'rgba(34, 211, 238, 0.16)',
    accentGlow: 'rgba(34, 211, 238, 0.34)',
    maxLv: 3,
    name: '자력 증폭 코일',
    descLines: ['스타 코어 흡수 반경 +25%', '흡인력 강화'],
    mobileDescLines: ['스타 코어 흡수 범위 · 흡인력 증가'],
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4v7a6 6 0 0 0 12 0V4"/><path d="M6 8h3M15 8h3"/><path d="M12 2v3" stroke-dasharray="2 2"/><circle cx="12" cy="11" r="1.5" fill="currentColor"/></svg>'
  },
  {
    id: 'nova_charge',
    cat: 'OFFENSE',
    accent: '#c084fc',
    accentSoft: 'rgba(192, 132, 252, 0.16)',
    accentGlow: 'rgba(192, 132, 252, 0.35)',
    maxLv: 3,
    name: '노바 축전기',
    descLines: ['노바 충전 속도 +15%', '폭발 반경 확장'],
    mobileDescLines: ['노바 충전 속도 · 폭발 범위 증가'],
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/><path d="m4.93 4.93 2.83 2.83m8.48 8.48 2.83 2.83m0-14.14-2.83 2.83m-8.48 8.48-2.83 2.83"/></svg>'
  },
  {
    id: 'thrusters',
    cat: 'MOBILITY',
    accent: '#38bdf8',
    accentSoft: 'rgba(56, 189, 248, 0.16)',
    accentGlow: 'rgba(56, 189, 248, 0.34)',
    maxLv: 3,
    name: '이온 부스터',
    descLines: ['기체 기동성 +12%', '피격 후 무적 시간 +0.18초'],
    mobileDescLines: ['이동 속도 증가 · 피격 무적 시간 증가'],
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 5 14h6l-1 7 9-11h-6l-1-7z"/></svg>'
  },
  {
    id: 'shield_up',
    cat: 'DEFENSE',
    accent: '#34d399',
    accentSoft: 'rgba(52, 211, 153, 0.16)',
    accentGlow: 'rgba(52, 211, 153, 0.34)',
    maxLv: 2,
    name: '실드 리액터',
    descLines: ['최대 실드 +1 확장', '즉시 실드 1칸 회복'],
    mobileDescLines: ['최대 실드 증가 · 즉시 실드 회복'],
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 4 6.5v5.2c0 4.8 3.4 8.3 8 9.8 4.6-1.5 8-5 8-9.8V6.5L12 3z"/><path d="M12 8v6M9 11h6"/></svg>'
  },
  {
    id: 'combo_master',
    cat: 'SCORE',
    accent: '#fb923c',
    accentSoft: 'rgba(251, 146, 60, 0.16)',
    accentGlow: 'rgba(251, 146, 60, 0.34)',
    maxLv: 3,
    name: '콤보 증폭기',
    descLines: ['콤보 유지 시간 +1.0초', '코어 점수 +20%'],
    mobileDescLines: ['콤보 유지 시간 · 코어 점수 증가'],
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17 10 11l4 4 6-8"/><path d="M15 7h5v5"/><path d="M4 20h16" stroke-opacity="0.5"/></svg>'
  },
  {
    id: 'golden_luck',
    cat: 'GROWTH',
    accent: '#fbbf24',
    accentSoft: 'rgba(251, 191, 36, 0.16)',
    accentGlow: 'rgba(251, 191, 36, 0.35)',
    maxLv: 3,
    name: '황금 공명기',
    descLines: ['황금 코어 출현율 +6%', '획득 경험치 +15%'],
    mobileDescLines: ['황금 코어 출현율 · 경험치 증가'],
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.2 8.5 22 9.4 17 14.2 18.2 21 12 17.6 5.8 21 7 14.2 2 9.4 8.8 8.5 12 2"/></svg>'
  },
  {
    id: 'chrono_field',
    cat: 'TACTICAL',
    accent: '#67e8f9',
    accentSoft: 'rgba(103, 232, 249, 0.15)',
    accentGlow: 'rgba(103, 232, 249, 0.32)',
    maxLv: 3,
    name: '위상 감속장',
    descLines: ['근접한 운석·탄막', '속도 12~26% 감속'],
    descNote: '(레이저 제외)',
    mobileDescLines: ['근접 운석·탄막 속도 감소'],
    mobileDescNote: '(레이저 제외)',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/><circle cx="12" cy="12" r="5" stroke-dasharray="2 3" stroke-opacity="0.6"/></svg>'
  },
  {
    id: 'aegis_pulse',
    cat: 'DEFENSE',
    accent: '#f472b6',
    accentSoft: 'rgba(244, 114, 182, 0.16)',
    accentGlow: 'rgba(244, 114, 182, 0.34)',
    maxLv: 2,
    name: '긴급 반발장',
    descLines: ['피격 시 근거리 장애물 제거'],
    descNote: '(재사용 대기 10초)',
    mobileDescLines: ['피격 시 주변 장애물 제거'],
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7" stroke-dasharray="4 3"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/></svg>'
  },
  {
    id: 'overdrive_ext',
    cat: 'UTILITY',
    accent: '#a78bfa',
    accentSoft: 'rgba(167, 139, 250, 0.16)',
    accentGlow: 'rgba(167, 139, 250, 0.34)',
    maxLv: 3,
    name: '오버드라이브 셀',
    descLines: ['파워업 지속 시간 +1.5초', '아이템 등장 빈도 증가'],
    mobileDescLines: ['파워업 지속 시간 · 등장 빈도 증가'],
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 20 7 20 17 12 22 4 17 4 7 12 2"/><polygon points="12 7 16 9.5 16 14.5 12 17 8 14.5 8 9.5 12 7"/></svg>'
  },
  {
    id: 'orbital',
    cat: 'TACTICAL',
    accent: '#34d399',
    accentSoft: 'rgba(52, 211, 153, 0.16)',
    accentGlow: 'rgba(52, 211, 153, 0.35)',
    maxLv: 2,
    name: '궤도 요격 위성',
    descLines: ['운석·탄막 1회 요격 후', '3.2초 재충전'],
    descNote: '(드론·지뢰 제외)',
    mobileDescLines: ['주변 운석·탄막 자동 요격'],
    mobileDescNote: '(드론·지뢰 제외)',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-32 12 12)"/><circle cx="19" cy="8" r="2" fill="currentColor"/></svg>'
  }
];

function getAug(id) {
  return augmentStacks[id] || 0;
}
