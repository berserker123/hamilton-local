import { useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Clock, Pause, Play, Sun, Sunrise, Sunset } from 'lucide-react-native';
import { Callout, Card, Copy, DetailScreen, InfoRow, Meta, Tag, Tags, Title } from '@/components/content';
import { shadow, useColors } from '@/constants/theme';
import { monthDay } from '@/lib/dates';
import { bracket, DAY, hm, nzClock, phase, sunAltitude, sunDay, timelineStops, type HoursManifest } from '@/lib/hours';
import { frameSource, prefetchFrames, useHoursManifest } from '@/lib/hours-data';

const SPEEDS = [2, 8, 30]; // minutes of scene time per second

export default function HoursScreen() {
  const c = useColors();
  const m = useHoursManifest();
  const { height } = useWindowDimensions();
  const weather = m.weathers[0];
  const scene = sunDay(m.renderDate, m.lat, m.lng);
  const today = nzClock();
  const real = sunDay(today.date, m.lat, m.lng);

  const [start] = useState(() => today.minutes);
  const [t] = useState(() => new Animated.Value(start));
  const [mix] = useState(() => new Animated.Value(bracket(m.frames, start).mix));
  const tRef = useRef(start);
  const [pair, setPair] = useState(() => { const b = bracket(m.frames, start); return [b.a, b.b]; });
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  const seek = (value: number) => {
    const v = ((value % DAY) + DAY) % DAY;
    tRef.current = v;
    t.setValue(v);
    const b = bracket(m.frames, v);
    mix.setValue(b.mix);
    setPair(p => (p[0] === b.a && p[1] === b.b ? p : [b.a, b.b]));
  };

  // A newly published manifest can have different frames: re-bracket and start downloading.
  useEffect(() => { seek(tRef.current); prefetchFrames(m, weather, tRef.current); }, [m]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = 0;
    const step = (now: number) => {
      if (last) seek(tRef.current + ((now - last) / 1000) * SPEEDS[speed]);
      last = now;
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing, speed]); // eslint-disable-line react-hooks/exhaustive-deps

  const sceneHeight = Math.min(Math.round(height * 0.55), 620);
  return (
    <DetailScreen>
      <View style={[styles.scene, { height: sceneHeight }, shadow(c, 1.4)]}>
        <Image source={frameSource(m, weather, m.frames[pair[0]])} style={StyleSheet.absoluteFill} contentFit="cover" transition={0} cachePolicy="disk" accessibilityLabel={m.name} />
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: mix }]} pointerEvents="none">
          <Image source={frameSource(m, weather, m.frames[pair[1]])} style={StyleSheet.absoluteFill} contentFit="cover" transition={0} cachePolicy="disk" />
        </Animated.View>
        <LinearGradient colors={['rgba(0,0,0,0.45)', 'rgba(0,0,0,0)']} style={styles.topShade} pointerEvents="none" />
        <TimeBadge t={t} initial={start} m={m} noon={scene.noon} />
        {m.placeholder && <View style={styles.placeholder}><Text style={styles.placeholderText}>占位图</Text></View>}
      </View>

      <Timeline t={t} getT={() => tRef.current} m={m} sun={scene} onSeek={v => { setPlaying(false); seek(v); }} />

      <View style={styles.controls}>
        <Pressable accessibilityRole="button" accessibilityLabel={playing ? '暂停' : '播放'} onPress={() => setPlaying(p => !p)} style={[styles.round, { backgroundColor: c.tint }]}>
          {playing ? <Pause size={18} color={c.onTint} /> : <Play size={18} color={c.onTint} />}
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`播放速度：每秒 ${SPEEDS[speed]} 分钟，点一下切换`} onPress={() => setSpeed(s => (s + 1) % SPEEDS.length)} style={[styles.pill, { backgroundColor: c.chip }]}>
          <Text style={{ color: c.text, fontWeight: '700', fontSize: 13 }}>每秒 {SPEEDS[speed]} 分钟</Text>
        </Pressable>
        <View style={{ flex: 1 }} />
        <Pressable accessibilityRole="button" accessibilityLabel="跳到现在的新西兰时间" onPress={() => { setPlaying(false); seek(nzClock().minutes); }} style={[styles.pill, { backgroundColor: c.soft }]}>
          <Clock size={15} color={c.tint} />
          <Text style={{ color: c.tint, fontWeight: '800', fontSize: 13 }}>现在</Text>
        </Pressable>
      </View>

      <Title kicker={<Tags><Tag tone="kowhai">汉密尔顿一日</Tag><Tag>{m.name}</Tag></Tags>}>今日 Hamilton</Title>
      <Card>
        <InfoRow icon={<Sunrise size={18} color={c.kowhai} />} label="日出">{hm(real.sunrise)}</InfoRow>
        <InfoRow icon={<Sun size={18} color={c.kowhai} />} label="正午（太阳最高）">{hm(real.noon)}</InfoRow>
        <InfoRow icon={<Sunset size={18} color={c.accent} />} label="日落">{hm(real.sunset)}</InfoRow>
        <InfoRow icon={<Sun size={18} color={c.accent} />} label="黄金时段（适合拍照）">{`早上 ${hm(real.sunrise)}–${hm(real.goldenMorningEnd)} · 傍晚 ${hm(real.goldenEveningStart)}–${hm(real.sunset)}`}</InfoRow>
      </Card>
      <Meta>{monthDay(today.date)}的时间，按 Hamilton 的经纬度计算。上面的画面按 {monthDay(m.renderDate)} 绘制，两者的日出日落会差几分钟到几小时。</Meta>

      <Callout title="关于这个画面">
        <Copy>{m.placeholder ? '现在显示的是照片调色做的占位图，只有 4 个时刻。用真实地形渲染的场景做好后会自动替换，不需要更新 app。' : `用 LiDAR 地形和航拍影像渲染，共 ${m.frames.length} 个时刻，中间的时间由相邻两张画面淡入淡出过渡。`}</Copy>
        <Copy muted style={{ fontSize: 12, lineHeight: 18 }}>{m.attribution}</Copy>
      </Callout>
    </DetailScreen>
  );
}

