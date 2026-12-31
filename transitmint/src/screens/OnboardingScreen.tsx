import React, { useRef, useState } from 'react';
import {
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppTheme } from '../theme/theme';

interface OnboardingSlide {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  badgeText: string;
  secondaryIcon: keyof typeof Ionicons.glyphMap;
  tertiaryIcon: keyof typeof Ionicons.glyphMap;
}

const SLIDES: OnboardingSlide[] = [
  {
    id: 'wallet',
    eyebrow: 'DIGITAL PASS WALLET',
    title: 'One wallet for\nevery ride',
    description:
      'Keep your Metro, Bus, Rail, and Ferry passes organized offline with live validity countdowns and renewal reminders.',
    icon: 'wallet',
    badgeText: '100% Offline Ready',
    secondaryIcon: 'subway-outline',
    tertiaryIcon: 'bus-outline',
  },
  {
    id: 'planner',
    eyebrow: 'SMART FARE PLANNER',
    title: 'Stop overpaying\nfor commutes',
    description:
      'Compare pay-as-you-go fares against weekly and monthly passes instantly to discover your exact break-even point.',
    icon: 'calculator',
    badgeText: 'Save up to 35%',
    secondaryIcon: 'sparkles-outline',
    tertiaryIcon: 'trending-down-outline',
  },
  {
    id: 'history',
    eyebrow: 'TRIP & BUDGET TRACKING',
    title: 'Log every trip\nin two taps',
    description:
      'Use saved route presets, monitor your monthly transit budget, and review all your savings in one clean timeline.',
    icon: 'navigate',
    badgeText: 'Built for Daily Riders',
    secondaryIcon: 'checkmark-circle-outline',
    tertiaryIcon: 'time-outline',
  },
];

interface OnboardingScreenProps {
  theme: AppTheme;
  onComplete: () => void;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  theme,
  onComplete,
}) => {
  const c = theme.colors;
  const { width } = useWindowDimensions();
  const listRef = useRef<FlatList<OnboardingSlide>>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const isLast = activeIndex === SLIDES.length - 1;

  const handleMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const nextIndex = Math.round(e.nativeEvent.contentOffset.x / width);
    if (nextIndex !== activeIndex) {
      setActiveIndex(nextIndex);
    }
  };

  const handleNext = () => {
    if (isLast) {
      onComplete();
      return;
    }
    const next = activeIndex + 1;
    listRef.current?.scrollToIndex({ index: next, animated: true });
    setActiveIndex(next);
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View style={[styles.brandPill, { backgroundColor: c.primarySoft }]}>
          <Ionicons name="subway" size={14} color={c.primary} />
          <Text style={[styles.brandPillText, { color: c.primary }]}>TransitMint</Text>
        </View>
        {!isLast ? (
          <Pressable onPress={onComplete} hitSlop={10} style={styles.skipBtn}>
            <Text style={[styles.skipText, { color: c.textMuted }]}>Skip</Text>
          </Pressable>
        ) : (
          <View style={styles.skipPlaceholder} />
        )}
      </View>

      {/* Swipeable Slides */}
      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleMomentumEnd}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            {/* Layered Hero Illustration */}
            <View style={[styles.illustrationCard, { backgroundColor: c.passBg }]}>
              <View style={[styles.orbA, { backgroundColor: c.passBgAccent }]} />
              <View style={styles.orbB} />

              <View style={styles.floatingChipTop}>
                <Ionicons name={item.secondaryIcon} size={16} color="#5EEAD4" />
                <Text style={styles.floatingChipText}>{item.badgeText}</Text>
              </View>

              <View style={styles.centerIconRing}>
                <View style={styles.centerIconBox}>
                  <Ionicons name={item.icon} size={46} color="#0B3D38" />
                </View>
              </View>

              <View style={styles.floatingIconBottom}>
                <Ionicons name={item.tertiaryIcon} size={18} color="#FFFFFF" />
              </View>
            </View>

            {/* Copy */}
            <View style={styles.copyBlock}>
              <Text style={[styles.eyebrow, { color: c.primary }]}>{item.eyebrow}</Text>
              <Text style={[styles.title, { color: c.text }]}>{item.title}</Text>
              <Text style={[styles.description, { color: c.textSecondary }]}>
                {item.description}
              </Text>
            </View>
          </View>
        )}
      />

      {/* Footer Controls */}
      <View style={styles.footer}>
        <View style={styles.dotsRow}>
          {SLIDES.map((slide, idx) => {
            const active = idx === activeIndex;
            return (
              <View
                key={slide.id}
                style={[
                  styles.dot,
                  {
                    width: active ? 26 : 8,
                    backgroundColor: active ? c.primary : c.border,
                  },
                ]}
              />
            );
          })}
        </View>

        <Pressable
          onPress={handleNext}
          style={({ pressed }) => [
            styles.ctaButton,
            { backgroundColor: c.primary, opacity: pressed ? 0.9 : 1 },
          ]}
        >
          <Text style={styles.ctaText}>{isLast ? 'Get Started' : 'Continue'}</Text>
          <Ionicons
            name={isLast ? 'checkmark-circle-outline' : 'arrow-forward'}
            size={20}
            color="#FFFFFF"
          />
        </Pressable>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 6,
  },
  brandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  brandPillText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  skipBtn: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  skipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  skipPlaceholder: {
    width: 44,
  },
  slide: {
    flex: 1,
    paddingHorizontal: 22,
    paddingTop: 18,
    justifyContent: 'center',
    gap: 32,
  },
  illustrationCard: {
    height: 290,
    borderRadius: 28,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 6,
  },
  orbA: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    top: -70,
    right: -60,
    opacity: 0.7,
  },
  orbB: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: 'rgba(94, 234, 212, 0.16)',
    bottom: -60,
    left: -40,
  },
  centerIconRing: {
    width: 126,
    height: 126,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(167,243,208,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerIconBox: {
    width: 92,
    height: 92,
    borderRadius: 28,
    backgroundColor: '#5EEAD4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingChipTop: {
    position: 'absolute',
    top: 22,
    left: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  floatingChipText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  floatingIconBottom: {
    position: 'absolute',
    bottom: 22,
    right: 22,
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyBlock: {
    gap: 10,
    paddingHorizontal: 4,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '800',
    letterSpacing: -0.7,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
  },
  footer: {
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 22,
    gap: 20,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    height: 8,
    borderRadius: 999,
  },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 18,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
