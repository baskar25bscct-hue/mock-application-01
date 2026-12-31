import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FoodSafetyRule, RefrigeratorUnit, SafetyClassification, TemperatureLog } from '../models/coldChain';
import { classifyTemperatureReading } from '../services/safetyRules';
import { AppTheme } from '../theme/theme';
import { UnsafeTempWarningModal } from './UnsafeTempWarningModal';

interface LogTempModalProps {
  visible: boolean;
  theme: AppTheme;
  refrigerators: RefrigeratorUnit[];
  safetyRules: FoodSafetyRule[];
  defaultUnitId?: string | null;
  onClose: () => void;
  onSave: (log: TemperatureLog) => void;
}

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getNowTimeString(): string {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${min}`;
}

export const LogTempModal: React.FC<LogTempModalProps> = ({
  visible,
  theme,
  refrigerators,
  safetyRules,
  defaultUnitId,
  onClose,
  onSave,
}) => {
  const c = theme.colors;
  const [unitId, setUnitId] = useState<string>('');
  const [tempText, setTempText] = useState('');
  const [dateText, setDateText] = useState(getTodayDateString());
  const [timeText, setTimeText] = useState(getNowTimeString());
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [pendingWarning, setPendingWarning] = useState<{
    log: TemperatureLog;
    classification: SafetyClassification;
  } | null>(null);

  useEffect(() => {
    if (!visible) return;
    const initialUnit =
      refrigerators.find((u) => u.id === defaultUnitId) ?? refrigerators[0];
    setUnitId(initialUnit?.id ?? '');
    setTempText(initialUnit ? String(initialUnit.currentTempC) : '');
    setDateText(getTodayDateString());
    setTimeText(getNowTimeString());
    setNote('');
    setError('');
    setPendingWarning(null);
  }, [defaultUnitId, refrigerators, visible]);

  const selectedUnit = refrigerators.find((u) => u.id === unitId);
  const parsedPreview = Number.parseFloat(tempText);
  const previewClassification =
    selectedUnit && !Number.isNaN(parsedPreview)
      ? classifyTemperatureReading(parsedPreview, selectedUnit, safetyRules)
      : null;
  const previewStatus = previewClassification?.status ?? null;

  const previewColor =
    previewStatus === 'critical'
      ? c.danger
      : previewStatus === 'warning'
      ? c.warning
      : c.success;
  const previewBg =
    previewStatus === 'critical'
      ? c.dangerSoft
      : previewStatus === 'warning'
      ? c.warningSoft
      : c.successSoft;

  const handleSave = () => {
    if (!selectedUnit) {
      setError('Please select a refrigerator unit.');
      return;
    }
    const tempC = Number.parseFloat(tempText);
    if (Number.isNaN(tempC) || tempC < -80 || tempC > 60) {
      setError('Enter a valid temperature between -80°C and 60°C.');
      return;
    }
    const trimmedDate = dateText.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmedDate)) {
      setError('Use date format YYYY-MM-DD (e.g. 2026-12-31).');
      return;
    }
    const trimmedTime = timeText.trim();
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(trimmedTime)) {
      setError('Use 24-hour time format HH:MM (e.g. 14:30).');
      return;
    }

    const classification = classifyTemperatureReading(tempC, selectedUnit, safetyRules);
    const cleanedNote = note.replace(/[\u0000-\u001F\u007F]/g, '').trim();

    const newLog: TemperatureLog = {
      id: `log-${Date.now()}`,
      unitId: selectedUnit.id,
      unitName: selectedUnit.name,
      tempC,
      recordedAt: `${trimmedDate}T${trimmedTime}:00`,
      dateLabel: trimmedDate,
      timeLabel: trimmedTime,
      note: cleanedNote || 'Routine manual reading',
      status: classification.status,
      classificationReason: classification.reason,
    };

    if (classification.status === 'warning' || classification.status === 'critical') {
      setPendingWarning({ log: newLog, classification });
      return;
    }

    onSave(newLog);
    onClose();
  };

  const handleConfirmUnsafe = () => {
    if (!pendingWarning) return;
    onSave(pendingWarning.log);
    setPendingWarning(null);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <Pressable style={styles.dismissArea} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: c.surface }]}>
          <View style={[styles.handle, { backgroundColor: c.border }]} />

          <View style={styles.header}>
            <View>
              <Text style={[styles.title, { color: c.text }]}>Record Temperature</Text>
              <Text style={[styles.subtitle, { color: c.textMuted }]}>
                Log reading with date, time, and inspection notes
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: c.surfaceMuted }]}
            >
              <Ionicons name="close" size={18} color={c.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.body}
          >
            <Text style={[styles.label, { color: c.textMuted }]}>SELECT REFRIGERATOR</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.unitRow}>
              {refrigerators.map((u) => {
                const active = u.id === unitId;
                return (
                  <Pressable
                    key={u.id}
                    onPress={() => {
                      setUnitId(u.id);
                      setError('');
                    }}
                    style={[
                      styles.unitChip,
                      {
                        backgroundColor: active ? c.primarySoft : c.surfaceMuted,
                        borderColor: active ? c.primary : 'transparent',
                      },
                    ]}
                  >
                    <Ionicons
                      name="snow-outline"
                      size={14}
                      color={active ? c.primary : c.textSecondary}
                    />
                    <Text
                      style={[
                        styles.unitChipText,
                        { color: active ? c.primary : c.textSecondary },
                      ]}
                    >
                      {u.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.field}>
              <View style={styles.tempLabelRow}>
                <Text style={[styles.label, { color: c.textMuted }]}>TEMPERATURE (°C)</Text>
                {selectedUnit && (
                  <Text style={[styles.rangeHint, { color: c.textMuted }]}>
                    Target: {selectedUnit.targetMinC}°C to {selectedUnit.targetMaxC}°C
                  </Text>
                )}
              </View>
              <TextInput
                value={tempText}
                onChangeText={(v) => {
                  setTempText(v);
                  setError('');
                }}
                keyboardType="numbers-and-punctuation"
                placeholder="e.g. 3.6"
                placeholderTextColor={c.textMuted}
                style={[
                  styles.tempInput,
                  {
                    backgroundColor: c.surfaceMuted,
                    color:
                      previewStatus === 'critical'
                        ? c.danger
                        : previewStatus === 'warning'
                        ? c.warning
                        : c.text,
                    borderColor:
                      previewStatus === 'critical'
                        ? c.danger
                        : previewStatus === 'warning'
                        ? c.warning
                        : c.border,
                  },
                ]}
              />
              {previewClassification && previewStatus && (
                <View style={[styles.previewPill, { backgroundColor: previewBg }]}>
                  <Ionicons
                    name={
                      previewStatus === 'critical'
                        ? 'alert-circle'
                        : previewStatus === 'warning'
                        ? 'warning'
                        : 'checkmark-circle'
                    }
                    size={15}
                    color={previewColor}
                  />
                  <Text style={[styles.previewText, { color: previewColor }]}>
                    {previewClassification.ruleName}: {previewClassification.reason}
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.row}>
              <View style={[styles.field, styles.flex]}>
                <Text style={[styles.label, { color: c.textMuted }]}>DATE (YYYY-MM-DD)</Text>
                <View style={[styles.inputWrap, { backgroundColor: c.surfaceMuted, borderColor: c.border }]}>
                  <Ionicons name="calendar-outline" size={16} color={c.textMuted} />
                  <TextInput
                    value={dateText}
                    onChangeText={(v) => {
                      setDateText(v);
                      setError('');
                    }}
                    placeholder="2026-12-31"
                    placeholderTextColor={c.textMuted}
                    style={[styles.input, { color: c.text }]}
                  />
                </View>
              </View>

              <View style={[styles.field, styles.flex]}>
                <Text style={[styles.label, { color: c.textMuted }]}>TIME (HH:MM)</Text>
                <View style={[styles.inputWrap, { backgroundColor: c.surfaceMuted, borderColor: c.border }]}>
                  <Ionicons name="time-outline" size={16} color={c.textMuted} />
                  <TextInput
                    value={timeText}
                    onChangeText={(v) => {
                      setTimeText(v);
                      setError('');
                    }}
                    placeholder="14:30"
                    placeholderTextColor={c.textMuted}
                    style={[styles.input, { color: c.text }]}
                  />
                </View>
              </View>
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: c.textMuted }]}>NOTES (OPTIONAL)</Text>
              <TextInput
                value={note}
                onChangeText={setNote}
                multiline
                numberOfLines={3}
                placeholder="e.g. Door seal inspected, defrost completed..."
                placeholderTextColor={c.textMuted}
                textAlignVertical="top"
                style={[
                  styles.notesInput,
                  { backgroundColor: c.surfaceMuted, color: c.text, borderColor: c.border },
                ]}
              />
            </View>

            {error ? (
              <View style={[styles.errorBanner, { backgroundColor: c.dangerSoft }]}>
                <Ionicons name="alert-circle-outline" size={16} color={c.danger} />
                <Text style={[styles.errorText, { color: c.danger }]}>{error}</Text>
              </View>
            ) : null}

            <Pressable
              onPress={handleSave}
              style={({ pressed }) => [
                styles.saveBtn,
                { backgroundColor: c.primary, opacity: pressed ? 0.9 : 1 },
              ]}
            >
              <Ionicons name="thermometer-outline" size={19} color="#FFFFFF" />
              <Text style={styles.saveText}>Save Reading</Text>
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>

      {selectedUnit && (
        <UnsafeTempWarningModal
          visible={Boolean(pendingWarning)}
          theme={theme}
          unitName={selectedUnit.name}
          tempC={pendingWarning?.log.tempC ?? 0}
          targetMinC={selectedUnit.targetMinC}
          targetMaxC={selectedUnit.targetMaxC}
          classification={pendingWarning?.classification ?? null}
          onCancel={() => setPendingWarning(null)}
          onConfirm={handleConfirmUnsafe}
        />
      )}
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(6, 16, 14, 0.55)',
    justifyContent: 'flex-end',
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 26,
    maxHeight: '90%',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 99,
    alignSelf: 'center',
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    gap: 13,
    paddingBottom: 8,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  unitRow: {
    gap: 8,
  },
  unitChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  unitChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  field: {
    gap: 6,
  },
  flex: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  tempLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rangeHint: {
    fontSize: 11,
    fontWeight: '600',
  },
  tempInput: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 22,
    fontWeight: '800',
  },
  previewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
  },
  previewText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  input: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  notesInput: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    minHeight: 78,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
  },
  saveBtn: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: 16,
  },
  saveText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
