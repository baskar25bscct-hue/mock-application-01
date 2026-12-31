import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FoodSafetyRule } from '../models/coldChain';
import { AppTheme } from '../theme/theme';

interface SafetyRulesModalProps {
  visible: boolean;
  theme: AppTheme;
  rules: FoodSafetyRule[];
  onClose: () => void;
  onUpdateRule: (ruleId: string, patch: Partial<FoodSafetyRule>) => void;
  onResetDefaults: () => void;
}

export const SafetyRulesModal: React.FC<SafetyRulesModalProps> = ({
  visible,
  theme,
  rules,
  onClose,
  onUpdateRule,
  onResetDefaults,
}) => {
  const c = theme.colors;

  const adjustValue = (
    rule: FoodSafetyRule,
    field: 'warningBufferC' | 'criticalBufferC',
    delta: number
  ) => {
    const next = Math.max(0, Math.min(10, Number((rule[field] + delta).toFixed(1))));
    if (field === 'warningBufferC' && next >= rule.criticalBufferC) {
      return;
    }
    if (field === 'criticalBufferC' && next <= rule.warningBufferC) {
      return;
    }
    onUpdateRule(rule.id, { [field]: next });
  };

  const adjustDangerMin = (rule: FoodSafetyRule, delta: number) => {
    if (rule.dangerZoneMinC === null) return;
    const next = Math.max(-30, Math.min(25, Number((rule.dangerZoneMinC + delta).toFixed(1))));
    onUpdateRule(rule.id, { dangerZoneMinC: next });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.dismissArea} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: c.surface }]}>
          <View style={[styles.handle, { backgroundColor: c.border }]} />

          <View style={styles.header}>
            <View style={styles.titleWrap}>
              <Text style={[styles.title, { color: c.text }]}>Food Safety Rules</Text>
              <Text style={[styles.subtitle, { color: c.textMuted }]}>
                Adjust HACCP buffers — units re-classify automatically
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: c.surfaceMuted }]}
            >
              <Ionicons name="close" size={18} color={c.textSecondary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            {rules.map((rule) => (
              <View
                key={rule.id}
                style={[
                  styles.ruleCard,
                  {
                    backgroundColor: c.surfaceMuted,
                    borderColor: rule.enabled ? c.primary : c.border,
                    opacity: rule.enabled ? 1 : 0.72,
                  },
                ]}
              >
                <View style={styles.ruleHeader}>
                  <View style={styles.ruleTitleCol}>
                    <Text style={[styles.ruleName, { color: c.text }]}>{rule.name}</Text>
                    <Text style={[styles.ruleTypes, { color: c.textMuted }]}>
                      {rule.unitTypes.join(' · ')}
                    </Text>
                  </View>
                  <Switch
                    value={rule.enabled}
                    onValueChange={(enabled) => onUpdateRule(rule.id, { enabled })}
                    trackColor={{ false: c.border, true: c.primary }}
                    thumbColor="#FFFFFF"
                  />
                </View>

                <View style={styles.stepperRow}>
                  <View>
                    <Text style={[styles.stepperLabel, { color: c.text }]}>Warning Buffer</Text>
                    <Text style={[styles.stepperHint, { color: c.textMuted }]}>
                      Tolerance outside target (°C)
                    </Text>
                  </View>
                  <View style={styles.stepperControls}>
                    <Pressable
                      onPress={() => adjustValue(rule, 'warningBufferC', -0.5)}
                      style={[styles.stepBtn, { backgroundColor: c.surface }]}
                    >
                      <Ionicons name="remove" size={16} color={c.text} />
                    </Pressable>
                    <Text style={[styles.stepValue, { color: c.warning }]}>
                      +{rule.warningBufferC.toFixed(1)}°
                    </Text>
                    <Pressable
                      onPress={() => adjustValue(rule, 'warningBufferC', 0.5)}
                      style={[styles.stepBtn, { backgroundColor: c.surface }]}
                    >
                      <Ionicons name="add" size={16} color={c.text} />
                    </Pressable>
                  </View>
                </View>

                <View style={styles.stepperRow}>
                  <View>
                    <Text style={[styles.stepperLabel, { color: c.text }]}>Critical Buffer</Text>
                    <Text style={[styles.stepperHint, { color: c.textMuted }]}>
                      Excursion threshold (°C)
                    </Text>
                  </View>
                  <View style={styles.stepperControls}>
                    <Pressable
                      onPress={() => adjustValue(rule, 'criticalBufferC', -0.5)}
                      style={[styles.stepBtn, { backgroundColor: c.surface }]}
                    >
                      <Ionicons name="remove" size={16} color={c.text} />
                    </Pressable>
                    <Text style={[styles.stepValue, { color: c.danger }]}>
                      +{rule.criticalBufferC.toFixed(1)}°
                    </Text>
                    <Pressable
                      onPress={() => adjustValue(rule, 'criticalBufferC', 0.5)}
                      style={[styles.stepBtn, { backgroundColor: c.surface }]}
                    >
                      <Ionicons name="add" size={16} color={c.text} />
                    </Pressable>
                  </View>
                </View>

                {rule.dangerZoneMinC !== null && (
                  <View style={styles.stepperRow}>
                    <View>
                      <Text style={[styles.stepperLabel, { color: c.text }]}>Danger Zone Start</Text>
                      <Text style={[styles.stepperHint, { color: c.textMuted }]}>
                        Absolute floor for critical flag
                      </Text>
                    </View>
                    <View style={styles.stepperControls}>
                      <Pressable
                        onPress={() => adjustDangerMin(rule, -1)}
                        style={[styles.stepBtn, { backgroundColor: c.surface }]}
                      >
                        <Ionicons name="remove" size={16} color={c.text} />
                      </Pressable>
                      <Text style={[styles.stepValue, { color: c.text }]}>
                        {rule.dangerZoneMinC.toFixed(0)}°C
                      </Text>
                      <Pressable
                        onPress={() => adjustDangerMin(rule, 1)}
                        style={[styles.stepBtn, { backgroundColor: c.surface }]}
                      >
                        <Ionicons name="add" size={16} color={c.text} />
                      </Pressable>
                    </View>
                  </View>
                )}
              </View>
            ))}

            <View style={styles.footerBtns}>
              <Pressable
                onPress={onResetDefaults}
                style={[styles.resetBtn, { backgroundColor: c.surfaceMuted, borderColor: c.border }]}
              >
                <Ionicons name="refresh-outline" size={16} color={c.textSecondary} />
                <Text style={[styles.resetText, { color: c.textSecondary }]}>Reset Defaults</Text>
              </Pressable>

              <Pressable
                onPress={onClose}
                style={[styles.doneBtn, { backgroundColor: c.primary }]}
              >
                <Text style={styles.doneText}>Apply Rules</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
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
    maxHeight: '88%',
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
    gap: 10,
  },
  titleWrap: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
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
    gap: 12,
    paddingBottom: 8,
  },
  ruleCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  ruleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  ruleTitleCol: {
    flex: 1,
    gap: 2,
  },
  ruleName: {
    fontSize: 15,
    fontWeight: '700',
  },
  ruleTypes: {
    fontSize: 11,
    fontWeight: '500',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  stepperLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  stepperHint: {
    fontSize: 11,
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: {
    minWidth: 42,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '800',
  },
  footerBtns: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  resetBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  resetText: {
    fontSize: 13,
    fontWeight: '700',
  },
  doneBtn: {
    flex: 1.4,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 16,
  },
  doneText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
