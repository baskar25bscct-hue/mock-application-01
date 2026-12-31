import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  FoodSafetyRule,
  RefrigeratorUnit,
  TemperatureLog,
  UnitStatus,
} from '../models/coldChain';
import { AppTheme } from '../theme/theme';
import { LogTempModal } from '../components/LogTempModal';

interface HistoryScreenProps {
  theme: AppTheme;
  tempLogs: TemperatureLog[];
  refrigerators: RefrigeratorUnit[];
  safetyRules: FoodSafetyRule[];
  onLogTemperature: (log: TemperatureLog) => void;
  onExportPdf: (logs: TemperatureLog[], filterLabel: string) => Promise<void>;
  onExportExcel: (logs: TemperatureLog[], filterLabel: string) => Promise<void>;
}

const STATUS_FILTERS: { key: 'all' | UnitStatus; label: string }[] = [
  { key: 'all', label: 'All Status' },
  { key: 'optimal', label: 'Optimal' },
  { key: 'warning', label: 'Warning' },
  { key: 'critical', label: 'Critical' },
];

const DATE_FILTERS: { key: 'all' | 'today' | '7d'; label: string }[] = [
  { key: 'all', label: 'All Dates' },
  { key: 'today', label: 'Today' },
  { key: '7d', label: 'Last 7 Days' },
];

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const HistoryScreen: React.FC<HistoryScreenProps> = ({
  theme,
  tempLogs,
  refrigerators,
  safetyRules,
  onLogTemperature,
  onExportPdf,
  onExportExcel,
}) => {
  const c = theme.colors;
  const [query, setQuery] = useState('');
  const [unitFilter, setUnitFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | UnitStatus>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | '7d'>('all');
  const [logModalVisible, setLogModalVisible] = useState(false);
  const [exporting, setExporting] = useState<'pdf' | 'xlsx' | null>(null);

  const todayIso = useMemo(() => getTodayIsoDate(), []);

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    const nowMs = Date.now();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

    return tempLogs.filter((log) => {
      if (unitFilter !== 'all' && log.unitId !== unitFilter) return false;
      if (statusFilter !== 'all' && log.status !== statusFilter) return false;

      if (dateFilter === 'today' && log.dateLabel !== todayIso) return false;
      if (dateFilter === '7d') {
        const logMs = Date.parse(log.recordedAt);
        if (!Number.isNaN(logMs) && nowMs - logMs > sevenDaysMs) return false;
      }

      if (q) {
        const hay = `${log.unitName} ${log.note} ${log.dateLabel} ${log.classificationReason ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [dateFilter, query, statusFilter, tempLogs, todayIso, unitFilter]);

  const avgTemp =
    filteredLogs.length > 0
      ? filteredLogs.reduce((sum, l) => sum + l.tempC, 0) / filteredLogs.length
      : null;
  const unsafeCount = filteredLogs.filter(
    (l) => l.status === 'warning' || l.status === 'critical'
  ).length;

  const hasActiveFilters =
    query.trim().length > 0 ||
    unitFilter !== 'all' ||
    statusFilter !== 'all' ||
    dateFilter !== 'all';

  const clearFilters = () => {
    setQuery('');
    setUnitFilter('all');
    setStatusFilter('all');
    setDateFilter('all');
  };

  const getStatusStyle = (status: UnitStatus) => {
    if (status === 'critical') return { color: c.danger, bg: c.dangerSoft, label: 'Critical' };
    if (status === 'warning') return { color: c.warning, bg: c.warningSoft, label: 'Warning' };
    return { color: c.success, bg: c.successSoft, label: 'Optimal' };
  };

  const getFilterLabel = () => {
    const parts: string[] = [];
    if (statusFilter !== 'all') parts.push(statusFilter.toUpperCase());
    if (dateFilter === 'today') parts.push('Today');
    if (dateFilter === '7d') parts.push('Last 7 Days');
    if (unitFilter !== 'all') {
      const u = refrigerators.find((r) => r.id === unitFilter);
      if (u) parts.push(u.name);
    }
    return parts.length > 0 ? parts.join(' · ') : 'All Readings';
  };

  const handleExport = async (kind: 'pdf' | 'xlsx') => {
    setExporting(kind);
    try {
      const label = getFilterLabel();
      if (kind === 'pdf') {
        await onExportPdf(filteredLogs, label);
      } else {
        await onExportExcel(filteredLogs, label);
      }
    } catch {
      Alert.alert(
        'Export Failed',
        `Could not generate the ${kind === 'pdf' ? 'PDF' : 'Excel'} report. Please try again.`
      );
    } finally {
      setExporting(null);
    }
  };

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={[styles.title, { color: c.text }]}>Reading History</Text>
          <Text style={[styles.subtitle, { color: c.textMuted }]}>
            Previous temperature logs & food safety checks
          </Text>
        </View>
        <View style={styles.headerBtns}>
          <Pressable
            onPress={() => void handleExport('pdf')}
            disabled={exporting !== null}
            style={[
              styles.pdfBtn,
              { backgroundColor: c.primarySoft, opacity: exporting !== null ? 0.6 : 1 },
            ]}
            accessibilityLabel="Export PDF report"
          >
            <Ionicons name="document-text-outline" size={15} color={c.primary} />
            <Text style={[styles.pdfBtnText, { color: c.primary }]}>
              {exporting === 'pdf' ? '...' : 'PDF'}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => void handleExport('xlsx')}
            disabled={exporting !== null}
            style={[
              styles.pdfBtn,
              { backgroundColor: c.successSoft, opacity: exporting !== null ? 0.6 : 1 },
            ]}
            accessibilityLabel="Export Excel spreadsheet"
          >
            <Ionicons name="grid-outline" size={15} color={c.success} />
            <Text style={[styles.pdfBtnText, { color: c.success }]}>
              {exporting === 'xlsx' ? '...' : 'XLSX'}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setLogModalVisible(true)}
            disabled={refrigerators.length === 0}
            style={[
              styles.addBtn,
              { backgroundColor: c.primary, opacity: refrigerators.length === 0 ? 0.5 : 1 },
            ]}
            accessibilityLabel="Record temperature"
          >
            <Ionicons name="add" size={20} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      {/* Search */}
      <View style={[styles.searchBox, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Ionicons name="search-outline" size={18} color={c.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search unit, note, or date..."
          placeholderTextColor={c.textMuted}
          style={[styles.searchInput, { color: c.text }]}
        />
        {query.length > 0 && (
          <Pressable onPress={() => setQuery('')}>
            <Ionicons name="close-circle" size={18} color={c.textMuted} />
          </Pressable>
        )}
      </View>

      {/* Status & Date Filters */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {STATUS_FILTERS.map((f) => {
          const active = statusFilter === f.key;
          return (
            <Pressable
              key={f.key}
              onPress={() => setStatusFilter(f.key)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? c.primary : c.surface,
                  borderColor: active ? c.primary : c.border,
                },
              ]}
            >
              <Text style={[styles.chipText, { color: active ? '#FFFFFF' : c.textSecondary }]}>
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {DATE_FILTERS.map((f) => {
          const active = dateFilter === f.key;
          return (
            <Pressable
              key={f.key}
              onPress={() => setDateFilter(f.key)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? c.primarySoft : c.surface,
                  borderColor: active ? c.primary : c.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: active ? c.primary : c.textSecondary },
                ]}
              >
                {f.label}
              </Text>
            </Pressable>
          );
        })}
        {refrigerators.map((u) => {
          const active = unitFilter === u.id;
          return (
            <Pressable
              key={u.id}
              onPress={() => setUnitFilter(active ? 'all' : u.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? c.primarySoft : c.surface,
                  borderColor: active ? c.primary : c.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: active ? c.primary : c.textSecondary },
                ]}
              >
                {u.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Summary Strip */}
      <View style={[styles.summaryStrip, { backgroundColor: c.surface, borderColor: c.border }]}>
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryLabel, { color: c.textMuted }]}>READINGS</Text>
          <Text style={[styles.summaryVal, { color: c.text }]}>{filteredLogs.length}</Text>
        </View>
        <View style={[styles.vLine, { backgroundColor: c.border }]} />
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryLabel, { color: c.textMuted }]}>AVG TEMP</Text>
          <Text style={[styles.summaryVal, { color: c.text }]}>
            {avgTemp !== null ? `${avgTemp.toFixed(1)}°C` : '—'}
          </Text>
        </View>
        <View style={[styles.vLine, { backgroundColor: c.border }]} />
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryLabel, { color: c.textMuted }]}>UNSAFE</Text>
          <Text
            style={[
              styles.summaryVal,
              { color: unsafeCount > 0 ? c.danger : c.success },
            ]}
          >
            {unsafeCount}
          </Text>
        </View>
      </View>

      {hasActiveFilters && (
        <Pressable onPress={clearFilters} style={styles.clearRow}>
          <Ionicons name="refresh-outline" size={14} color={c.primary} />
          <Text style={[styles.clearText, { color: c.primary }]}>Clear active filters</Text>
        </Pressable>
      )}

      {/* Logs List */}
      <View style={styles.list}>
        {filteredLogs.map((log) => {
          const st = getStatusStyle(log.status);
          return (
            <View
              key={log.id}
              style={[styles.logCard, { backgroundColor: c.surface, borderColor: c.border }]}
            >
              <View style={[styles.tempBadge, { backgroundColor: st.bg }]}>
                <Text style={[styles.tempValue, { color: st.color }]}>
                  {log.tempC.toFixed(1)}°C
                </Text>
              </View>
              <View style={styles.logInfo}>
                <View style={styles.logTopRow}>
                  <Text style={[styles.logUnit, { color: c.text }]} numberOfLines={1}>
                    {log.unitName}
                  </Text>
                  <View style={[styles.statusPill, { backgroundColor: st.bg }]}>
                    <Text style={[styles.statusText, { color: st.color }]}>{st.label}</Text>
                  </View>
                </View>
                <Text style={[styles.logDate, { color: c.textMuted }]}>
                  {log.dateLabel} · {log.timeLabel}
                </Text>
                <Text style={[styles.logNote, { color: c.textSecondary }]}>{log.note}</Text>
                {log.classificationReason ? (
                  <Text style={[styles.reasonText, { color: st.color }]}>
                    {log.classificationReason}
                  </Text>
                ) : null}
              </View>
            </View>
          );
        })}

        {filteredLogs.length === 0 && (
          <View style={[styles.emptyCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Ionicons name="thermometer-outline" size={32} color={c.textMuted} />
            <Text style={[styles.emptyTitle, { color: c.text }]}>No matching readings</Text>
            <Text style={[styles.emptySub, { color: c.textMuted }]}>
              Adjust your filters or tap + to record a new temperature reading.
            </Text>
            {hasActiveFilters && (
              <Pressable
                onPress={clearFilters}
                style={[styles.emptyBtn, { backgroundColor: c.primarySoft }]}
              >
                <Text style={[styles.emptyBtnText, { color: c.primary }]}>Reset Filters</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>

      <LogTempModal
        visible={logModalVisible}
        theme={theme}
        refrigerators={refrigerators}
        safetyRules={safetyRules}
        onClose={() => setLogModalVisible(false)}
        onSave={onLogTemperature}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 28,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    gap: 10,
  },
  headerCopy: {
    flex: 1,
  },
  headerBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pdfBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    height: 40,
    borderRadius: 14,
  },
  pdfBtnText: {
    fontSize: 12,
    fontWeight: '800',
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
  clearRow: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  clearText: {
    fontSize: 12,
    fontWeight: '700',
  },
  list: {
    gap: 10,
  },
  logCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
  },
  tempBadge: {
    minWidth: 64,
    paddingHorizontal: 8,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tempValue: {
    fontSize: 14,
    fontWeight: '800',
  },
  logInfo: {
    flex: 1,
    gap: 3,
  },
  logTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  logUnit: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  logDate: {
    fontSize: 11,
    fontWeight: '600',
  },
  logNote: {
    fontSize: 12,
    lineHeight: 17,
  },
  reasonText: {
    fontSize: 11,
    fontWeight: '700',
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
  emptyBtn: {
    marginTop: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  emptyBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
