// Tumbleyard — shared constants for the physics sandbox.
// One small file so every other module reads the same numbers.
export const WORLD = {
  width: 1280,
  height: 720,
  gravity: 980, // px / s^2, Earth-like at this scale
  groundY: 640,
  maxBodies: 140,
  airDrag: 0.999,
};

export const MATERIALS = {
  wood: { density: 1.0, restitution: 0.15, friction: 0.55, color: '#c98f4e', dark: '#a06a2e' },
  metal: { density: 2.6, restitution: 0.35, friction: 0.35, color: '#9aa7b5', dark: '#66727f' },
  rubber: { density: 0.9, restitution: 0.72, friction: 0.9, color: '#e05252', dark: '#a83232' },
  stone: { density: 2.2, restitution: 0.05, friction: 0.8, color: '#8d8578', dark: '#5f594f' },
  star: { density: 1.0, restitution: 0.2, friction: 0.5, color: '#ffd94a', dark: '#c79a12' },
};

export const TOOLS = [
  { id: 'drag', name: 'Drag', key: '1', hint: 'drag parts, fling them' },
  { id: 'box', name: 'Crate', key: '2', hint: 'wooden crate 56x56' },
  { id: 'plank', name: 'Plank', key: '3', hint: 'long wooden plank' },
  { id: 'ball', name: 'Ball', key: '4', hint: 'bouncy rubber ball' },
  { id: 'wheel', name: 'Wheel', key: '5', hint: 'heavy metal wheel' },
  { id: 'ramp', name: 'Ramp', key: '6', hint: 'static slope, pinned' },
  { id: 'cannon', name: 'Cannon', key: '7', hint: 'click to fire a steel ball' },
  { id: 'bomb', name: 'Boom', key: '8', hint: 'blast everything nearby' },
  { id: 'erase', name: 'Erase', key: '9', hint: 'click a part to remove it' },
];

export const CHALLENGES = [
  { id: 'free', name: 'Free Build', goal: 'Build anything. No timer, no score — just play.' },
  { id: 'tower', name: 'Tower Topple', goal: 'Knock the gold star crate off its pedestal. Fewest cannon shots wins.' },
  { id: 'bridge', name: 'Bridge the Gap', goal: 'Span the gap so the test ball rolls to the flag without falling.' },
  { id: 'car', name: 'Car Run', goal: 'Build a car (body + 2 wheels) and roll it down the ramp to the flag.' },
];
