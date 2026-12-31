import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ActivityCategory, ActivityEvent } from '../models/coldChain';
import { AppTheme } from '../theme/theme';

interface ActivityScreenProps {
  theme: AppTheme;
  events: ActivityEvent[];
  canViewAudit: boolean;
}

const CATEGORIES: { key: 'all' | ActivityCategory; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'auth', label: 'Auth' },
  { key: 'unit', label: 'Units' },
  { key: 'temperature', label: 'Temp' },
  { key: 'alert', label: 'Alerts' },
  { key: 'rule', label: 'Rules' },
  { key: 'system', label: 'System' },
];

const CATEGORY_ICON: Record<ActivityCategory, keyof typeof Ionicons.glyphMap> = {
  auth: 'shield-checkmark-outline',
  unit: 'snow-outline',
  temperature: 'thermometer-outline',
  alert: 'warning-outline',
  rule: 'options-outline',
  system: 'hardware-chip-outline',
};

export const ActivityScreen: React.FC<ActivityScreenProps> = ({
  theme,
  events,
  canViewAudit,
}) => {
  const c = theme.colors;
  const [category, setCategory] = useState<'all' | ActivityCategory>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((e) => {
      if (category !== 'all' && e.category !== category) return false;
      if (q) {
        const hay = `${e.title} ${e.description} ${e.actor} ${e.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [category, events, query]);

  if (!canViewAudit) {
    return (
      <View style={styles.restrictedWrap}>
        <View style={[styles.restrictedCard, { backgroundColor: c.surface, borderColor: c.border }]}>
          <View style={[styles.restrictedIcon, { backgroundColor: c.warningSoft }]}>
            <Ionicons name="lock-closed-outline" size={28} color={c.warning} />
          </View>
          <Text style={[styles.emptyTitle, { color: c.text }]}>Administrator Access Required</Text>
          <Text style={[styles.emptySub, { color: c.textMuted }]}>
            Your Regular User account can monitor temperatures, record readings, acknowledge alerts, and export reports. The system audit trail is restricted to Administrators.
          </Text>
        </View>
      </View>
    );
  }

  const userActions = events.filter((e) => e.actor !== 'System').length;
  const alertEvents = events.filter((e) => e.severity !== 'info').length;

  const getSeverityColor = (severity: ActivityEvent['severity']) => {
    if (severity === 'critical') return { fg: c.danger, bg: c.dangerSoft };
    if (severity === 'warning') return { fg: c.warning, bg: c.warningSoft };
    return { fg: c.primary, bg: c.primarySoft };
  };

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: c.text }]}>Activity Log</Text>
        <Text style={[styles.subtitle, { color: c.textMuted }]}>
          Audit trail of user actions & system changes
        </Text>
      </View>

      {/* Summary Strip */}
      <View style={[styles.summaryStrip, { backgroundColor: c.surface, borderColor: c.border }]}>
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryLabel, { color: c.textMuted }]}>TOTAL</Text>
          <Text style={[styles.summaryVal, { color: c.text }]}>{events.length}</Text>
        </View>
        <View style={[styles.vLine, { backgroundColor: c.border }]} />
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryLabel, { color: c.textMuted }]}>USER</Text>
          <Text style={[styles.summaryVal, { color: c.primary }]}>{userActions}</Text>
        </View>
        <View style={[styles.vLine, { backgroundColor: c.border }]} />
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryLabel, { color: c.textMuted }]}>ALERTS</Text>
          <Text style={[styles.summaryVal, { color: alertEvents > 0 ? c.danger : c.success }]}>
            {alertEvents}
          </Text>
        </View>
      </View>

      {/* Search */}
      <View style={[styles.searchBox, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Ionicons name="search-outline" size={18} color={c.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search activity, user, or unit..."
          placeholderTextColor={c.textMuted}
          style={[styles.searchInput, { color: c.text }]}
        />
        {query.length > 0 && (
          <Pressable onPress={() => setQuery('')}>
            <Ionicons name="close-circle" size={18} color={c.textMuted} />
          </Pressable>
        )}
      </View>

      {/* Category Filters */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {CATEGORIES.map((cat) => {
          const active = cat.key === category;
          return (
            <Pressable
              key={cat.key}
              onPress={() => setCategory(cat.key)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? c.primary : c.surface,
                  borderColor: active ? c.primary : c.border,
                },
              ]}
            >
              <Text style={[styles.chipText, { color: active ? '#FFFFFF' : c.textSecondary }]}>
                {cat.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Events Timeline */}
      <View style={styles.list}>
        {filtered.map((event) => {
          const sv = getSeverityColor(event.severity);
          return (
            <View
              key={event.id}
              style={[styles.eventCard, { backgroundColor: c.surface, borderColor: c.border }]}
            >
              <View style={[styles.iconWrap, { backgroundColor: sv.bg }]}>
                <Ionicons name={CATEGORY_ICON[event.category]} size={18} color={sv.fg} />
              </View>
              <View style={styles.eventBody}>
                <View style={styles.eventTop}>
                  <Text style={[styles.eventTitle, { color: c.text }]} numberOfLines={1}>
                    {event.title}
                  </Text>
                  <View style={[styles.catBadge, { backgroundColor: c.surfaceMuted }]}>
                    <Text style={[styles.catText, { color: c.textMuted }]}>
                      {event.category.toUpperCase()}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.eventDesc, { color: c.textSecondary }]}>
                  {event.description}
                </Text>
                <Text style={[styles.eventMeta, { color: c.textMuted }]}>
                  {event.actor} · {event.timestamp}
                </Text>
              </View>
            </View>
          );
        })}

        {filtered.length === 0 && (
          <View style={[styles.emptyCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Ionicons name="document-text-outline" size={32} color={c.textMuted} />
            <Text style={[styles.emptyTitle, { color: c.text }]}>No matching events</Text>
            <Text style={[styles.emptySub, { color: c.textMuted }]}>
              Try switching categories or clearing your search query.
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
    gap: 13,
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
    fontSize: 13,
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
    fontSize: 17,
    fontWeight: '800',
  },
  vLine: {
    width: 1,
    height: 26,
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
  list: {
    gap: 10,
  },
  eventCard: {
    flexDirection: 'row',
    gap: 12,
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventBody: {
    flex: 1,
    gap: 3,
  },
  eventTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  eventTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
  },
  catBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  catText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  eventDesc: {
    fontSize: 12,
    lineHeight: 17,
  },
  eventMeta: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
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
  restrictedWrap: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
  },
  restrictedCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 26,
    alignItems: 'center',
    gap: 10,
  },
  restrictedIcon: {
    width: 60,
    height: 60,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
});
