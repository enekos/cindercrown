import * as C from '../shared/constants.ts';
import { icon, symbols } from './gallery.ts';
import { pixels } from '@cindercrown/sprites/pixels';

const actions: [string, number, string][] = [
  ['attack', C.IN_ATTACK, `
    ..........www
    .........wwws
    ........wwwsS
    .......wwwsS
    ......wwwsS
    .....wwwsS
    .yy.wwwsS
    .gyywwsS
    ..gyysS
    ...ygyy
    ..yg.gyy
    yyg...gg
    gy`],
  ['jump', C.IN_JUMP, `
    ......w
    .....www
    ....wwwww
    ...wwwswww
    ..wwwssswww
    .www.sss.www
    ww...sss...ww
    .....sss
    .....SSS
    ...yyyyyyy
    ....ggggg
    .....yyy`],
  ['magic', C.IN_MAGIC, `
    ......w
    ..s...w...s
    .....www
    .....wyw
    ....wwyww
    ..wwyyyyyww
    wwwwyygyywwww
    ..wwyyyyyww
    ....wwyww
    .....wyw
    ..s..www..s
    ......w
    ......w`],
  ['use', C.IN_USE, `
    ........yyyy
    .......ywwyyg
    ......yw...yg
    ......yw...yg
    ......yy..yyg
    .....yywyyyg
    ....ywygggg
    ...ywy
    ..ywyy
    .ywy.yy
    ywyy..g
    gy.yy
    .g..g`],
  ['roll', C.IN_EVADE, `
    ......wwww
    ....wwwwwww
    ...wws....ww
    ..ww.......ws
    ..ws...yy..ss
    ......yyyy.ss
    sssss..yy..s
    .sss....s.ss
    ..ss...ssss
    .s..sssss
    .........ggg
    ..yyyyyyyy`],
];

/** Track every thumb separately, including releases outside the hit area. */
export class TouchControls {
  private held = new Map<number, number>();
  private taps = 0;
  private pad = document.getElementById('stick')!;
  private cap = document.getElementById('cap')!;
  private cluster = document.getElementById('buttons')!;
  private leftEdge = 0;
  private rightEdge = C.VIEW_W;
  private stickId: number | null = null;
  private buttons = new Map<number, HTMLElement>();

  constructor() {
    const panel = document.getElementById('touch')!;
    panel.addEventListener('contextmenu', e => e.preventDefault());
    for (const [name, bit, art] of actions) {
      const button = document.getElementById(name)!;
      const fallback = pixels({ w: '#fffce4', s: '#c4e7ff', S: '#82aeef', y: '#ffda6f', g: '#f28732' }, art);
      const mark=bit===C.IN_ATTACK ? C.BOON_MIGHT : bit===C.IN_JUMP ? C.BOON_SWIFT :
        bit===C.IN_MAGIC ? symbols.spark : bit===C.IN_USE ? symbols.use : symbols.roll;
      button.prepend(icon(mark,fallback));
      this.buttons.set(bit, button);
      button.addEventListener('pointerdown', e => {
        e.preventDefault();
        button.setPointerCapture(e.pointerId);
        this.held.set(e.pointerId, bit);
        this.taps |= bit; // A tap shorter than a simulation tick still counts.
        button.classList.add('down');
      });
    }
    this.pad.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (this.stickId !== null) return;
      this.stickId = e.pointerId;
      this.pad.setPointerCapture(e.pointerId);
      this.move(e);
    });
    this.pad.addEventListener('pointermove', e => this.move(e));
    const release = (e: PointerEvent) => {
      const bit = this.held.get(e.pointerId);
      this.held.delete(e.pointerId);
      if (this.stickId === e.pointerId) this.center();
      if (bit && !Array.from(this.held.values()).includes(bit)) this.buttons.get(bit)?.classList.remove('down');
    };
    panel.addEventListener('pointerup', release);
    panel.addEventListener('pointercancel', release);
    panel.addEventListener('lostpointercapture', release);
    document.addEventListener('visibilitychange', () => this.reset());
    window.addEventListener('resize', () => this.reset());
  }

  // Read the layout only on entry or rotation. Fade a cluster when the
  // local hero walks behind it on narrow landscape screens.
  measure(): void {
    const game = document.getElementById('game')!.getBoundingClientRect();
    const scale = C.VIEW_W / game.width;
    this.leftEdge = (this.pad.getBoundingClientRect().right - game.left) * scale + 12;
    this.rightEdge = (this.cluster.getBoundingClientRect().left - game.left) * scale - 12;
  }

  reveal(x: number): void {
    this.pad.classList.toggle('covering', x < this.leftEdge);
    this.cluster.classList.toggle('covering', x > this.rightEdge);
  }

  private move(e: PointerEvent): void {
    if (e.pointerId !== this.stickId) return;
    const rect = this.pad.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    const distance = Math.hypot(x, y);
    const scale = Math.min(1, rect.width * 0.26 / (distance || 1));
    this.cap.style.transform = 'translate(' + Math.round(x * scale) + 'px,' + Math.round(y * scale) + 'px)';
    let direction = 0;
    if (distance > rect.width * 0.09) {
      // Split the circle into eight equal sectors.
      const threshold = distance * Math.sin(Math.PI / 8);
      if (Math.abs(x) > threshold) direction |= x < 0 ? C.IN_LEFT : C.IN_RIGHT;
      if (Math.abs(y) > threshold) direction |= y < 0 ? C.IN_UP : C.IN_DOWN;
    }
    this.held.set(e.pointerId, direction);
  }

  private center(): void {
    this.stickId = null;
    this.cap.style.transform = '';
  }

  reset(): void {
    this.center();
    this.held.clear();
    this.taps = 0;
    for (const button of this.buttons.values()) button.classList.remove('down');
  }

  read(): number {
    let bits = this.taps;
    this.taps = 0;
    for (const bit of this.held.values()) bits |= bit;
    return bits;
  }
}