/** Top-left "14:30 · 白天": listens to the time value so dragging does not re-render the whole page. */
function TimeBadge({ t, initial, m, noon }: { t: Animated.Value; initial: number; m: HoursManifest; noon: number }) {
  const [min, setMin] = useState(() => Math.round(initial) % DAY);
  useEffect(() => {
    const id = t.addListener(({ value }) => { const r = Math.round(value) % DAY; setMin(p => (p === r ? p : r)); });
    return () => t.removeListener(id);
  }, [t]);
  const label = phase(sunAltitude(m.renderDate, min, m.lat, m.lng), min, noon);
  return (
    <View style={styles.badge} pointerEvents="none" accessibilityLiveRegion="polite">
      <Text style={styles.badgeTime}>{hm(min)}</Text>
      <Text style={styles.badgePhase}>{label}</Text>
    </View>
  );
}

function Timeline({ t, getT, m, sun, onSeek }: { t: Animated.Value; getT: () => number; m: HoursManifest; sun: ReturnType<typeof sunDay>; onSeek: (minutes: number) => void }) {
  const c = useColors();
  const [width, setWidth] = useState(0);
  const geo = useRef({ left: 0, width: 1 });
  const seekRef = useRef(onSeek);
  useEffect(() => { seekRef.current = onSeek; });
  const stops = timelineStops(m.renderDate, m.lat, m.lng);
  const at = (x: number) => Math.max(0, Math.min(DAY - 1, (x / geo.current.width) * DAY));

  // The handlers read the refs only when a touch event fires, never during render.
  // eslint-disable-next-line react-hooks/refs
  const [responder] = useState(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: e => {
      geo.current.left = e.nativeEvent.pageX - e.nativeEvent.locationX;
      seekRef.current(at(e.nativeEvent.locationX));
    },
    onPanResponderMove: (_, g) => seekRef.current(at(g.moveX - geo.current.left)),
  }));

  const x = (minutes: number) => (minutes / DAY) * width;
  const marks = [
    { m: sun.sunrise, label: `日出 ${hm(sun.sunrise)}` },
    { m: sun.noon, label: '正午' },
    { m: sun.sunset, label: `日落 ${hm(sun.sunset)}` },
  ];
  const thumbX = t.interpolate({ inputRange: [0, DAY], outputRange: [0, width || 1] });
  return (
    <View style={{ gap: 6 }}>
      <View
        {...responder.panHandlers}
        onLayout={e => { setWidth(e.nativeEvent.layout.width); geo.current.width = e.nativeEvent.layout.width || 1; }}
        style={styles.trackHit}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="时间轴，拖动查看一天中不同时刻"
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={e => {
          onSeek(getT() + (e.nativeEvent.actionName === 'increment' ? 60 : -60));
        }}
      >
        <View pointerEvents="none" style={styles.track}>
          <LinearGradient colors={stops.colors as [string, string, ...string[]]} locations={stops.locations as [number, number, ...number[]]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
        </View>
        {width > 0 && marks.map(k => <View key={k.label} pointerEvents="none" style={[styles.tick, { left: x(k.m) - 1 }]} />)}
        {width > 0 && (
          <Animated.View pointerEvents="none" style={[styles.thumb, { borderColor: c.tint, transform: [{ translateX: thumbX }] }]} />
        )}
      </View>
      <View style={{ height: 18 }}>
        {width > 0 && marks.map(k => (
          <Text key={k.label} style={[styles.markLabel, { color: c.secondary, left: Math.max(0, Math.min(width - 80, x(k.m) - 40)) }]}>{k.label}</Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { borderRadius: 26, overflow: 'hidden', backgroundColor: '#0E1A3A' },
  topShade: { position: 'absolute', left: 0, right: 0, top: 0, height: 110 },
  badge: { position: 'absolute', left: 18, top: 16 },
  badgeTime: { color: '#fff', fontSize: 34, fontWeight: '800', fontVariant: ['tabular-nums'], textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 8 },
  badgePhase: { color: 'rgba(255,255,255,0.92)', fontSize: 14, fontWeight: '700', marginTop: -2 },
  placeholder: { position: 'absolute', right: 14, top: 16, backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  placeholderText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  trackHit: { height: 44, justifyContent: 'center' },
  track: { height: 14, borderRadius: 7, overflow: 'hidden' },
  tick: { position: 'absolute', width: 2, height: 22, top: 11, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.85)' },
  thumb: { position: 'absolute', left: -13, top: 9, width: 26, height: 26, borderRadius: 13, borderWidth: 3, backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
  markLabel: { position: 'absolute', width: 80, textAlign: 'center', fontSize: 11, fontWeight: '600' },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  round: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 36, borderRadius: 18 },
});
