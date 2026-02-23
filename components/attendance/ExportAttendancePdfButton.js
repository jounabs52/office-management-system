/**
 * ExportAttendancePdfButton.jsx
 *
 * This component provides a button to export multiple attendance records to PDF
 * Used in the main Attendance page for bulk export of filtered records
 *
 * Features:
 * - Exports multiple attendance records with complete details
 * - Shows company header with logo and contact information
 * - Includes summary statistics (Present, Absent, Late, On Leave)
 * - Displays total working hours and overtime
 * - Date range or single date filtering support
 * - Professional formatting with alternating row colors
 * - Automatic file naming based on date range
 */

'use client';

import { useState } from 'react';
import { FileDown } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// Helper function to convert hex color to RGB array
const hexToRgb = (hex) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? [
    parseInt(result[1], 16),
    parseInt(result[2], 16),
    parseInt(result[3], 16)
  ] : [1, 135, 144];
};

// Default PDF settings
const defaultPdfSettings = {
  header_background_color: '#1E3A8A',
  table_header_color: '#1E3A8A',
  primary_color: '#dc2626',
  secondary_color: '#1f2937',
  text_color: '#000000',
  alternate_row_color: '#F8FAFC',
  font_family: 'Helvetica',
  font_size: '8'
};

export default function ExportAttendancePdfButton({
  attendance,
  filterDate,
  filterDateFrom,
  filterDateTo,
  dateRangeMode
}) {
  const [loading, setLoading] = useState(false);

  /**
   * Format time in Pakistan timezone
   * @param {string} dateTimeString - ISO datetime string
   * @returns {string} Formatted time (e.g., "09:30 AM")
   */
  const formatTime = (dateTimeString) => {
    if (!dateTimeString) return '-';
    const date = new Date(dateTimeString);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Karachi'
    });
  };

  /**
   * Format date for display
   * @param {string} dateString - Date string
   * @returns {string} Formatted date (e.g., "Jan 03, 2026")
   */
  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  /**
   * Format label by capitalizing and replacing underscores
   * @param {string} value - Raw value
   * @returns {string} Formatted label
   */
  const formatLabel = (value) => {
    if (!value) return '-';
    return value
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  /**
   * Main PDF export handler
   * Fetches company details and generates comprehensive attendance report
   */
  const handleExportPdf = async () => {
    try {
      setLoading(true);

      // Fetch company details and PDF settings in parallel
      const [companyResponse, settingsResponse] = await Promise.all([
        fetch('/api/company'),
        fetch('/api/settings?category=pdf_settings')
      ]);

      if (!companyResponse.ok) throw new Error('Failed to fetch company details');
      const companyData = await companyResponse.json();
      const company = companyData.company;

      // Get PDF settings with defaults
      let pdfSettings = { ...defaultPdfSettings };
      if (settingsResponse.ok) {
        const settingsData = await settingsResponse.json();
        if (settingsData.settings) {
          pdfSettings = { ...defaultPdfSettings, ...settingsData.settings };
        }
      }

      // Convert colors to RGB
      const headerBgColor = hexToRgb(pdfSettings.header_background_color);
      const tableHeaderColor = hexToRgb(pdfSettings.table_header_color);
      const primaryColor = hexToRgb(pdfSettings.primary_color);
      const alternateRowColor = hexToRgb(pdfSettings.alternate_row_color);

      // Initialize PDF document in landscape mode for better table fit
      const doc = new jsPDF('landscape', 'mm', 'a4');
      const pageWidth = doc.internal.pageSize.getWidth();
      let currentY = 10;

      // ========================================
      // HEADER SECTION
      // ========================================
      doc.setFillColor(...headerBgColor);
      doc.rect(0, 0, pageWidth, 35, 'F');

      // Company logo circle
      doc.setFillColor(255, 255, 255);
      doc.circle(22, 17.5, 10, 'F');

      // Logo text "airoxlab software"
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      doc.text('airo', 16, 16);
      doc.setTextColor(0, 174, 239);
      doc.text('x', 22.5, 16);
      doc.setTextColor(0, 0, 0);
      doc.text('lab', 25, 16);
      doc.setFontSize(5);
      doc.text('software', 17, 20);

      // Company name
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(20);
      doc.setFont('helvetica', 'bold');
      doc.text(company.name || 'Company Name', 36, 15);

      // Company contact information
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      const contactInfo = [];
      if (company.email) contactInfo.push(`Email: ${company.email}`);
      if (company.phone) contactInfo.push(`Phone: ${company.phone}`);
      if (company.address) contactInfo.push(`Address: ${company.address}`);
      if (company.city && company.country) contactInfo.push(`${company.city}, ${company.country}`);
      doc.text(contactInfo.join(' | '), 36, 23);

      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('Attendance Report', 36, 30);

      doc.setTextColor(0, 0, 0);

      // Gap after header
      currentY = 35 + 10;

      // ========================================
      // TITLE WITH DATE RANGE
      // ========================================
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      let titleText = 'Attendance Records';
      if (dateRangeMode === 'single' && filterDate) {
        const formattedDate = new Date(filterDate).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        });
        titleText += ` - ${formattedDate}`;
      } else if (dateRangeMode === 'range' && (filterDateFrom || filterDateTo)) {
        titleText += ' - ';
        if (filterDateFrom) {
          titleText += formatDate(filterDateFrom);
        }
        if (filterDateTo) {
          titleText += ` to ${formatDate(filterDateTo)}`;
        }
      }
      doc.text(titleText, 14, currentY);
      currentY += 8;

      // Separator line
      doc.setLineWidth(0.5);
      doc.setDrawColor(200, 200, 200);
      doc.line(14, currentY, pageWidth - 14, currentY);
      currentY += 10;

      // ========================================
      // ATTENDANCE TABLE
      // ========================================
      const tableData = attendance.map(record => [
        formatDate(record.date),
        record.employees?.employee_id || '-',
        `${record.employees?.first_name || ''} ${record.employees?.last_name || ''}`.trim() || '-',
        record.employees?.departments?.name || '-',
        formatTime(record.check_in_time),
        record.break_start_time && record.break_end_time
          ? `${formatTime(record.break_start_time)} - ${formatTime(record.break_end_time)}`
          : '-',
        formatTime(record.check_out_time),
        record.total_hours ? `${record.total_hours.toFixed(2)} hrs` : '-',
        record.extra_hours > 0 ? `+${record.extra_hours.toFixed(2)} hrs` : '-',
        formatLabel(record.status),
        record.arrival_status ? formatLabel(record.arrival_status) : '-'
      ]);

      autoTable(doc, {
        startY: currentY,
        head: [['Date', 'ID', 'Employee', 'Department', 'Check In', 'Break Time', 'Check Out', 'Hours', 'Overtime', 'Status', 'Arrival']],
        body: tableData,
        theme: 'striped',
        headStyles: {
          fillColor: tableHeaderColor,
          textColor: [255, 255, 255],
          fontSize: parseInt(pdfSettings.font_size) || 8,
          fontStyle: 'bold',
          halign: 'center',
          cellPadding: 2
        },
        bodyStyles: {
          fontSize: (parseInt(pdfSettings.font_size) || 8) - 1,
          cellPadding: 2,
          minCellHeight: 8
        },
        columnStyles: {
          0: { cellWidth: 22, halign: 'center' },   // Date
          1: { cellWidth: 15, halign: 'center' },   // Emp ID
          2: { cellWidth: 35, halign: 'left' },     // Name
          3: { cellWidth: 25, halign: 'left' },     // Department
          4: { cellWidth: 22, halign: 'center' },   // Check In
          5: { cellWidth: 38, halign: 'center' },   // Break
          6: { cellWidth: 22, halign: 'center' },   // Check Out
          7: { cellWidth: 18, halign: 'right' },    // Hours
          8: { cellWidth: 18, halign: 'right' },    // Overtime
          9: { cellWidth: 20, halign: 'center' },   // Status
          10: { cellWidth: 20, halign: 'center' }   // Arrival
        },
        alternateRowStyles: {
          fillColor: alternateRowColor
        },
        margin: { left: 14, right: 14 }
      });

      let finalY = doc.lastAutoTable.finalY + 15;

      // ========================================
      // SUMMARY STATISTICS
      // ========================================
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...primaryColor);
      doc.text('Summary Statistics', 14, finalY);
      finalY += 8;

      // Calculate statistics
      const totalRecords = attendance.length;
      const presentCount = attendance.filter(r => r.status === 'present').length;
      const absentCount = attendance.filter(r => r.status === 'absent').length;
      const lateCount = attendance.filter(r => r.arrival_status === 'late').length;
      const onLeaveCount = attendance.filter(r => r.status === 'leave').length;
      const totalHours = attendance.reduce((sum, r) => sum + (r.total_hours || 0), 0);
      const totalOvertime = attendance.reduce((sum, r) => sum + (r.extra_hours || 0), 0);

      const summaryData = [
        ['Total Records', totalRecords.toString()],
        ['Present', presentCount.toString()],
        ['Absent', absentCount.toString()],
        ['Late Arrivals', lateCount.toString()],
        ['On Leave', onLeaveCount.toString()],
        ['Total Hours', `${totalHours.toFixed(2)} hrs`],
        ['Total Overtime', `${totalOvertime.toFixed(2)} hrs`]
      ];

      autoTable(doc, {
        startY: finalY,
        head: [['Metric', 'Value']],
        body: summaryData,
        theme: 'grid',
        headStyles: {
          fillColor: tableHeaderColor,
          textColor: [255, 255, 255],
          fontSize: parseInt(pdfSettings.font_size) || 9,
          fontStyle: 'bold'
        },
        bodyStyles: {
          fontSize: (parseInt(pdfSettings.font_size) || 9) - 1,
          cellPadding: 3
        },
        columnStyles: {
          0: { cellWidth: 80, fontStyle: 'bold', textColor: [60, 60, 60], halign: 'left' },
          1: { halign: 'right', fontStyle: 'bold' }
        },
        margin: { left: 14, right: 14 }
      });

      // ========================================
      // FOOTER
      // ========================================
      let footerY = doc.lastAutoTable.finalY + 15;

      doc.setLineWidth(0.3);
      doc.setDrawColor(200, 200, 200);
      doc.line(14, footerY - 8, pageWidth - 14, footerY - 8);

      doc.setFontSize(7);
      doc.setTextColor(100, 100, 100);
      doc.setFont('helvetica', 'italic');
      doc.text(
        `Generated on ${new Date().toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        })} at ${new Date().toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          timeZone: 'Asia/Karachi'
        })} PKT`,
        14,
        footerY
      );

      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text(
        'This is a computer-generated document. No signature is required.',
        pageWidth / 2,
        footerY + 6,
        { align: 'center' }
      );

      // ========================================
      // SAVE PDF
      // ========================================
      let fileName = 'Attendance_Report';
      if (dateRangeMode === 'single' && filterDate) {
        fileName += `_${filterDate}`;
      } else if (dateRangeMode === 'range') {
        if (filterDateFrom) fileName += `_${filterDateFrom}`;
        if (filterDateTo) fileName += `_to_${filterDateTo}`;
      } else {
        fileName += `_${new Date().toISOString().split('T')[0]}`;
      }
      fileName += '.pdf';

      doc.save(fileName);

    } catch (error) {
      console.error('Error generating Attendance PDF:', error);
      alert('Failed to generate PDF. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleExportPdf}
      disabled={loading || !attendance || attendance.length === 0}
      className="flex items-center gap-2 px-4 py-2 bg-white border border-[#018790] text-[#018790] rounded-lg hover:bg-[#E6F7F7] transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
      title="Export Attendance to PDF"
    >
      {loading ? (
        <>
          <div className="w-4 h-4 border-2 border-[#018790] border-t-transparent rounded-full animate-spin" />
          Exporting...
        </>
      ) : (
        <>
          <FileDown className="w-4 h-4" />
          Export PDF
        </>
      )}
    </button>
  );
}