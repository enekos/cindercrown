import { IN_ATTACK, IN_DOWN, IN_JUMP, IN_LEFT, IN_MAGIC, IN_RIGHT, IN_UP, IN_USE } from '../shared/constants.ts';

const KEYS: Record<string, number> = {
  ArrowUp: IN_UP, KeyW: IN_UP,
  ArrowDown: IN_DOWN, KeyS: IN_DOWN,
  ArrowLeft: IN_LEFT, KeyA: IN_LEFT,
  ArrowRight: IN_RIGHT, KeyD: IN_RIGHT,
  KeyJ: IN_ATTACK, KeyZ: IN_ATTACK,
  KeyK: IN_JUMP, KeyX: IN_JUMP, Space: IN_JUMP,
  KeyL: IN_MAGIC, KeyC: IN_MAGIC,
  KeyE: IN_USE, KeyV: IN_USE, ShiftLeft: IN_USE, ShiftRight: IN_USE,
};

// Standard gamepad mapping: A attack, B jump, X magic, Y use, d-pad or left stick to move.
const PAD_BUTTONS: [number, number][] = [
  [0, IN_ATTACK], [1, IN_JUMP], [2, IN_MAGIC], [3, IN_USE],
  [12, IN_UP], [13, IN_DOWN], [14, IN_LEFT], [15, IN_RIGHT],
];

export class Input {
  private keys = 0;
  private touch = 0;
  anyPress = false;

  constructor() {
    window.addEventListener('keydown', (e) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.defaultPrevented || (target?.tagName === 'BUTTON' && e.code === 'Space')) return;
      const bit = KEYS[e.code];
      if (bit) {
        this.keys |= bit;
        this.anyPress = true;
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => {
      const bit = KEYS[e.code];
      if (bit) this.keys &= ~bit;
    });
    window.addEventListener('blur', () => {
      this.keys = 0;
      this.touch = 0;
    });
    for (const el of document.querySelectorAll<HTMLElement>('[data-bit]')) {
      const bit = Number(el.dataset.bit);
      const on = (e: Event): void => {
        this.touch |= bit;
        this.anyPress = true;
        e.preventDefault();
      };
      const off = (e: Event): void => {
        this.touch &= ~bit;
        e.preventDefault();
      };
      el.addEventListener('pointerdown', on);
      el.addEventListener('pointerup', off);
      el.addEventListener('pointercancel', off);
      el.addEventListener('pointerleave', off);
    }
  }

  read(): number {
    let bits = this.keys | this.touch;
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
