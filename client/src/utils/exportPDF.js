import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatTimestamp } from './formatDate';

/**
 * Generates and downloads a formatted Compliance Audit Report PDF for the selected scan.
 * Works for both current and historical scans without altering stored data.
 */
export function exportAuditReportPDF(scan, target) {
  if (!scan) {
    throw new Error('No scan data available to export');
  }

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;

  // Header Banner
  doc.setFillColor(11, 17, 32); // #0B1120
  doc.rect(0, 0, pageWidth, 34, 'F');

  doc.setFillColor(99, 102, 241); // #6366F1 accent bar
  doc.rect(0, 34, pageWidth, 1.5, 'F');

  doc.setTextColor(248, 250, 252);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('SentinelGRC', margin, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(148, 163, 184);
  doc.text('Automated Compliance-as-Code Audit Report', margin, 21);

  doc.setFontSize(8.5);
  doc.text('Frameworks: ISO 27001:2022 | India DPDPA', margin, 28);

  // Score badge on top right
  const score = Number(scan.complianceScore ?? 0);
  const scoreColor =
    score >= 80 ? [16, 185, 129] : score >= 50 ? [245, 158, 11] : [244, 63, 94];

  doc.setFillColor(...scoreColor);
  doc.roundedRect(pageWidth - margin - 34, 8, 34, 19, 2, 2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(`${score}%`, pageWidth - margin - 17, 17.5, { align: 'center' });
  doc.setFontSize(7);
  doc.text('COMPLIANCE SCORE', pageWidth - margin - 17, 23, { align: 'center' });

  // Target & Scan Summary Card
  const targetName = scan.targetName || target?.name || 'Unknown Target';
  const targetUrl = scan.targetUrl || target?.url || 'N/A';
  const environment = target?.environment || 'N/A';
  const scannedAt = formatTimestamp(scan.scannedAt);
  const passed = scan.passedCount ?? 0;
  const failed = scan.failedCount ?? 0;
  const total = scan.totalControls ?? (scan.results?.length || 0);

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, 42, pageWidth - margin * 2, 34, 2, 2, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.text('Target Application:', margin + 4, 50);
  doc.text('Target URL:', margin + 4, 57);
  doc.text('Environment:', margin + 4, 64);
  doc.text('Audit Timestamp:', margin + 4, 71);

  doc.setFont('helvetica', 'normal');
  doc.text(String(targetName), margin + 42, 50);
  doc.text(String(targetUrl), margin + 42, 57);
  doc.text(String(environment), margin + 42, 64);
  doc.text(String(scannedAt), margin + 42, 71);

  const rightColX = pageWidth / 2 + 20;
  doc.setFont('helvetica', 'bold');
  doc.text('Controls Passed:', rightColX, 50);
  doc.text('Controls Failed:', rightColX, 57);
  doc.text('Total Controls:', rightColX, 64);
  doc.text('Posture Status:', rightColX, 71);

  const postureLabel =
    score >= 80 ? 'Compliant' : score >= 50 ? 'At Risk' : 'Non-Compliant';

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(16, 185, 129);
  doc.text(String(passed), rightColX + 34, 50);
  doc.setTextColor(244, 63, 94);
  doc.text(String(failed), rightColX + 34, 57);
  doc.setTextColor(15, 23, 42);
  doc.text(String(total), rightColX + 34, 64);
  doc.setTextColor(...scoreColor);
  doc.setFont('helvetica', 'bold');
  doc.text(postureLabel, rightColX + 34, 71);

  // Control Results Table
  const tableRows = (scan.results || []).map((item) => [
    item.controlId || '',
    item.framework || '',
    item.title || '',
    item.status || '',
    item.evidence || ''
  ]);

  autoTable(doc, {
    startY: 82,
    head: [['Control ID', 'Framework', 'Security Rule', 'Status', 'Technical Evidence']],
    body: tableRows,
    showHead: 'everyPage',
    margin: { top: 20, left: margin, right: margin, bottom: 18 },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: 3,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
      overflow: 'linebreak',
      valign: 'top'
    },
    headStyles: {
      fillColor: [17, 24, 39],
      textColor: [248, 250, 252],
      fontStyle: 'bold',
      fontSize: 8.5
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    },
    columnStyles: {
      0: { cellWidth: 28, fontStyle: 'bold' },
      1: { cellWidth: 27 },
      2: { cellWidth: 34 },
      3: { cellWidth: 16, halign: 'center', fontStyle: 'bold' },
      4: { cellWidth: 'auto', font: 'courier', fontSize: 7.2 }
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 3) {
        const val = data.cell.raw;
        if (val === 'PASS') {
          data.cell.styles.textColor = [5, 150, 105];
          data.cell.styles.fillColor = [236, 253, 245];
        } else if (val === 'FAIL') {
          data.cell.styles.textColor = [225, 29, 72];
          data.cell.styles.fillColor = [255, 241, 242];
        }
      }
    }
  });

  // Page numbers footer across all pages
  const totalPages = doc.getNumberOfPages();
  for (let pageNum = 1; pageNum <= totalPages; pageNum += 1) {
    doc.setPage(pageNum);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, pageHeight - 13, pageWidth - margin, pageHeight - 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Generated by SentinelGRC | Target: ${targetName}`,
      margin,
      pageHeight - 8
    );
    doc.text(
      `Page ${pageNum} of ${totalPages}`,
      pageWidth - margin,
      pageHeight - 8,
      { align: 'right' }
    );
  }

  const safeName = String(targetName)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const dateTag = new Date(scan.scannedAt || Date.now())
    .toISOString()
    .slice(0, 19)
    .replace(/[:T]/g, '-');

  doc.save(`sentinelgrc-audit-${safeName || 'target'}-${dateTag}.pdf`);
}
