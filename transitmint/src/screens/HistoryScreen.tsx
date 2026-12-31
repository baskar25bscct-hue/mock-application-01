import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TransitMode, TripLog } from '../models/transit';
import { MODE_META } from '../data/mockData';
import { AppTheme } from '../theme/theme';

interface HistoryScreenProps {
  theme: AppTheme;
  trips: TripLog[];
  onDeleteTrip: (id: string) => void;
  onOpenAddTrip: () => void;
}

const MODE_FILTERS: ('all' | TransitMode)[] = ['all', 'metro', 'bus', 'rail', 'ferry'];

export const HistoryScreen: React.FC<HistoryScreenProps> = ({
  theme,
  trips,
  onDeleteTrip,
  onOpenAddTrip,
}) => {
  const c = theme.colors;
  const [query, setQuery] = useState('');
  const [modeFilter, setModeFilter] = useState<'all' | TransitMode>('all');

  const filtered = trips.filter((t) => {
    const matchesMode = modeFilter === 'all' || t.mode === modeFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q || t.route.toLowerCase().includes(q) || t.mode.toLowerCase().includes(q);
    return matchesMode && matchesQuery;
  });

  const totalFareValue = filtered.reduce((acc, t) => acc + t.fare, 0);
  const totalSaved = filtered.reduce((acc, t) => acc + t.savedWithPass, 0);

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: c.text }]}>Trip History</Text>
          <Text style={[styles.subtitle, { color: c.textMuted }]}>
            Search and review your recent commutes
          </Text>
        </View>
        <Pressable
          onPress={onOpenAddTrip}
          style={[styles.addBtn, { backgroundColor: c.primary }]}
        >
          <Ionicons name="add" size={20} color="#FFFFFF" />
        </Pressable>
      </View>

      {/* Search Bar */}
      <View style={[styles.searchBox, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Ionicons name="search-outline" size={18} color={c.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search route or transit mode..."
          placeholderTextColor={c.textMuted}
          style={[styles.searchInput, { color: c.text }]}
        />
        {query.length > 0 && (
          <Pressable onPress={() => setQuery('')}>
            <Ionicons name="close-circle" size={18} color={c.textMuted} />
          </Pressable>
        )}
      </View>

      {/* Mode Filters */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {MODE_FILTERS.map((m) => {
          const active = modeFilter === m;
          return (
            <Pressable
              key={m}
              onPress={() => setModeFilter(m)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? c.primary : c.surface,
                  borderColor: active ? c.primary : c.border,
                },
              ]}
            >
              <Text style={[styles.chipText, { color: active ? '#FFFFFF' : c.textSecondary }]}>
                {m === 'all' ? 'All Modes' : MODE_META[m].label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Summary Strip */}
      <View style={[styles.summaryStrip, { backgroundColor: c.surface, borderColor: c.border }]}>
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryLabel, { color: c.textMuted }]}>TRIPS</Text>
          <Text style={[styles.summaryVal, { color: c.text }]}>{filtered.length}</Text>
        </View>
        <View style={[styles.vLine, { backgroundColor: c.border }]} />
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryLabel, { color: c.textMuted }]}>FARE VALUE</Text>
          <Text style={[styles.summaryVal, { color: c.text }]}>${totalFareValue.toFixed(2)}</Text>
        </View>
        <View style={[styles.vLine, { backgroundColor: c.border }]} />
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryLabel, { color: c.textMuted }]}>SAVED</Text>
          <Text style={[styles.summaryVal, { color: c.success }]}>${totalSaved.toFixed(2)}</Text>
        </View>
      </View>

      {/* Trip Rows */}
      <View style={styles.list}>
        {filtered.map((trip) => (
          <View
            key={trip.id}
            style={[styles.tripCard, { backgroundColor: c.surface, borderColor: c.border }]}
          >
            <View style={[styles.modeIcon, { backgroundColor: c.surfaceMuted }]}>
              <Ionicons name={MODE_META[trip.mode].icon} size={19} color={c[trip.mode]} />
            </View>
            <View style={styles.tripInfo}>
              <Text style={[styles.tripRoute, { color: c.text }]} numberOfLines={1}>
                {trip.route}
              </Text>
              <Text style={[styles.tripMeta, { color: c.textMuted }]}>
                {MODE_META[trip.mode].label} · {trip.dateLabel} · {trip.timeLabel}
              </Text>
              {trip.usedPassName ? (
                <Text style={[styles.passBadge, { color: c.primary }]}>
                  Covered by {trip.usedPassName}
                </Text>
              ) : null}
            </View>
            <View style={styles.rightCol}>
              <Text style={[styles.fareText, { color: c.text }]}>
                ${trip.fare.toFixed(2)}
              </Text>
              <Pressable
                onPress={() => onDeleteTrip(trip.id)}
                hitSlop={8}
                accessibilityLabel="Delete trip"
              >
                <Ionicons name="trash-outline" size={16} color={c.textMuted} />
              </Pressable>
            </View>
          </View>
        ))}

        {filtered.length === 0 && (
          <View style={[styles.emptyCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Ionicons name="time-outline" size={32} color={c.textMuted} />
            <Text style={[styles.emptyTitle, { color: c.text }]}>No matching trips</Text>
            <Text style={[styles.emptySub, { color: c.textMuted }]}>
              Try clearing your search or tap + to log a new commute.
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
    gap: 14,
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
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  chipRow: {
    gap: 8,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  summaryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 12,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  summaryLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  summaryVal: {
    fontSize: 16,
    fontWeight: '800',
  },
  vLine: {
    width: 1,
    height: 26,
  },
  list: {
    gap: 10,
  },
  tripCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  modeIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tripInfo: {
    flex: 1,
    gap: 2,
  },
  tripRoute: {
    fontSize: 14,
    fontWeight: '700',
  },
  tripMeta: {
    fontSize: 12,
  },
  passBadge: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
  },
  rightCol: {
    alignItems: 'flex-end',
    gap: 8,
  },
  fareText: {
    fontSize: 14,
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
