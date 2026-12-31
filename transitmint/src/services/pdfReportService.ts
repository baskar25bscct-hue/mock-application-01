import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import {
  RefrigeratorUnit,
  TempAlert,
  TemperatureLog,
} from '../models/coldChain';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function statusColors(status: 'optimal' | 'warning' | 'critical'): {
  fg: string;
  bg: string;
  label: string;
} {
  if (status === 'critical') return { fg: '#B91C1C', bg: '#FEE2E2', label: 'CRITICAL' };
  if (status === 'warning') return { fg: '#B45309', bg: '#FEF3C7', label: 'WARNING' };
  return { fg: '#047857', bg: '#D1FAE5', label: 'OPTIMAL' };
}

export function buildTemperatureReportHtml(params: {
  operatorName: string;
  refrigerators: RefrigeratorUnit[];
  tempLogs: TemperatureLog[];
  alerts?: TempAlert[];
  filterLabel?: string;
}): string {
  const { operatorName, refrigerators, tempLogs, alerts = [], filterLabel } = params;
  const generatedAt = new Date().toLocaleString();

  const avgTemp =
    tempLogs.length > 0
      ? tempLogs.reduce((sum, l) => sum + l.tempC, 0) / tempLogs.length
      : refrigerators.length > 0
      ? refrigerators.reduce((sum, u) => sum + u.currentTempC, 0) / refrigerators.length
      : 0;

  const optimalLogs = tempLogs.filter((l) => l.status === 'optimal').length;
  const unsafeLogs = tempLogs.length - optimalLogs;
  const compliancePct =
    tempLogs.length > 0 ? Math.round((optimalLogs / tempLogs.length) * 100) : 100;

  const unitRows = refrigerators
    .map((u) => {
      const st = statusColors(u.status);
      return `
        <tr>
          <td><strong>${escapeHtml(u.name)}</strong><br/><span class="muted">${escapeHtml(u.location)}</span></td>
          <td>${escapeHtml(u.type)}</td>
          <td class="num"><strong>${u.currentTempC.toFixed(1)}°C</strong></td>
          <td class="num">${u.targetMinC}°C to ${u.targetMaxC}°C</td>
          <td class="num">${u.humidityPct}%</td>
          <td>${u.doorOpen ? 'Open' : 'Closed'}</td>
          <td><span class="pill" style="color:${st.fg};background:${st.bg};">${st.label}</span></td>
        </tr>
      `;
    })
    .join('');

  const logRows = tempLogs
    .map((l) => {
      const st = statusColors(l.status);
      return `
        <tr>
          <td>${escapeHtml(l.dateLabel)}<br/><span class="muted">${escapeHtml(l.timeLabel)}</span></td>
          <td><strong>${escapeHtml(l.unitName)}</strong></td>
          <td class="num"><strong>${l.tempC.toFixed(1)}°C</strong></td>
          <td><span class="pill" style="color:${st.fg};background:${st.bg};">${st.label}</span></td>
          <td>${escapeHtml(l.note)}${
        l.classificationReason
          ? `<br/><span class="muted">${escapeHtml(l.classificationReason)}</span>`
          : ''
      }</td>
        </tr>
      `;
    })
    .join('');

  const openAlerts = alerts.filter((a) => !a.acknowledged);
  const alertsSection =
    openAlerts.length > 0
      ? `
      <h2>Open Alerts (${openAlerts.length})</h2>
      <table>
        <thead>
          <tr>
            <th>Severity</th>
            <th>Unit</th>
            <th>Alert</th>
            <th class="num">Temp</th>
            <th>Time</th>
          </tr>
        </thead>
        <tbody>
          ${openAlerts
            .map((a) => {
              const st = statusColors(a.severity === 'critical' ? 'critical' : 'warning');
              return `
                <tr>
                  <td><span class="pill" style="color:${st.fg};background:${st.bg};">${escapeHtml(a.severity.toUpperCase())}</span></td>
                  <td><strong>${escapeHtml(a.unitName)}</strong></td>
                  <td>${escapeHtml(a.title)}<br/><span class="muted">${escapeHtml(a.message)}</span></td>
                  <td class="num">${a.tempC.toFixed(1)}°C</td>
                  <td>${escapeHtml(a.timestamp)}</td>
                </tr>
              `;
            })
            .join('')}
        </tbody>
      </table>
    `
      : '';

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0F1F1C; margin: 28px; font-size: 12px; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #0D9488; padding-bottom: 14px; margin-bottom: 18px; }
          .brand { font-size: 22px; font-weight: 800; color: #0B3D38; margin: 0; }
          .brand span { color: #0D9488; }
          .subtitle { color: #526B66; font-size: 12px; margin-top: 4px; }
          .meta { text-align: right; font-size: 11px; color: #526B66; line-height: 1.5; }
          .kpis { display: flex; gap: 10px; margin-bottom: 20px; }
          .kpi { flex: 1; background: #F4F7F6; border: 1px solid #DDE7E4; border-radius: 10px; padding: 10px 12px; }
          .kpi-label { font-size: 10px; font-weight: 700; color: #6E827E; letter-spacing: 0.5px; text-transform: uppercase; }
          .kpi-value { font-size: 18px; font-weight: 800; color: #0F1F1C; margin-top: 3px; }
          h2 { font-size: 14px; font-weight: 700; color: #0B3D38; margin: 18px 0 8px 0; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
          th, td { border: 1px solid #E1E9E6; padding: 8px 9px; text-align: left; vertical-align: top; }
          th { background: #ECF2F0; font-size: 10px; text-transform: uppercase; letter-spacing: 0.4px; color: #3E5450; }
          .num { text-align: right; white-space: nowrap; }
          .muted { color: #6E827E; font-size: 10.5px; }
          .pill { display: inline-block; padding: 2px 7px; border-radius: 999px; font-size: 9.5px; font-weight: 800; }
          .footer { margin-top: 22px; padding-top: 10px; border-top: 1px solid #DDE7E4; font-size: 10px; color: #6E827E; text-align: center; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h1 class="brand">Transit<span>Mint</span></h1>
            <div class="subtitle">Cold-Chain Temperature &amp; Food Safety Report${
              filterLabel ? ` · ${escapeHtml(filterLabel)}` : ''
            }</div>
          </div>
          <div class="meta">
            <div><strong>Generated:</strong> ${escapeHtml(generatedAt)}</div>
            <div><strong>Operator:</strong> ${escapeHtml(operatorName)}</div>
          </div>
        </div>

        <div class="kpis">
          <div class="kpi">
            <div class="kpi-label">Units</div>
            <div class="kpi-value">${refrigerators.length}</div>
          </div>
          <div class="kpi">
            <div class="kpi-label">Readings</div>
            <div class="kpi-value">${tempLogs.length}</div>
          </div>
          <div class="kpi">
            <div class="kpi-label">Avg Temp</div>
            <div class="kpi-value">${avgTemp.toFixed(1)}°C</div>
          </div>
          <div class="kpi">
            <div class="kpi-label">Compliance</div>
            <div class="kpi-value">${compliancePct}%</div>
          </div>
          <div class="kpi">
            <div class="kpi-label">Unsafe</div>
            <div class="kpi-value" style="color:${unsafeLogs > 0 ? '#B91C1C' : '#047857'}">${unsafeLogs}</div>
          </div>
        </div>

        <h2>Refrigerator Fleet Status</h2>
        <table>
          <thead>
            <tr>
              <th>Unit</th>
              <th>Type</th>
              <th class="num">Current</th>
              <th class="num">Target</th>
              <th class="num">Humidity</th>
              <th>Door</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${unitRows || '<tr><td colspan="7" class="muted">No refrigerators recorded.</td></tr>'}
          </tbody>
        </table>

        <h2>Temperature Readings Log</h2>
        <table>
          <thead>
            <tr>
              <th>Date / Time</th>
              <th>Unit</th>
              <th class="num">Temp</th>
              <th>Status</th>
              <th>Notes &amp; Classification</th>
            </tr>
          </thead>
          <tbody>
            ${logRows || '<tr><td colspan="5" class="muted">No temperature readings match this report.</td></tr>'}
          </tbody>
        </table>

        ${alertsSection}

        <div class="footer">
          TransitMint Cold-Chain Monitor · Offline Food Safety Compliance Report
        </div>
      </body>
    </html>
  `;
}

export async function exportTemperatureReportPdf(params: {
  operatorName: string;
  refrigerators: RefrigeratorUnit[];
  tempLogs: TemperatureLog[];
  alerts?: TempAlert[];
  filterLabel?: string;
}): Promise<{ uri: string; shared: boolean }> {
  const html = buildTemperatureReportHtml(params);

  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return { uri: 'web-print', shared: true };
  }

  const { uri } = await Print.printToFileAsync({
    html,
    base64: false,
  });

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: 'Download or Share TransitMint Temperature Report',
      UTI: 'com.adobe.pdf',
    });
    return { uri, shared: true };
  }

  return { uri, shared: false };
}
