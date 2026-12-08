/* NEON STARFALL | js/game/powerup.js | Power-up spawner */

function spawnPowerup() {
  const margin = 56;
  const x = margin + Math.random() * (width - margin * 2);
  const kind = shields < maxShields && Math.random() < 0.55 ? 'shield' : 'overdrive';
  powerups.push({
    x,
    y: -26,
    vy: 95,
    r: 14,
    rot: 0,
    kind
  });
}
