import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafetyClassification } from '../models/coldChain';
import { AppTheme } from '../theme/theme';

interface UnsafeTempWarningModalProps {
  visible: boolean;
  theme: AppTheme;
  unitName: string;
  tempC: number;
  targetMinC: number;
  targetMaxC: number;
  classification: SafetyClassification | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export const UnsafeTempWarningModal: React.FC<UnsafeTempWarningModalProps> = ({
  visible,
  theme,
  unitName,
  tempC,
  targetMinC,
  targetMaxC,
  classification,
  onCancel,
  onConfirm,
}) => {
  const c = theme.colors;
  if (!classification) return null;

  const isCritical = classification.status === 'critical';
  const accent = isCritical ? c.danger : c.warning;
  const accentSoft = isCritical ? c.dangerSoft : c.warningSoft;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            { backgroundColor: c.surface, borderColor: accent },
          ]}
        >
          <View style={[styles.iconCircle, { backgroundColor: accentSoft }]}>
            <Ionicons
              name={isCritical ? 'alert-circle' : 'warning'}
              size={34}
              color={accent}
            />
          </View>

          <View style={[styles.badge, { backgroundColor: accentSoft }]}>
            <Text style={[styles.badgeText, { color: accent }]}>
              {isCritical ? 'CRITICAL FOOD SAFETY ALERT' : 'UNSAFE TEMPERATURE WARNING'}
            </Text>
          </View>

          <Text style={[styles.title, { color: c.text }]}>
            {tempC.toFixed(1)}°C recorded on {unitName}
          </Text>
          <Text style={[styles.targetText, { color: c.textMuted }]}>
            Safe target range: {targetMinC}°C to {targetMaxC}°C · {classification.ruleName}
          </Text>

          <View style={[styles.detailBox, { backgroundColor: c.surfaceMuted, borderColor: c.border }]}>
            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: c.textMuted }]}>REASON</Text>
              <Text style={[styles.detailText, { color: c.text }]}>
                {classification.reason}
              </Text>
            </View>
            <View style={[styles.divider, { backgroundColor: c.border }]} />
            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: c.textMuted }]}>RECOMMENDED ACTION</Text>
              <Text style={[styles.detailText, { color: c.textSecondary }]}>
                {classification.recommendedAction}
              </Text>
            </View>
          </View>

          <View style={styles.actions}>
            <Pressable
              onPress={onConfirm}
              style={({ pressed }) => [
                styles.confirmBtn,
                { backgroundColor: accent, opacity: pressed ? 0.9 : 1 },
              ]}
            >
              <Ionicons name="notifications-outline" size={18} color="#FFFFFF" />
              <Text style={styles.confirmText}>
                Log Reading & Raise Alert
              </Text>
            </Pressable>

            <Pressable
              onPress={onCancel}
              style={({ pressed }) => [
                styles.cancelBtn,
                {
                  backgroundColor: c.surfaceMuted,
                  borderColor: c.border,
                  opacity: pressed ? 0.9 : 1,
                },
              ]}
            >
              <Text style={[styles.cancelText, { color: c.text }]}>Cancel & Recheck</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(6, 16, 14, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    borderRadius: 26,
    borderWidth: 1.5,
    padding: 22,
    alignItems: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.28,
    shadowRadius: 24,
    elevation: 10,
  },
  iconCircle: {
    width: 66,
    height: 66,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  targetText: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  detailBox: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
    marginTop: 2,
  },
  detailRow: {
    gap: 3,
  },
  detailLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  detailText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
  divider: {
    height: 1,
  },
  actions: {
    width: '100%',
    gap: 8,
    marginTop: 4,
  },
  confirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
  },
  confirmText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  cancelBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: 16,
    borderWidth: 1,
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
