import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TransitMode } from '../models/transit';
import { MODE_META } from '../data/mockData';
import { AppTheme } from '../theme/theme';

interface PlannerScreenProps {
  theme: AppTheme;
}

const MODE_PRICING: Record<
  TransitMode,
  { single: number; weekly: number; monthly: number }
> = {
  metro: { single: 2.75, weekly: 22.0, monthly: 68.0 },
  bus: { single: 2.1, weekly: 16.0, monthly: 52.0 },
  rail: { single: 4.5, weekly: 34.0, monthly: 112.0 },
  ferry: { single: 3.8, weekly: 28.0, monthly: 92.0 },
};

const MODES: TransitMode[] = ['metro', 'bus', 'rail', 'ferry'];

export const PlannerScreen: React.FC<PlannerScreenProps> = ({ theme }) => {
  const c = theme.colors;
  const [mode, setMode] = useState<TransitMode>('metro');
  const [tripsPerDay, setTripsPerDay] = useState(2);
  const [daysPerWeek, setDaysPerWeek] = useState(5);

  const pricing = MODE_PRICING[mode];
  const monthlyTrips = tripsPerDay * daysPerWeek * 4;
  const payAsYouGo = monthlyTrips * pricing.single;
  const weeklyPassCost = pricing.weekly * 4;
  const monthlyPassCost = pricing.monthly;

  const options = [
    {
      id: 'payg',
      name: 'Pay-As-You-Go',
      subtitle: `${monthlyTrips} single rides × $${pricing.single.toFixed(2)}`,
      cost: payAsYouGo,
    },
    {
      id: 'weekly',
      name: 'Weekly Pass (×4)',
      subtitle: `4 weeks × $${pricing.weekly.toFixed(2)}/wk`,
      cost: weeklyPassCost,
    },
    {
      id: 'monthly',
      name: 'Monthly Unlimited',
      subtitle: `Unlimited ${MODE_META[mode].label} rides`,
      cost: monthlyPassCost,
    },
  ];

  const bestOption = options.reduce((min, item) => (item.cost < min.cost ? item : min), options[0]);
  const maxOptionCost = Math.max(...options.map((o) => o.cost));
  const monthlySavings = Math.max(0, maxOptionCost - bestOption.cost);
  const breakEvenRides = Math.ceil(pricing.monthly / pricing.single);

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: c.text }]}>Fare Planner</Text>
        <Text style={[styles.subtitle, { color: c.textMuted }]}>
          Find the cheapest pass for your commute
        </Text>
      </View>

      {/* Mode Selector */}
      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Text style={[styles.cardLabel, { color: c.textMuted }]}>TRANSIT MODE</Text>
        <View style={styles.modeGrid}>
          {MODES.map((m) => {
            const active = m === mode;
            return (
              <Pressable
                key={m}
                onPress={() => setMode(m)}
                style={[
                  styles.modeBtn,
                  {
                    backgroundColor: active ? c.primarySoft : c.surfaceMuted,
                    borderColor: active ? c.primary : 'transparent',
                  },
                ]}
              >
                <Ionicons
                  name={MODE_META[m].icon}
                  size={20}
                  color={active ? c.primary : c.textSecondary}
                />
                <Text
                  style={[
                    styles.modeText,
                    { color: active ? c.primary : c.textSecondary },
                  ]}
                >
                  {MODE_META[m].label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Steppers */}
        <View style={[styles.divider, { backgroundColor: c.border }]} />

        <View style={styles.stepperRow}>
          <View>
            <Text style={[styles.stepperTitle, { color: c.text }]}>Trips per day</Text>
            <Text style={[styles.stepperHint, { color: c.textMuted }]}>One-way rides</Text>
          </View>
          <View style={styles.stepperControls}>
            <Pressable
              onPress={() => setTripsPerDay((v) => Math.max(1, v - 1))}
              style={[styles.stepBtn, { backgroundColor: c.surfaceMuted }]}
            >
              <Ionicons name="remove" size={18} color={c.text} />
            </Pressable>
            <Text style={[styles.stepValue, { color: c.text }]}>{tripsPerDay}</Text>
            <Pressable
              onPress={() => setTripsPerDay((v) => Math.min(8, v + 1))}
              style={[styles.stepBtn, { backgroundColor: c.primarySoft }]}
            >
              <Ionicons name="add" size={18} color={c.primary} />
            </Pressable>
          </View>
        </View>

        <View style={styles.stepperRow}>
          <View>
            <Text style={[styles.stepperTitle, { color: c.text }]}>Days per week</Text>
            <Text style={[styles.stepperHint, { color: c.textMuted }]}>Commute frequency</Text>
          </View>
          <View style={styles.stepperControls}>
            <Pressable
              onPress={() => setDaysPerWeek((v) => Math.max(1, v - 1))}
              style={[styles.stepBtn, { backgroundColor: c.surfaceMuted }]}
            >
              <Ionicons name="remove" size={18} color={c.text} />
            </Pressable>
            <Text style={[styles.stepValue, { color: c.text }]}>{daysPerWeek}</Text>
            <Pressable
              onPress={() => setDaysPerWeek((v) => Math.min(7, v + 1))}
              style={[styles.stepBtn, { backgroundColor: c.primarySoft }]}
            >
              <Ionicons name="add" size={18} color={c.primary} />
            </Pressable>
          </View>
        </View>
      </View>

      {/* Recommendation Banner */}
      <View style={[styles.recCard, { backgroundColor: c.passBg }]}>
        <View style={styles.recTop}>
          <View style={styles.recBadge}>
            <Ionicons name="sparkles" size={13} color="#6EE7B7" />
            <Text style={styles.recBadgeText}>BEST VALUE</Text>
          </View>
          <Text style={styles.recTrips}>{monthlyTrips} rides / mo</Text>
        </View>
        <Text style={styles.recName}>{bestOption.name}</Text>
        <Text style={styles.recSummary}>
          Save up to <Text style={styles.recHighlight}>${monthlySavings.toFixed(2)}/month</Text> vs. the highest fare option. Monthly pass breaks even at {breakEvenRides} rides.
        </Text>
      </View>

      {/* Comparison List */}
      <Text style={[styles.sectionTitle, { color: c.text }]}>Monthly Cost Comparison</Text>
      <View style={styles.optionsList}>
        {options.map((opt) => {
          const isBest = opt.id === bestOption.id;
          return (
            <View
              key={opt.id}
              style={[
                styles.optionCard,
                {
                  backgroundColor: c.surface,
                  borderColor: isBest ? c.primary : c.border,
                  borderWidth: isBest ? 1.5 : 1,
                },
              ]}
            >
              <View style={styles.optionInfo}>
                <View style={styles.optionTitleRow}>
                  <Text style={[styles.optionName, { color: c.text }]}>{opt.name}</Text>
                  {isBest && (
                    <View style={[styles.bestPill, { backgroundColor: c.primarySoft }]}>
                      <Text style={[styles.bestPillText, { color: c.primary }]}>Lowest</Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.optionSub, { color: c.textMuted }]}>{opt.subtitle}</Text>
              </View>
              <Text
                style={[
                  styles.optionCost,
                  { color: isBest ? c.primary : c.text },
                ]}
              >
                ${opt.cost.toFixed(2)}
              </Text>
            </View>
          );
        })}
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
    marginTop: 4,
    gap: 2,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  cardLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  modeGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  modeBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    gap: 5,
  },
  modeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  divider: {
    height: 1,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepperTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  stepperHint: {
    fontSize: 12,
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: {
    width: 24,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '800',
  },
  recCard: {
    borderRadius: 20,
    padding: 18,
    gap: 8,
  },
  recTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  recBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(16,185,129,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  recBadgeText: {
    color: '#6EE7B7',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  recTrips: {
    color: '#A7F3D0',
    fontSize: 12,
    fontWeight: '600',
  },
  recName: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
  },
  recSummary: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 13,
    lineHeight: 19,
  },
  recHighlight: {
    color: '#6EE7B7',
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginTop: 2,
  },
  optionsList: {
    gap: 10,
  },
  optionCard: {
    borderRadius: 16,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  optionInfo: {
    flex: 1,
    gap: 3,
  },
  optionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  optionName: {
    fontSize: 15,
    fontWeight: '700',
  },
  bestPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  bestPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  optionSub: {
    fontSize: 12,
  },
  optionCost: {
    fontSize: 18,
    fontWeight: '800',
  },
});
