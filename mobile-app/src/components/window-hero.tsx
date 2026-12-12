import { useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Sparkles } from 'lucide-react-native';
import { Serif, shadow, useColors } from '@/constants/theme';
import { creditLine, SCENES } from '@/lib/scenes';
import { useLang } from '@/lib/i18n';

/** Website hero: "pull the cord" to change the view out of the window. */
export function WindowHero() {
  const c = useColors();
  const { t } = useLang();
  const [index, setIndex] = useState(0);
  const [pull] = useState(() => new Animated.Value(0));
  const [blinds] = useState(() => new Animated.Value(0));
  const scene = SCENES[index];

  const change = () => {
    Animated.sequence([
      Animated.timing(pull, { toValue: 26, duration: 140, useNativeDriver: true }),
      Animated.spring(pull, { toValue: 0, friction: 3, tension: 120, useNativeDriver: true }),
    ]).start();
    Animated.timing(blinds, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(() => {
      setIndex(i => (i + 1) % SCENES.length);
      Animated.timing(blinds, { toValue: 0, duration: 380, delay: 80, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    });
  };

  const credit = creditLine(scene);
  return (
    <View style={[styles.hero, shadow(c, 1.6)]}>
      <Image source={scene.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} accessibilityLabel={t(scene.zh, scene.en)} />
      <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(10,25,18,0.15)', 'rgba(10,25,18,0.78)']} style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" style={styles.blinds}>
        {Array.from({ length: 9 }).map((_, i) => (
          <Animated.View key={i} style={[styles.slat, { opacity: blinds, transform: [{ scaleY: blinds }] }]} />
        ))}
      </View>

      <Animated.View style={[styles.cordWrap, { transform: [{ translateY: pull }] }]}>
        <View style={styles.cord} />
        <Pressable onPress={change} accessibilityRole="button" accessibilityLabel={t('拉一下，换个窗外风景', 'Pull the cord for a new view')} hitSlop={18} style={{ alignItems: 'center' }}>
          <View style={[styles.knob, { backgroundColor: c.kowhai }]}><View style={styles.knobDot} /></View>
          <Text style={styles.cordHint}>{t('拉一下窗外', 'Pull me')}</Text>
        </Pressable>
      </Animated.View>

      <View style={styles.content}>
        <View style={styles.sticker}>
          <Sparkles size={12} color="#F6D28B" />
          <Text style={styles.stickerText}>{t('窗外：', 'View: ')}{t(scene.zh, scene.en)}</Text>
        </View>
        <Text style={styles.h1}>{t('在汉密尔顿，把日子过得更顺手', 'Life in Hamilton, made a little easier')}</Text>
        <Text style={styles.lead}>{t('从一日三餐到周末时光，找到离生活近一点的信息。', 'From the weekly shop to a weekend outside. Find the local information that makes everyday life a little easier.')}</Text>
        {!!credit && <Text style={styles.credit}>{t('照片：', 'Photo: ')}{credit}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { height: 236, borderRadius: 28, overflow: 'hidden', backgroundColor: '#2A4436', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  blinds: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 5 },
  slat: { flex: 1, backgroundColor: '#EAE4D7', borderBottomWidth: 1, borderColor: 'rgba(26,60,46,0.12)' },
  cordWrap: { position: 'absolute', top: -6, right: 26, alignItems: 'center', zIndex: 10 },
  cord: { width: 2, height: 64, backgroundColor: 'rgba(255,255,255,0.85)' },
  knob: { width: 22, height: 30, borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  knobDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#fff' },
  cordHint: { marginTop: 6, color: '#fff', fontSize: 10, fontWeight: '700', backgroundColor: 'rgba(0,0,0,0.35)', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' },
  content: { position: 'absolute', left: 16, right: 16, bottom: 14, gap: 6 },
  sticker: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', backgroundColor: 'rgba(0,0,0,0.38)', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  stickerText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  h1: { color: '#fff', fontFamily: Serif, fontSize: 21, fontWeight: '700', lineHeight: 29 },
  lead: { color: 'rgba(255,255,255,0.88)', fontSize: 12, lineHeight: 17 },
  credit: { color: 'rgba(255,255,255,0.6)', fontSize: 9 },
});
