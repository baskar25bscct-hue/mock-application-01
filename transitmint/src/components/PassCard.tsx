import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TransitPass } from '../models/transit';
import { MODE_META } from '../data/mockData';
import { AppTheme } from '../theme/theme';

interface PassCardProps {
  theme: AppTheme;
  pass: TransitPass;
  compact?: boolean;
  onPress?: () => void;
}

export const PassCard: React.FC<PassCardProps> = ({
  theme,
  pass,
  compact = false,
  onPress,
}) => {
  const c = theme.colors;
  const modeIcon = pass.mode === 'all' ? 'layers-outline' : MODE_META[pass.mode].icon;

  const statusConfig = {
    active: { label: `${pass.daysLeft}d left`, bg: 'rgba(16,185,129,0.22)', text: '#6EE7B7' },
    expiring: { label: `Expiring · ${pass.daysLeft}d`, bg: 'rgba(245,158,11,0.24)', text: '#FCD34D' },
    expired: { label: 'Expired', bg: 'rgba(239,68,68,0.24)', text: '#FCA5A5' },
  }[pass.status];

  const isExpired = pass.status === 'expired';
  const progress =
    pass.ridesLimit && pass.ridesLimit > 0
      ? Math.min(1, pass.ridesUsed / pass.ridesLimit)
      : null;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: isExpired ? '#263230' : c.passBg,
          opacity: pressed && onPress ? 0.94 : 1,
          padding: compact ? 16 : 20,
        },
      ]}
    >
      {/* Decorative translucent geometric accent */}
      <View
        pointerEvents="none"
        style={[
          styles.orbLarge,
          { backgroundColor: isExpired ? 'rgba(255,255,255,0.04)' : c.passBgAccent },
        ]}
      />
      <View
        pointerEvents="none"
        style={[
          styles.orbSmall,
          { backgroundColor: isExpired ? 'rgba(255,255,255,0.03)' : 'rgba(45,212,191,0.18)' },
        ]}
      />

      <View style={styles.topRow}>
        <View style={styles.brandRow}>
          <View style={styles.iconCircle}>
            <Ionicons name={modeIcon} size={18} color="#FFFFFF" />
          </View>
          <View>
            <Text style={[styles.zoneText, { color: c.passTextMuted }]}>{pass.zone}</Text>
            <Text style={[styles.nameText, { color: c.passText }]} numberOfLines={1}>
              {pass.name}
            </Text>
          </View>
        </View>

        <View style={[styles.statusBadge, { backgroundColor: statusConfig.bg }]}>
          <Text style={[styles.statusText, { color: statusConfig.text }]}>
            {statusConfig.label}
          </Text>
        </View>
      </View>

      {progress !== null && (
        <View style={styles.progressSection}>
          <View style={styles.progressLabels}>
            <Text style={styles.progressCaption}>Rides remaining</Text>
            <Text style={styles.progressValue}>
              {(pass.ridesLimit ?? 0) - pass.ridesUsed} / {pass.ridesLimit}
            </Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
          </View>
        </View>
      )}

      <View style={styles.bottomRow}>
        <View>
          <Text style={styles.metaLabel}>VALIDITY</Text>
          <Text style={styles.metaValue}>
            {pass.startDate} – {pass.endDate}
          </Text>
        </View>
        <View style={styles.codeBlock}>
          <Ionicons name="wifi-outline" size={16} color={c.passTextMuted} style={styles.nfcIcon} />
          <Text style={styles.codeText}>{pass.code}</Text>
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    overflow: 'hidden',
    position: 'relative',
    gap: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 5,
  },
  orbLarge: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    right: -46,
    top: -60,
    opacity: 0.65,
  },
  orbSmall: {
    position: 'absolute',
    width: 110,
    height: 110,
    borderRadius: 55,
    left: -28,
    bottom: -42,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoneText: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  nameText: {
    fontSize: 16,
    fontWeight: '700',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  progressSection: {
    gap: 6,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressCaption: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 12,
  },
  progressValue: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  progressTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#34D399',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  metaLabel: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  metaValue: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  codeBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  nfcIcon: {
    transform: [{ rotate: '90deg' }],
  },
  codeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.6,
  },
});
