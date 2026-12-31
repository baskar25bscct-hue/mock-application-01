import React, { useState } from 'react';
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
import { TransitMode, TripLog } from '../models/transit';
import { MODE_META, ROUTE_PRESETS } from '../data/mockData';
import { AppTheme } from '../theme/theme';

interface QuickTripModalProps {
  visible: boolean;
  theme: AppTheme;
  onClose: () => void;
  onSave: (trip: TripLog) => void;
}

const MODES: TransitMode[] = ['metro', 'bus', 'rail', 'ferry'];

export const QuickTripModal: React.FC<QuickTripModalProps> = ({
  visible,
  theme,
  onClose,
  onSave,
}) => {
  const c = theme.colors;
  const [mode, setMode] = useState<TransitMode>('metro');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [fareText, setFareText] = useState('2.75');
  const [error, setError] = useState('');

  const resetAndClose = () => {
    setError('');
    setFrom('');
    setTo('');
    setFareText('2.75');
    setMode('metro');
    onClose();
  };

  const applyPreset = (preset: (typeof ROUTE_PRESETS)[number]) => {
    setMode(preset.mode);
    setFrom(preset.from);
    setTo(preset.to);
    setFareText(preset.fare.toFixed(2));
    setError('');
  };

  const handleSave = () => {
    const parsedFare = Number.parseFloat(fareText);
    if (!from.trim() || !to.trim()) {
      setError('Please enter both origin and destination.');
      return;
    }
    if (Number.isNaN(parsedFare) || parsedFare <= 0) {
      setError('Enter a valid positive fare amount.');
      return;
    }

    const now = new Date();
    const timeLabel = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    onSave({
      id: `t-${Date.now()}`,
      route: `${from.trim()} → ${to.trim()}`,
      from: from.trim(),
      to: to.trim(),
      mode,
      fare: parsedFare,
      savedWithPass: mode === 'metro' ? parsedFare : 0,
      dateLabel: 'Today',
      timeLabel,
      usedPassName: mode === 'metro' ? 'Metro Monthly Unlimited' : undefined,
    });
    resetAndClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={resetAndClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <Pressable style={styles.dismissArea} onPress={resetAndClose} />
        <View style={[styles.sheet, { backgroundColor: c.surface }]}>
          <View style={[styles.handle, { backgroundColor: c.border }]} />

          <View style={styles.header}>
            <View>
              <Text style={[styles.title, { color: c.text }]}>Log a Trip</Text>
              <Text style={[styles.subtitle, { color: c.textMuted }]}>
                Pick a saved route or enter trip details
              </Text>
            </View>
            <Pressable
              onPress={resetAndClose}
              style={[styles.closeBtn, { backgroundColor: c.surfaceMuted }]}
            >
              <Ionicons name="close" size={18} color={c.textSecondary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            <Text style={[styles.sectionLabel, { color: c.textMuted }]}>QUICK PRESETS</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.presetRow}>
              {ROUTE_PRESETS.map((preset) => (
                <Pressable
                  key={preset.id}
                  onPress={() => applyPreset(preset)}
                  style={[styles.presetChip, { backgroundColor: c.surfaceMuted, borderColor: c.border }]}
                >
                  <Ionicons name={MODE_META[preset.mode].icon} size={14} color={c.primary} />
                  <Text style={[styles.presetText, { color: c.text }]}>{preset.label}</Text>
                </Pressable>
              ))}
            </ScrollView>

            <Text style={[styles.sectionLabel, { color: c.textMuted }]}>TRANSIT MODE</Text>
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
                      size={18}
                      color={active ? c.primary : c.textSecondary}
                    />
                    <Text
                      style={[
                        styles.modeLabel,
                        { color: active ? c.primary : c.textSecondary },
                      ]}
                    >
                      {MODE_META[m].label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.sectionLabel, { color: c.textMuted }]}>FROM</Text>
              <TextInput
                value={from}
                onChangeText={(v) => {
                  setFrom(v);
                  setError('');
                }}
                placeholder="e.g. Greenline Park"
                placeholderTextColor={c.textMuted}
                style={[
                  styles.input,
                  { backgroundColor: c.surfaceMuted, color: c.text, borderColor: c.border },
                ]}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.sectionLabel, { color: c.textMuted }]}>TO</Text>
              <TextInput
                value={to}
                onChangeText={(v) => {
                  setTo(v);
                  setError('');
                }}
                placeholder="e.g. Central Hub"
                placeholderTextColor={c.textMuted}
                style={[
                  styles.input,
                  { backgroundColor: c.surfaceMuted, color: c.text, borderColor: c.border },
                ]}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.sectionLabel, { color: c.textMuted }]}>REGULAR FARE ($)</Text>
              <TextInput
                value={fareText}
                onChangeText={(v) => {
                  setFareText(v);
                  setError('');
                }}
                keyboardType="decimal-pad"
                placeholder="2.75"
                placeholderTextColor={c.textMuted}
                style={[
                  styles.input,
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
              <Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
              <Text style={styles.saveText}>Save Trip</Text>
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
    paddingBottom: 28,
    maxHeight: '86%',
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
    marginBottom: 16,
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
    gap: 14,
    paddingBottom: 12,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  presetRow: {
    gap: 8,
  },
  presetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  presetText: {
    fontSize: 13,
    fontWeight: '600',
  },
  modeGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  modeBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1.5,
    gap: 4,
  },
  modeLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  inputGroup: {
    gap: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
  },
  errorText: {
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
