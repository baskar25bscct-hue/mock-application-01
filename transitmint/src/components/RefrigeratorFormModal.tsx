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
import { RefrigeratorUnit, UnitStatus } from '../models/coldChain';
import { AppTheme } from '../theme/theme';

interface RefrigeratorFormModalProps {
  visible: boolean;
  theme: AppTheme;
  initialUnit?: RefrigeratorUnit | null;
  onClose: () => void;
  onSave: (unit: RefrigeratorUnit, isEdit: boolean) => void;
}

const UNIT_TYPES: RefrigeratorUnit['type'][] = [
  'Walk-in Cooler',
  'Transit Reefer',
  'Display Chiller',
  'Cold Storage',
];

function computeStatus(
  currentTempC: number,
  targetMinC: number,
  targetMaxC: number,
  doorOpen: boolean
): UnitStatus {
  const highDiff = currentTempC - targetMaxC;
  const lowDiff = targetMinC - currentTempC;
  if (highDiff >= 3 || lowDiff >= 3) return 'critical';
  if (highDiff > 0 || lowDiff > 0 || doorOpen) return 'warning';
  return 'optimal';
}

export const RefrigeratorFormModal: React.FC<RefrigeratorFormModalProps> = ({
  visible,
  theme,
  initialUnit,
  onClose,
  onSave,
}) => {
  const c = theme.colors;
  const isEdit = Boolean(initialUnit);

  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [type, setType] = useState<RefrigeratorUnit['type']>('Walk-in Cooler');
  const [currentTemp, setCurrentTemp] = useState('4.0');
  const [targetMin, setTargetMin] = useState('2.0');
  const [targetMax, setTargetMax] = useState('6.0');
  const [humidity, setHumidity] = useState('60');
  const [doorOpen, setDoorOpen] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible) return;
    if (initialUnit) {
      setName(initialUnit.name);
      setLocation(initialUnit.location);
      setType(initialUnit.type);
      setCurrentTemp(String(initialUnit.currentTempC));
      setTargetMin(String(initialUnit.targetMinC));
      setTargetMax(String(initialUnit.targetMaxC));
      setHumidity(String(initialUnit.humidityPct));
      setDoorOpen(initialUnit.doorOpen);
    } else {
      setName('');
      setLocation('');
      setType('Walk-in Cooler');
      setCurrentTemp('4.0');
      setTargetMin('2.0');
      setTargetMax('6.0');
      setHumidity('60');
      setDoorOpen(false);
    }
    setError('');
  }, [initialUnit, visible]);

  const handleSave = () => {
    const trimmedName = name.trim();
    const trimmedLoc = location.trim();
    const cur = Number.parseFloat(currentTemp);
    const min = Number.parseFloat(targetMin);
    const max = Number.parseFloat(targetMax);
    const hum = Number.parseInt(humidity, 10);

    if (trimmedName.length < 2) {
      setError('Please enter a refrigerator name.');
      return;
    }
    if (trimmedLoc.length < 2) {
      setError('Please enter a location or route.');
      return;
    }
    if (Number.isNaN(cur) || Number.isNaN(min) || Number.isNaN(max)) {
      setError('Enter valid numeric temperatures in °C.');
      return;
    }
    if (min >= max) {
      setError('Target minimum must be lower than target maximum.');
      return;
    }
    if (Number.isNaN(hum) || hum < 0 || hum > 100) {
      setError('Humidity must be between 0% and 100%.');
      return;
    }

    const status = computeStatus(cur, min, max, doorOpen);
    const nextHistory = initialUnit
      ? [...initialUnit.historyC.slice(-6), cur]
      : [cur - 0.3, cur - 0.1, cur + 0.2, cur + 0.1, cur - 0.1, cur, cur];

    const savedUnit: RefrigeratorUnit = {
      id: initialUnit?.id ?? `ref-${Date.now()}`,
      name: trimmedName,
      location: trimmedLoc,
      type,
      currentTempC: cur,
      targetMinC: min,
      targetMaxC: max,
      humidityPct: hum,
      doorOpen,
      lastUpdated: 'Just now',
      status,
      historyC: nextHistory,
    };

    onSave(savedUnit, isEdit);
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
              <Text style={[styles.title, { color: c.text }]}>
                {isEdit ? 'Edit Refrigerator' : 'Add Refrigerator'}
              </Text>
              <Text style={[styles.subtitle, { color: c.textMuted }]}>
                {isEdit
                  ? 'Update unit details and temperature thresholds'
                  : 'Register a new cooling unit to monitor'}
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
            <View style={styles.field}>
              <Text style={[styles.label, { color: c.textMuted }]}>UNIT NAME</Text>
              <TextInput
                value={name}
                onChangeText={(v) => {
                  setName(v);
                  setError('');
                }}
                placeholder="e.g. Walk-in Cooler B"
                placeholderTextColor={c.textMuted}
                style={[styles.input, { backgroundColor: c.surfaceMuted, color: c.text, borderColor: c.border }]}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: c.textMuted }]}>LOCATION / ROUTE</Text>
              <TextInput
                value={location}
                onChangeText={(v) => {
                  setLocation(v);
                  setError('');
                }}
                placeholder="e.g. Central Depot · Bay 4"
                placeholderTextColor={c.textMuted}
                style={[styles.input, { backgroundColor: c.surfaceMuted, color: c.text, borderColor: c.border }]}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: c.textMuted }]}>UNIT TYPE</Text>
              <View style={styles.typeGrid}>
                {UNIT_TYPES.map((item) => {
                  const active = item === type;
                  return (
                    <Pressable
                      key={item}
                      onPress={() => setType(item)}
                      style={[
                        styles.typeChip,
                        {
                          backgroundColor: active ? c.primarySoft : c.surfaceMuted,
                          borderColor: active ? c.primary : 'transparent',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.typeText,
                          { color: active ? c.primary : c.textSecondary },
                        ]}
                      >
                        {item}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.row}>
              <View style={[styles.field, styles.flex]}>
                <Text style={[styles.label, { color: c.textMuted }]}>CURRENT (°C)</Text>
                <TextInput
                  value={currentTemp}
                  onChangeText={(v) => {
                    setCurrentTemp(v);
                    setError('');
                  }}
                  keyboardType="numbers-and-punctuation"
                  placeholder="4.0"
                  placeholderTextColor={c.textMuted}
                  style={[styles.input, { backgroundColor: c.surfaceMuted, color: c.text, borderColor: c.border }]}
                />
              </View>
              <View style={[styles.field, styles.flex]}>
                <Text style={[styles.label, { color: c.textMuted }]}>HUMIDITY (%)</Text>
                <TextInput
                  value={humidity}
                  onChangeText={(v) => {
                    setHumidity(v);
                    setError('');
                  }}
                  keyboardType="number-pad"
                  placeholder="60"
                  placeholderTextColor={c.textMuted}
                  style={[styles.input, { backgroundColor: c.surfaceMuted, color: c.text, borderColor: c.border }]}
                />
              </View>
            </View>

            <View style={styles.row}>
              <View style={[styles.field, styles.flex]}>
                <Text style={[styles.label, { color: c.textMuted }]}>TARGET MIN (°C)</Text>
                <TextInput
                  value={targetMin}
                  onChangeText={(v) => {
                    setTargetMin(v);
                    setError('');
                  }}
                  keyboardType="numbers-and-punctuation"
                  placeholder="2.0"
                  placeholderTextColor={c.textMuted}
                  style={[styles.input, { backgroundColor: c.surfaceMuted, color: c.text, borderColor: c.border }]}
                />
              </View>
              <View style={[styles.field, styles.flex]}>
                <Text style={[styles.label, { color: c.textMuted }]}>TARGET MAX (°C)</Text>
                <TextInput
                  value={targetMax}
                  onChangeText={(v) => {
                    setTargetMax(v);
                    setError('');
                  }}
                  keyboardType="numbers-and-punctuation"
                  placeholder="6.0"
                  placeholderTextColor={c.textMuted}
                  style={[styles.input, { backgroundColor: c.surfaceMuted, color: c.text, borderColor: c.border }]}
                />
              </View>
            </View>

            <Pressable
              onPress={() => setDoorOpen((prev) => !prev)}
              style={[
                styles.doorToggle,
                {
                  backgroundColor: doorOpen ? c.warningSoft : c.surfaceMuted,
                  borderColor: doorOpen ? c.warning : c.border,
                },
              ]}
            >
              <View style={styles.doorLeft}>
                <Ionicons
                  name={doorOpen ? 'lock-open-outline' : 'lock-closed-outline'}
                  size={18}
                  color={doorOpen ? c.warning : c.success}
                />
                <Text style={[styles.doorLabel, { color: c.text }]}>Door Status</Text>
              </View>
              <Text
                style={[
                  styles.doorState,
                  { color: doorOpen ? c.warning : c.success },
                ]}
              >
                {doorOpen ? 'Open' : 'Closed'}
              </Text>
            </Pressable>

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
              <Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
              <Text style={styles.saveText}>
                {isEdit ? 'Save Changes' : 'Add Refrigerator'}
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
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
    paddingBottom: 10,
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
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  typeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  doorToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  doorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  doorLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  doorState: {
    fontSize: 13,
    fontWeight: '800',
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
