import { TouchControls } from './touch.ts';
import { IN_ATTACK, IN_DOWN, IN_EVADE, IN_JUMP, IN_LEFT, IN_MAGIC, IN_RIGHT, IN_UP, IN_USE } from '../shared/constants.ts';

const KEYS: Record<string, number> = {
  ArrowUp: IN_UP, KeyW: IN_UP,
  ArrowDown: IN_DOWN, KeyS: IN_DOWN,
  ArrowLeft: IN_LEFT, KeyA: IN_LEFT,
  ArrowRight: IN_RIGHT, KeyD: IN_RIGHT,
  KeyJ: IN_ATTACK | IN_USE, KeyZ: IN_ATTACK,
  KeyK: IN_JUMP, KeyX: IN_JUMP, Space: IN_JUMP,
  KeyL: IN_MAGIC, KeyC: IN_MAGIC,
  KeyI: IN_EVADE,
  KeyU: IN_USE, KeyV: IN_USE, ShiftLeft: IN_USE, ShiftRight: IN_USE,
};

// Standard gamepad mapping: A attack, B jump, X magic, Y use, right bumper evade, d-pad or left stick to move.
const PAD_BUTTONS: [number, number][] = [
  [0, IN_ATTACK], [1, IN_JUMP], [2, IN_MAGIC], [3, IN_USE], [5, IN_EVADE],
  [12, IN_UP], [13, IN_DOWN], [14, IN_LEFT], [15, IN_RIGHT],
];

export class Input {
  private taps = 0;
  private keys = new Set<string>();
  readonly touch = new TouchControls();

  constructor() {
    window.addEventListener('keydown', (e) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.defaultPrevented || (target?.tagName === 'BUTTON' && e.code === 'Space')) return;
      const bit = KEYS[e.code];
      if (bit) {
        // Preserve a quick press and release between two animation frames.
        if (!e.repeat) this.taps |= bit;
        this.keys.add(e.code);
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
    window.addEventListener('blur', () => this.reset());
  }

  reset(): void {
    this.taps = 0;
    this.keys.clear();
    this.touch.reset();
  }

  read(): number {
    let bits = this.touch.read() | this.taps;
    this.taps = 0;
    for (const key of this.keys) bits |= KEYS[key];
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const pad of pads) {
      if (!pad) continue;
      for (const [button, bit] of PAD_BUTTONS) if (pad.buttons[button]?.pressed) bits |= bit;
      const [ax, ay] = pad.axes;
      if (ax < -0.4) bits |= IN_LEFT;
      if (ax > 0.4) bits |= IN_RIGHT;
      if (ay < -0.4) bits |= IN_UP;
      if (ay > 0.4) bits |= IN_DOWN;
    }
    if (bits & IN_LEFT && bits & IN_RIGHT) bits &= ~(IN_LEFT | IN_RIGHT);
    if (bits & IN_UP && bits & IN_DOWN) bits &= ~(IN_UP | IN_DOWN);
    return bits;
  }
}
