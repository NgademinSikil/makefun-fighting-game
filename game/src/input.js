// EMBER CLASH — input.js
// Keyboard state for both players. Keys are tracked by `code` so the layout
// is the same on any keyboard. `pressed()` is an edge: true only on the frame
// the key went down, so a tap never fires twice. Call `endFrame()` once per
// game tick to clear the edges.

export class Input {
  constructor() {
    this.down = new Set();
    this.justPressed = new Set();
    this.onKey = null; // optional hook: called with the code of every keydown
    this._downHandler = (e) => {
      if (e.repeat) return;
      if (!this.down.has(e.code)) this.justPressed.add(e.code);
      this.down.add(e.code);
      if (this.onKey) this.onKey(e.code);
      // Keep the page from scrolling on arrows / space while fighting.
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
    };
    this._upHandler = (e) => this.down.delete(e.code);
    this._blurHandler = () => { this.down.clear(); this.justPressed.clear(); };
  }

  attach() {
    window.addEventListener('keydown', this._downHandler);
    window.addEventListener('keyup', this._upHandler);
    window.addEventListener('blur', this._blurHandler);
  }

  detach() {
    window.removeEventListener('keydown', this._downHandler);
    window.removeEventListener('keyup', this._upHandler);
    window.removeEventListener('blur', this._blurHandler);
  }

  held(code) {
    return this.down.has(code);
  }

  pressed(code) {
    return this.justPressed.has(code);
  }

  endFrame() {
    this.justPressed.clear();
  }
}

// One player's view of the keyboard: movement is held, attacks are edges.
export function playerInput(input, bindings) {
  return {
    left: input.held(bindings.left),
    right: input.held(bindings.right),
    jump: input.pressed(bindings.jump),
    block: input.held(bindings.block),
    punch: input.pressed(bindings.punch),
    kick: input.pressed(bindings.kick),
    special: input.pressed(bindings.special),
    anyAttack: input.pressed(bindings.punch) || input.pressed(bindings.kick) || input.pressed(bindings.special),
  };
}
