import React from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TabKey, TransitPass, TripLog } from '../models/transit';
import { MODE_META } from '../data/mockData';
import { AppTheme } from '../theme/theme';
import { PassCard } from '../components/PassCard';

interface DashboardScreenProps {
  theme: AppTheme;
  userName?: string;
  activePass: TransitPass;
  trips: TripLog[];
  monthlyBudget: number;
  onToggleTheme: () => void;
  onOpenAddTrip: () => void;
  onNavigate: (tab: TabKey) => void;
  onLogout: () => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  theme,
  userName,
  activePass,
  trips,
  monthlyBudget,
  onToggleTheme,
  onOpenAddTrip,
  onNavigate,
  onLogout,
}) => {
  const c = theme.colors;
  const firstName = userName?.trim().split(' ')[0] || 'Commuter';

  const confirmLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of TransitMint?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: onLogout },
    ]);
  };

  const monthlySpend = trips.reduce((acc, t) => acc + (t.usedPassName ? 0 : t.fare), 0) + activePass.price;
  const totalSaved = trips.reduce((acc, t) => acc + t.savedWithPass, 0) + 18.4;
  const budgetRatio = Math.min(1, monthlySpend / monthlyBudget);

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.content}
    >
      {/* Top Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.greeting, { color: c.textMuted }]}>Good morning, {firstName}</Text>
          <Text style={[styles.brand, { color: c.text }]}>TransitMint</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            onPress={onToggleTheme}
            accessibilityLabel="Toggle light or dark theme"
            style={[styles.iconButton, { backgroundColor: c.surface, borderColor: c.border }]}
          >
            <Ionicons
              name={theme.mode === 'dark' ? 'sunny-outline' : 'moon-outline'}
              size={19}
              color={c.text}
            />
          </Pressable>
          <Pressable
            onPress={confirmLogout}
            accessibilityLabel="Sign out"
            style={[styles.iconButton, { backgroundColor: c.surface, borderColor: c.border }]}
          >
            <Ionicons name="log-out-outline" size={19} color={c.danger} />
          </Pressable>
        </View>
      </View>

      {/* Hero Active Pass */}
      <PassCard
        theme={theme}
        pass={activePass}
        onPress={() => onNavigate('passes')}
      />

      {/* Quick Actions */}
      <View style={styles.quickRow}>
        <Pressable
          onPress={onOpenAddTrip}
          style={({ pressed }) => [
            styles.primaryAction,
            { backgroundColor: c.primary, opacity: pressed ? 0.9 : 1 },
          ]}
        >
          <Ionicons name="add-circle-outline" size={20} color="#FFFFFF" />
          <Text style={styles.primaryActionText}>Log Trip</Text>
        </Pressable>
        <Pressable
          onPress={() => onNavigate('planner')}
          style={({ pressed }) => [
            styles.secondaryAction,
            {
              backgroundColor: c.surface,
              borderColor: c.border,
              opacity: pressed ? 0.9 : 1,
            },
          ]}
        >
          <Ionicons name="calculator-outline" size={19} color={c.primary} />
          <Text style={[styles.secondaryActionText, { color: c.text }]}>Compare Pass</Text>
        </Pressable>
      </View>

      {/* KPI Cards */}
      <View style={styles.statsRow}>
        <View style={[styles.statCard, { backgroundColor: c.surface, borderColor: c.border }]}>
          <View style={[styles.statIconWrap, { backgroundColor: c.primarySoft }]}>
            <Ionicons name="trending-down-outline" size={16} color={c.primary} />
          </View>
          <Text style={[styles.statValue, { color: c.text }]}>${monthlySpend.toFixed(0)}</Text>
          <Text style={[styles.statLabel, { color: c.textMuted }]}>Month Spend</Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: c.surface, borderColor: c.border }]}>
          <View style={[styles.statIconWrap, { backgroundColor: c.successSoft }]}>
            <Ionicons name="sparkles-outline" size={16} color={c.success} />
          </View>
          <Text style={[styles.statValue, { color: c.text }]}>${totalSaved.toFixed(0)}</Text>
          <Text style={[styles.statLabel, { color: c.textMuted }]}>Total Saved</Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: c.surface, borderColor: c.border }]}>
          <View style={[styles.statIconWrap, { backgroundColor: c.accentSoft }]}>
            <Ionicons name="navigate-outline" size={16} color={c.accent} />
          </View>
          <Text style={[styles.statValue, { color: c.text }]}>{trips.length}</Text>
          <Text style={[styles.statLabel, { color: c.textMuted }]}>Trips Logged</Text>
        </View>
      </View>

      {/* Monthly Budget Bar */}
      <View style={[styles.budgetCard, { backgroundColor: c.surface, borderColor: c.border }]}>
        <View style={styles.budgetHeader}>
          <Text style={[styles.budgetTitle, { color: c.text }]}>Monthly Transit Budget</Text>
          <Text style={[styles.budgetRatio, { color: c.primary }]}>
            ${monthlySpend.toFixed(2)} / ${monthlyBudget.toFixed(0)}
          </Text>
        </View>
        <View style={[styles.track, { backgroundColor: c.surfaceMuted }]}>
          <View
            style={[
              styles.fill,
              {
                width: `${budgetRatio * 100}%`,
                backgroundColor: budgetRatio > 0.85 ? c.warning : c.primary,
              },
            ]}
          />
        </View>
        <Text style={[styles.budgetHint, { color: c.textMuted }]}>
          {monthlySpend <= monthlyBudget
            ? `You have $${(monthlyBudget - monthlySpend).toFixed(2)} left in your December budget.`
            : `You are $${(monthlySpend - monthlyBudget).toFixed(2)} over your target budget.`}
        </Text>
      </View>

      {/* Recent Trips */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: c.text }]}>Recent Trips</Text>
        <Pressable onPress={() => onNavigate('history')}>
          <Text style={[styles.seeAll, { color: c.primary }]}>See all</Text>
        </Pressable>
      </View>

      <View style={[styles.listCard, { backgroundColor: c.surface, borderColor: c.border }]}>
        {trips.slice(0, 3).map((trip, index) => (
          <View
            key={trip.id}
            style={[
              styles.tripRow,
              index < 2 && { borderBottomWidth: 1, borderBottomColor: c.border },
            ]}
          >
            <View style={[styles.modeCircle, { backgroundColor: c.surfaceMuted }]}>
              <Ionicons
                name={MODE_META[trip.mode].icon}
                size={18}
                color={c[trip.mode]}
              />
            </View>
            <View style={styles.tripInfo}>
              <Text style={[styles.tripRoute, { color: c.text }]} numberOfLines={1}>
                {trip.route}
              </Text>
              <Text style={[styles.tripMeta, { color: c.textMuted }]}>
                {trip.dateLabel} · {trip.timeLabel}
              </Text>
            </View>
            <View style={styles.tripAmountCol}>
              <Text style={[styles.tripFare, { color: c.text }]}>
                {trip.usedPassName ? 'Pass' : `$${trip.fare.toFixed(2)}`}
              </Text>
              {trip.savedWithPass > 0 && (
                <Text style={[styles.savedTag, { color: c.success }]}>
                  +${trip.savedWithPass.toFixed(2)} saved
                </Text>
              )}
            </View>
          </View>
        ))}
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
  greeting: {
    fontSize: 13,
    fontWeight: '500',
  },
  brand: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  dot: {
    position: 'absolute',
    width: 7,
    height: 7,
    borderRadius: 4,
    top: 9,
    right: 9,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
  },
  primaryActionText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  secondaryActionText: {
    fontSize: 15,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 6,
  },
  statIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  budgetCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  budgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  budgetTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  budgetRatio: {
    fontSize: 13,
    fontWeight: '700',
  },
  track: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
  budgetHint: {
    fontSize: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  seeAll: {
    fontSize: 13,
    fontWeight: '700',
  },
  listCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  tripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  modeCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tripInfo: {
    flex: 1,
    gap: 2,
  },
  tripRoute: {
    fontSize: 14,
    fontWeight: '600',
  },
  tripMeta: {
    fontSize: 12,
  },
  tripAmountCol: {
    alignItems: 'flex-end',
    gap: 2,
  },
  tripFare: {
    fontSize: 14,
    fontWeight: '700',
  },
  savedTag: {
    fontSize: 10,
    fontWeight: '700',
  },
});
