// A recording per shot. Keep the active and upcoming downloads only.
export class Narrator {
  constructor(sfx) {
    this.sfx = sfx;
    this.on = true;
    this.clips = new Map();
    this.pauses = new Set();
    document.addEventListener('visibilitychange', () => this.pauseFor('hidden', document.hidden));
  }

  prepare(key) {
    if (!key || this.clips.has(key)) return;
    const clip = fetch('world/assets/voice/' + key + '.mp3?v=2', { signal: AbortSignal.timeout(12000) })
      .then(response => {
        if (!response.ok) throw new Error('Missing narration ' + key);
        return response.arrayBuffer();
      }).catch(error => { console.warn(error); return null; });
    this.clips.set(key, clip);
    for (const old of this.clips.keys()) {
      if (this.clips.size <= 2) break;
      if (old !== this.key && old !== key) this.clips.delete(old);
    }
  }

  say(key) {
    this.stop();
    this.key = key;
    this.offset = 0;
    this.prepare(key);
    this.sync();
  }

  pauseFor(reason, on) {
    if (on) this.pauses.add(reason);
    else this.pauses.delete(reason);
    this.sync();
  }

  stop() {
    this.key = null;
    this.buffer = null;
    this.sync();
  }

  async sync() {
    const ctx = this.sfx.context;
    const token = this.token = Symbol();
    const enabled = this.on && !this.sfx.muted && this.key && ctx;
    if (!enabled || this.pauses.size) {
      if (this.source) {
        this.offset += ctx.currentTime - this.started;
        this.source.onended = null;
        this.source.stop();
        this.source = null;
        this.sfx.duck(false);
      }
      this.busy = false;
      return;
    }
    if (this.source) return;
    this.busy = true;
    try {
      if (!this.buffer) {
        const bytes = await this.clips.get(this.key);
        if (token !== this.token) return;
        if (!bytes) throw new Error('Narration unavailable');
        const decoded = await ctx.decodeAudioData(bytes.slice(0));
        if (token !== this.token) return;
        this.buffer = decoded;
      }
      const source = ctx.createBufferSource();
      source.buffer = this.buffer;
      source.connect(ctx.destination);
      source.onended = () => {
        if (this.source !== source) return;
        this.source = null;
        this.ended = performance.now();
        this.stop();
      };
      this.started = ctx.currentTime;
      source.start(0, this.offset);
      this.source = source;
      this.sfx.duck(true);
    } catch (error) {
      if (token === this.token) this.stop();
      console.warn(error);
    }
  }

  idle() {
    return !this.busy && !this.pauses.size && (!this.ended || performance.now() - this.ended > 420);
  }
}
