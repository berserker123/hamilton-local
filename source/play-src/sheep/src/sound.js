// 声音全部现场合成，不用音频文件
export function makeSound() {
  let ctx, master, buzz, rasp, raspF, noise, on = true;
  function start() {
    if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    ctx = new A();
    master = ctx.createGain(); master.gain.value = on ? .55 : 0; master.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    buzz = ctx.createGain(); buzz.gain.value = 0;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 620;
    for (const [f, g] of [[100, .5], [100.7, .4], [200, .16]]) {
      const o = ctx.createOscillator(), v = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.value = f; v.gain.value = g;
      o.connect(v).connect(lp); o.start();
    }
    lp.connect(buzz).connect(master);
    const n = ctx.createBufferSource(); n.buffer = noise; n.loop = true; n.start();
    raspF = ctx.createBiquadFilter(); raspF.type = 'bandpass'; raspF.frequency.value = 2600; raspF.Q.value = .7;
    rasp = ctx.createGain(); rasp.gain.value = 0;
    n.connect(raspF).connect(rasp).connect(master);
  }
  return {
    start,
    set(running, cut) {
      if (!ctx) return;
      const t = ctx.currentTime;
      buzz.gain.setTargetAtTime(running ? .11 + cut * .05 : 0, t, .04);
      rasp.gain.setTargetAtTime(cut * .3, t, .03);
      raspF.frequency.setTargetAtTime(1800 + cut * 1500, t, .05);
    },
    puff(v = 1) {
      if (!ctx) return;
      const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noise; f.type = 'lowpass';
      f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(140, t + .3);
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.5 * v, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .35);
      s.connect(f).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + .4);
    },
    toggle() { on = !on; if (ctx) master.gain.setTargetAtTime(on ? .55 : 0, ctx.currentTime, .02); return on; },
  };
}
