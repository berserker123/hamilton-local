// Six New Zealand birds as 44 x 40 dot bitmaps for the ticket printer, and what they have to say.
const K = '#1d1b19', W = '#fcfbf7';
const make = draw => {
  const c = document.createElement('canvas'); c.width = 44; c.height = 40;
  const g = c.getContext('2d', { willReadFrequently: true });
  const fill = (d, color = K) => { g.fillStyle = color; g.fill(new Path2D(d)); };
  const line = (d, w = 1.6, color = K) => { g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(new Path2D(d)); };
  const dot = (x, y, r, color = K) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  draw({ fill, line, dot });
  // Hard edges only: a thermal head prints a dot or nothing.
  const d = g.getImageData(0, 0, 44, 40);
  for (let i = 0; i < d.data.length; i += 4) { const on = d.data[i + 3] > 127; const dark = d.data[i] < 128; d.data.set(on ? (dark ? [29, 27, 25, 255] : [252, 251, 247, 255]) : [0, 0, 0, 0], i); }
  g.putImageData(d, 0, 0);
  return c;
};

export const BIRDS = {
  kiwi: { name: 'Kiwi', bitmap: make(({ fill, line, dot }) => {
    fill('M4 21C4 11 13 7 21 8c5 .6 7 2 10 1 5-1.5 9 2 8 6-.8 3.5-4 4-6 6-3 3.5-5 10-15 10C10 31 4 28 4 21z');
    line('M38 15c3 4 4 9 4.5 15', 1.7); dot(35, 13, 1.3, W);
    line('M16 30l-2 7h5M23 29l1 8h5', 1.8); line('M10 17l2 3M15 14l2 3M12 24l2 2M20 19l2 3M24 13l2 2', 1, W);
  }) },
  pukeko: { name: 'Pūkeko', bitmap: make(({ fill, line, dot }) => {
    fill('M5 20c5-6 13-7 18-5 3-2 3-7 6-10 3-2.5 8-1 8 3 0 5-4 7-5 12-1 7-7 9-14 8C12 27 9 24 5 20z');
    fill('M34 4l8 5-7 3z'); dot(33, 7, 1.3, W); fill('M4 19l6 1-3 5z', W); line('M4 19l5 5', 1.2);
    line('M18 28l-1 9m-4 0h8M24 27l3 5-2 6m-3 0h8', 1.5); line('M13 20c4 3 8 3 12 0', 1, W);
  }) },
  tui: { name: 'Tūī', bitmap: make(({ fill, line, dot }) => {
    fill('M2 34l10-12c2-7 8-10 14-11 1-5 5-7 9-6 4 1 5 5 3 9-1 8-6 15-15 16-5 .5-8 1-11 3l-5 4z');
    line('M38 8c2 .5 4 2 5 4', 1.6); dot(34, 9, 1.2, W); dot(35, 17, 2.3, W); dot(33.5, 20.5, 1.8, W);
    line('M14 25c4 0 9-2 12-6M16 21c3 0 6-1 8-4', 1, W); line('M23 30l1 6M28 28l2 7', 1.5); line('M12 37h30', 2);
  }) },
  kereru: { name: 'Kererū', bitmap: make(({ fill, line, dot }) => {
    fill('M3 32c3-10 8-18 18-20 2-5 5-8 9-8 5 0 7 4 6 8 4 4 4 12 0 17-4 4.5-12 5-18 3l-8 2z');
    fill('M37 15c3 5 2 11-1 14-4 4-10 4-13 2 6-3 9-8 9-14z', W); line('M36.5 13c4 5 3 12-.5 16-4 4-10 4.5-14 3', 1.3);
    line('M36 9l4 1.5-3 1.5', 1.5); dot(32, 8.5, 1.3, W); line('M10 27c5 0 10-3 13-8M14 21c3 0 6-1.5 8-4', 1, W);
    line('M24 33l0 3M29 32l0 4', 1.6); line('M14 37h26', 2);
  }) },
  fantail: { name: 'Pīwakawaka', bitmap: make(({ fill, line, dot }) => {
    fill('M20 25L1 21 2 13 6 6 13 2l8 1 5 4z'); line('M20 24L3 17M21 23L6 8M22 22L14 4M23 21l-1-16', 1.3, W);
    fill('M17 24c2-6 8-9 13-9 1-3 4-4 7-3 4 1 4 6 2 8-2 7-7 11-13 11-5 0-9-3-9-7z');
    line('M40 15l3 1-3 1', 1.3); dot(36.5, 15.5, 1.2, W); line('M31 21c3 1 5 1 7-1', 1.2, W);
    line('M26 30l-1 6M30 29l1 7', 1.3); line('M16 37h24', 2);
  }) },
  ruru: { name: 'Ruru', bitmap: make(({ fill, line, dot }) => {
    fill('M9 14c0-7 6-11 13-11s13 4 13 11c0 4 1 7 1 11 0 7-6 11-14 11S8 32 8 25c0-4 1-7 1-11z');
    dot(16, 14, 5.2, W); dot(28, 14, 5.2, W); dot(16.5, 14, 2.7); dot(27.5, 14, 2.7); dot(17.5, 13, .8, W); dot(28.5, 13, .8, W);
    fill('M22 16l2 4-2 2.5L20 20z', W); line('M15 25v2M20 26v2M25 26v2M30 25v2M17.5 30v2M22.5 31v2M27.5 30v2', 1.3, W);
    line('M4 37h36', 2); line('M17 35v2M27 35v2', 2);
  }) },
};

export const QUIPS = [
  { bird: 'kiwi', zh: '我白天不出门。你替我去。', en: "I don't do daytime. You go for me." },
  { bird: 'kiwi', zh: '我靠两条腿走遍林子，你有车还赖在家？', en: 'I walk everywhere. You have a car. Off you go.' },
  { bird: 'pukeko', zh: '过马路我从来不看车。你别学。', en: 'I never look before crossing. Do not copy me.' },
  { bird: 'pukeko', zh: '昨天路边那只不是我，我们都长这样。', en: "That wasn't me by the road. We all look like this." },
  { bird: 'tui', zh: '刚才响的不是你手机，是我。', en: "That wasn't your phone. That was me." },
  { bird: 'kereru', zh: '吃太饱，飞不动，先坐会儿。', en: 'Ate too much. Cannot fly. Sitting a while.' },
  { bird: 'kereru', zh: '对，我从树上掉下来了。别拍。', en: 'Yes, I fell out of the tree. Phone away, please.' },
  { bird: 'fantail', zh: '我不是跟着你，是跟着你踢起来的虫子。', en: "I'm not following you. I'm following your bugs." },
  { bird: 'ruru', zh: '早点回家。晚上这片归我管。', en: 'Home by dark, please. Nights are my shift.' },
  { bird: 'ruru', zh: '我没瞪你，我眼睛就长这样。', en: "I'm not staring. This is just my face." },
];
