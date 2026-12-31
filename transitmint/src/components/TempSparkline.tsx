import React from 'react';
import { StyleSheet, View } from 'react-native';

interface TempSparklineProps {
  values: number[];
  color: string;
  trackColor: string;
}

export const TempSparkline: React.FC<TempSparklineProps> = ({
  values,
  color,
  trackColor,
}) => {
  if (values.length === 0) return null;

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(0.5, max - min);

  return (
    <View style={styles.row}>
      {values.map((val, idx) => {
        const normalized = (val - min) / range;
        const heightPct = 28 + normalized * 72;
        const isLast = idx === values.length - 1;
        return (
          <View key={idx} style={[styles.barTrack, { backgroundColor: trackColor }]}>
            <View
              style={[
                styles.barFill,
                {
                  height: `${heightPct}%`,
                  backgroundColor: color,
                  opacity: isLast ? 1 : 0.55 + normalized * 0.25,
                },
              ]}
            />
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
    height: 30,
  },
  barTrack: {
    width: 6,
    height: '100%',
    borderRadius: 99,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 99,
  },
});
