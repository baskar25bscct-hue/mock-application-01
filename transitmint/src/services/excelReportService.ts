import { Platform } from 'react-native';
import { EncodingType, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as XLSX from 'xlsx';
import {
  RefrigeratorUnit,
  TempAlert,
  TemperatureLog,
} from '../models/coldChain';

export async function exportTemperatureRecordsExcel(params: {
  operatorName: string;
  refrigerators: RefrigeratorUnit[];
  tempLogs: TemperatureLog[];
  alerts?: TempAlert[];
  filterLabel?: string;
}): Promise<{ uri: string; shared: boolean }> {
  const { operatorName, refrigerators, tempLogs, alerts = [], filterLabel } = params;
  const wb = XLSX.utils.book_new();

  // Sheet 1: Summary
  const avgTemp =
    tempLogs.length > 0
      ? Number(
          (tempLogs.reduce((sum, l) => sum + l.tempC, 0) / tempLogs.length).toFixed(2)
        )
      : 0;
  const optimalCount = tempLogs.filter((l) => l.status === 'optimal').length;
  const unsafeCount = tempLogs.length - optimalCount;
  const compliancePct =
    tempLogs.length > 0 ? Math.round((optimalCount / tempLogs.length) * 100) : 100;

  const summaryRows = [
    { Metric: 'Report Title', Value: 'TransitMint Cold-Chain Temperature Report' },
    { Metric: 'Generated At', Value: new Date().toLocaleString() },
    { Metric: 'Operator', Value: operatorName },
    { Metric: 'Filter Scope', Value: filterLabel || 'All Readings' },
    { Metric: 'Total Refrigerators', Value: refrigerators.length },
    { Metric: 'Total Temperature Readings', Value: tempLogs.length },
    { Metric: 'Average Temperature (°C)', Value: avgTemp },
    { Metric: 'Compliance Rate (%)', Value: compliancePct },
    { Metric: 'Unsafe Readings (Warning/Critical)', Value: unsafeCount },
    { Metric: 'Open Alerts', Value: alerts.filter((a) => !a.acknowledged).length },
  ];
  const summarySheet = XLSX.utils.json_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, summarySheet, 'Summary');

  // Sheet 2: Temperature Logs
  const logRows = tempLogs.map((l) => ({
    Date: l.dateLabel,
    Time: l.timeLabel,
    'Unit Name': l.unitName,
    'Temp (°C)': l.tempC,
    Status: l.status.toUpperCase(),
    'Safety Classification': l.classificationReason ?? '',
    Notes: l.note,
  }));
  const logSheet = XLSX.utils.json_to_sheet(
    logRows.length > 0
      ? logRows
      : [{ Date: '', Time: '', 'Unit Name': 'No matching readings', 'Temp (°C)': '', Status: '', 'Safety Classification': '', Notes: '' }]
  );
  XLSX.utils.book_append_sheet(wb, logSheet, 'Temperature Logs');

  // Sheet 3: Refrigerators
  const unitRows = refrigerators.map((u) => ({
    'Unit Name': u.name,
    Type: u.type,
    Location: u.location,
    'Current Temp (°C)': u.currentTempC,
    'Target Min (°C)': u.targetMinC,
    'Target Max (°C)': u.targetMaxC,
    'Humidity (%)': u.humidityPct,
    'Door Status': u.doorOpen ? 'Open' : 'Closed',
    Status: u.status.toUpperCase(),
    'Last Updated': u.lastUpdated,
  }));
  const unitSheet = XLSX.utils.json_to_sheet(unitRows);
  XLSX.utils.book_append_sheet(wb, unitSheet, 'Refrigerators');

  // Sheet 4: Alerts
  const alertRows = alerts.map((a) => ({
    Severity: a.severity.toUpperCase(),
    'Unit Name': a.unitName,
    Title: a.title,
    Message: a.message,
    'Temp (°C)': a.tempC,
    Timestamp: a.timestamp,
    Acknowledged: a.acknowledged ? 'Yes' : 'No',
  }));
  const alertSheet = XLSX.utils.json_to_sheet(
    alertRows.length > 0
      ? alertRows
      : [{ Severity: '', 'Unit Name': 'No alerts recorded', Title: '', Message: '', 'Temp (°C)': '', Timestamp: '', Acknowledged: '' }]
  );
  XLSX.utils.book_append_sheet(wb, alertSheet, 'Alerts');

  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `transitmint-temperature-report-${dateStamp}.xlsx`;

  if (Platform.OS === 'web') {
    XLSX.writeFile(wb, filename);
    return { uri: filename, shared: true };
  }

  const base64 = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' }) as string;
  const outputFile = new File(Paths.cache, filename);
  if (outputFile.exists) {
    outputFile.delete();
  }
  outputFile.create();
  outputFile.write(base64, { encoding: EncodingType.Base64 });

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(outputFile.uri, {
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      dialogTitle: 'Export TransitMint Excel Spreadsheet',
      UTI: 'org.openxmlformats.spreadsheetml.sheet',
    });
    return { uri: outputFile.uri, shared: true };
  }

  return { uri: outputFile.uri, shared: false };
}
