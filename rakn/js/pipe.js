// pipe.js: the two ends of the live line, on the browser's sound thread. Mic: what the microphone hears, brought down to the 16 kHz that Google
// wants, in pieces of 20 ms. Mouth: the captain's voice as it arrives, 24 kHz, played without a gap, and silenced at once when he is interrupted.
class Mic extends AudioWorkletProcessor {
  constructor() {
    super(); const r = sampleRate / 16000, PH = 64, w = Math.ceil(9 * Math.max(1, r)), fc = Math.min(1, 1 / r) * 0.93; this.step = r; this.w = w; this.PH = PH; this.tab = new Float32Array(w * PH + 2);
    for (let i = 0; i < this.tab.length; i++) { const t = i / PH, x = Math.PI * t * fc; this.tab[i] = t >= w ? 0 : fc * (x ? Math.sin(x) / x : 1) * (0.5 + 0.5 * Math.cos(Math.PI * t / w)); } // a low pass, so that nothing above 8 kHz folds back
    this.ring = new Float32Array(8192); this.n = 0; this.t = 0; this.out = new Int16Array(320); this.m = 0; this.sum = 0; this.x1 = this.y1 = 0; this.port.onmessage = () => { this.bye = true; }; // the call is over
  }
  process(inputs) {
    if (this.bye) return false; const x = inputs[0] && inputs[0][0]; if (!x) return true; const M = 8191; for (let i = 0; i < x.length; i++) this.ring[this.n++ & M] = x[i];
    while (this.t + this.w < this.n) {
      let s = 0; for (let i = Math.max(0, Math.ceil(this.t - this.w)), e = Math.floor(this.t + this.w); i <= e; i++) { const d = Math.abs(i - this.t) * this.PH, k = d | 0; s += this.ring[i & M] * (this.tab[k] + (d - k) * (this.tab[k + 1] - this.tab[k])); }
      const y = s - this.x1 + 0.94 * this.y1; this.x1 = s; this.y1 = y; this.sum += y * y; this.out[this.m++] = Math.max(-32768, Math.min(32767, Math.round(s * 32767))); this.t += this.step; // the loudness is taken without the rumble of an engine
      if (this.m === 320) { const pcm = this.out; this.port.postMessage({ pcm, rms: Math.sqrt(this.sum / 320) }, [pcm.buffer]); this.out = new Int16Array(320); this.m = 0; this.sum = 0; }
    }
    return true;
  }
}
class Mouth extends AudioWorkletProcessor {
  constructor() {
    super(); this.size = 1 << 21; this.q = new Float32Array(this.size); this.put = 0; this.at = 0; this.wait = true; this.first = 0; this.fade = 0; this.stop = 0; this.sum = 0; this.cnt = 0; // about 87 seconds of speech can wait here
    this.port.onmessage = ({ data }) => { if (data.pcm) { for (const v of data.pcm) this.q[this.put++ & (this.size - 1)] = v / 32768; if (!this.first) this.first = currentTime; if (this.put - this.at > this.size - 4) this.at = this.put - this.size + 4; } else if (data.flush) { this.fade = 1; this.stop = this.put; } else if (data.bye) this.bye = true; };
  }
  process(_, outputs) {
    if (this.bye) return false; const o = outputs[0], a = o[0], step = 24000 / sampleRate, M = this.size - 1; let left = this.put - this.at; if (this.wait && (left > 2400 || (left > 0 && currentTime - this.first > 0.25))) this.wait = false; // a tenth of a second in hand before he starts
    for (let i = 0; i < a.length; i++) {
      let v = 0; if (!this.wait && this.at + 2 < this.put) { const n = Math.floor(this.at), f = this.at - n, p0 = n > 0 ? this.q[(n - 1) & M] : 0, p1 = this.q[n & M], p2 = this.q[(n + 1) & M], p3 = this.q[(n + 2) & M]; v = p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0))); this.at += step; }
      if (this.fade) { this.fade -= 1 / (0.018 * sampleRate); v *= Math.max(0, this.fade); if (this.fade <= 0) { this.fade = 0; this.at = Math.max(this.at, this.stop); this.wait = true; this.first = 0; } } a[i] = v; this.sum += v * v; this.cnt++;
    }
    for (let c = 1; c < o.length; c++) o[c].set(a); if (!this.wait && this.at + 2 >= this.put) { this.wait = true; this.first = 0; this.at = this.put; } // he has run dry: a little in hand again before he goes on
    if (this.cnt >= sampleRate * 0.03) { this.port.postMessage({ at: Math.min(this.at, this.put), left: Math.max(0, this.put - this.at), rms: Math.sqrt(this.sum / this.cnt) }); this.cnt = 0; this.sum = 0; } return true;
  }
}
registerProcessor('mic', Mic); registerProcessor('mouth', Mouth);
