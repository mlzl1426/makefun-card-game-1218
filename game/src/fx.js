// fx.js — floating combat numbers, ember particles, screen shake.
let floaterLane = 0;

export function floatNumber(stage, x, y, text, cls) {
  const el = document.createElement('div');
  el.className = 'floater ' + (cls || '');
  el.textContent = text;
  // Stagger lanes so simultaneous numbers never overlap (readability).
  const lane = floaterLane++ % 3;
  el.style.left = (x + (lane - 1) * 70) + 'px';
  el.style.top = (y - lane * 26) + 'px';
  stage.appendChild(el);
  setTimeout(() => el.remove(), 1500);
}

export function burst(stage, x, y, color, count) {
  for (let i = 0; i < (count || 18); i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const angle = Math.random() * Math.PI * 2;
    const dist = 40 + Math.random() * 110;
    p.style.left = x + 'px';
    p.style.top = y + 'px';
    p.style.background = color;
    p.style.setProperty('--dx', Math.cos(angle) * dist + 'px');
    p.style.setProperty('--dy', Math.sin(angle) * dist - 40 + 'px');
    stage.appendChild(p);
    setTimeout(() => p.remove(), 900);
  }
}

export function shake(stage, big) {
  stage.classList.remove('shake', 'shake-big');
  void stage.offsetWidth; // restart the animation
  stage.classList.add(big ? 'shake-big' : 'shake');
}

export function flashCard(el) {
  if (!el) return;
  el.classList.remove('card-flash');
  void el.offsetWidth;
  el.classList.add('card-flash');
}
