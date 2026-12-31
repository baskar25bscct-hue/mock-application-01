import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PassStatus, TransitPass } from '../models/transit';
import { AppTheme } from '../theme/theme';
import { PassCard } from '../components/PassCard';

interface PassesScreenProps {
  theme: AppTheme;
  passes: TransitPass[];
  onToggleAutoRenew: (passId: string) => void;
}

const FILTERS: { key: 'all' | PassStatus; label: string }[] = [
  { key: 'all', label: 'All Passes' },
  { key: 'active', label: 'Active' },
  { key: 'expiring', label: 'Expiring' },
  { key: 'expired', label: 'Expired' },
];

export const PassesScreen: React.FC<PassesScreenProps> = ({
  theme,
  passes,
  onToggleAutoRenew,
}) => {
  const c = theme.colors;
  const [filter, setFilter] = useState<'all' | PassStatus>('all');

  const filtered = filter === 'all' ? passes : passes.filter((p) => p.status === filter);
  const activeCount = passes.filter((p) => p.status !== 'expired').length;

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: c.text }]}>Pass Wallet</Text>
          <Text style={[styles.subtitle, { color: c.textMuted }]}>
            {activeCount} active pass{activeCount === 1 ? '' : 'es'} ready to tap
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: c.primarySoft }]}>
          <Ionicons name="shield-checkmark-outline" size={16} color={c.primary} />
          <Text style={[styles.badgeText, { color: c.primary }]}>Offline</Text>
        </View>
      </View>

      {/* Filter Pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
        {FILTERS.map((f) => {
          const active = f.key === filter;
          return (
            <Pressable
              key={f.key}
              onPress={() => setFilter(f.key)}
              style={[
                styles.filterChip,
                {
                  backgroundColor: active ? c.primary : c.surface,
                  borderColor: active ? c.primary : c.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  { color: active ? '#FFFFFF' : c.textSecondary },
                ]}
              >
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Pass Cards + Controls */}
      <View style={styles.passList}>
        {filtered.map((pass) => (
          <View key={pass.id} style={styles.passGroup}>
            <PassCard theme={theme} pass={pass} compact />
            <View
              style={[
                styles.passMetaBar,
                { backgroundColor: c.surface, borderColor: c.border },
              ]}
            >
              <View>
                <Text style={[styles.metaLabel, { color: c.textMuted }]}>Pass Cost</Text>
                <Text style={[styles.metaValue, { color: c.text }]}>
                  ${pass.price.toFixed(2)} · {pass.ridesUsed} rides used
                </Text>
              </View>
              <Pressable
                onPress={() => onToggleAutoRenew(pass.id)}
                style={[
                  styles.renewToggle,
                  {
                    backgroundColor: pass.autoRenew ? c.successSoft : c.surfaceMuted,
                  },
                ]}
              >
                <Ionicons
                  name={pass.autoRenew ? 'sync-circle' : 'sync-circle-outline'}
                  size={16}
                  color={pass.autoRenew ? c.success : c.textMuted}
                />
                <Text
                  style={[
                    styles.renewText,
                    { color: pass.autoRenew ? c.success : c.textSecondary },
                  ]}
                >
                  {pass.autoRenew ? 'Auto-renew On' : 'Auto-renew Off'}
                </Text>
              </Pressable>
            </View>
          </View>
        ))}

        {filtered.length === 0 && (
          <View style={[styles.emptyCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Ionicons name="wallet-outline" size={32} color={c.textMuted} />
            <Text style={[styles.emptyTitle, { color: c.text }]}>No passes in this filter</Text>
            <Text style={[styles.emptySub, { color: c.textMuted }]}>
              Try switching filters to view your other transit passes.
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 28,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  filterRow: {
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
  },
  passList: {
    gap: 16,
  },
  passGroup: {
    gap: 8,
  },
  passMetaBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
  },
  metaLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  metaValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  renewToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  renewText: {
    fontSize: 11,
    fontWeight: '700',
  },
  emptyCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
  },
});
