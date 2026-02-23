/**
 * ExportSingleAttendancePdfButton.jsx
 *
 * This component provides a button to export a single attendance record to PDF
 * Used in the attendance table row actions for individual record export
 *
 * Features:
 * - Exports detailed information for one attendance record
 * - Shows company header with logo and contact information
 * - Displays employee details with photo placeholder
 * - Complete time tracking (Check In, Break, Check Out)
 * - Working hours breakdown (Regular + Overtime)
 * - Status and arrival information with visual indicators
 * - Professional receipt-style formatting
 * - Automatic file naming with employee name and date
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
  font_size: '9'
};

export default function ExportSingleAttendancePdfButton({ attendance }) {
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
   * @returns {string} Formatted date (e.g., "January 03, 2026")
   */
  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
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
   * Calculate break duration in hours
   * @param {string} startTime - Break start time
   * @param {string} endTime - Break end time
   * @returns {string} Break duration (e.g., "1.00 hrs")
   */
  const calculateBreakDuration = (startTime, endTime) => {
    if (!startTime || !endTime) return '-';
    const start = new Date(startTime);
    const end = new Date(endTime);
    const diffMs = end - start;
    const diffHours = diffMs / (1000 * 60 * 60);
    return `${diffHours.toFixed(2)} hrs`;
  };

  /**
   * Main PDF export handler
   * Fetches company details and generates individual attendance receipt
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
      const alternateRowColor = hexToRgb(pdfSettings.alternate_row_color);

      // Initialize PDF document in portrait mode
      const doc = new jsPDF('p', 'mm', 'a4');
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
      doc.text('Attendance Receipt', 36, 30);

      doc.setTextColor(0, 0, 0);

      // Gap after header
      currentY = 35 + 15;

      // ========================================
      // TITLE SECTION
      // ========================================
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text('Attendance Record Details', 14, currentY);
      currentY += 10;

      // Employee name and date
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(60, 60, 60);
      doc.text('Employee:', 14, currentY);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(0, 0, 0);
      const employeeName = `${attendance.employees?.first_name || ''} ${attendance.employees?.last_name || ''}`.trim() || '-';
      doc.text(employeeName, 40, currentY);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(60, 60, 60);
      doc.text('Date:', pageWidth - 70, currentY);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(0, 0, 0);
      doc.text(formatDate(attendance.date), pageWidth - 50, currentY);
      currentY += 8;

      // Separator line
      doc.setLineWidth(0.5);
      doc.setDrawColor(200, 200, 200);
      doc.line(14, currentY, pageWidth - 14, currentY);
      currentY += 10;

      // ========================================
      // SINGLE COMPREHENSIVE ATTENDANCE TABLE
      // ========================================
      const regularHours = (attendance.total_hours || 0) - (attendance.extra_hours || 0);
      const overtimeHours = attendance.extra_hours || 0;

      // Build comprehensive data array
      const attendanceData = [
        ['Employee ID', attendance.employees?.employee_id || '-'],
        ['Full Name', employeeName],
        ['Department', attendance.employees?.departments?.name || '-'],
        ['Designation', attendance.employees?.designations?.name || '-'],
        ['Email', attendance.employees?.email || '-'],
        ['Phone', attendance.employees?.phone || '-'],
        ['Check In Time', formatTime(attendance.check_in_time)],
        ['Break Start Time', formatTime(attendance.break_start_time)],
        ['Break End Time', formatTime(attendance.break_end_time)],
        ['Break Duration', calculateBreakDuration(attendance.break_start_time, attendance.break_end_time)],
        ['Check Out Time', formatTime(attendance.check_out_time)],
        ['Regular Hours', `${regularHours.toFixed(2)} hrs`],
        ['Overtime Hours', `${overtimeHours.toFixed(2)} hrs`],
        ['Total Hours', `${(attendance.total_hours || 0).toFixed(2)} hrs`],
        ['Attendance Status', formatLabel(attendance.status)],
        ['Arrival Status', formatLabel(attendance.arrival_status)],
        ['Late By (Minutes)', attendance.late_by_minutes ? `${attendance.late_by_minutes} min` : '-']
      ];

      // Add remarks if exists
      if (attendance.remarks) {
        attendanceData.push(['Remarks', attendance.remarks]);
      }

      autoTable(doc, {
        startY: currentY,
        head: [['Attendance Details', '']],
        body: attendanceData,
        theme: 'striped',
        headStyles: {
          fillColor: tableHeaderColor,
          textColor: [255, 255, 255],
          fontSize: parseInt(pdfSettings.font_size) || 10,
          fontStyle: 'bold',
          halign: 'left',
          cellPadding: 3
        },
        bodyStyles: {
          fontSize: (parseInt(pdfSettings.font_size) || 10) - 1,
          cellPadding: 2.5,
          minCellHeight: 8
        },
        columnStyles: {
          0: { cellWidth: 65, fontStyle: 'bold', textColor: [60, 60, 60], halign: 'left' },
          1: { halign: 'right' }
        },
        alternateRowStyles: {
          fillColor: alternateRowColor
        },
        margin: { left: 14, right: 14 }
      });

      let finalY = doc.lastAutoTable.finalY;

      // ========================================
      // FOOTER
      // ========================================
      let footerY = finalY + 12;

      doc.setLineWidth(0.3);
      doc.setDrawColor(200, 200, 200);
      doc.line(14, footerY, pageWidth - 14, footerY);
      footerY += 5;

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
          minute: '2-digit'
        })}`,
        14,
        footerY
      );

      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text(
        'This is a computer-generated document. No signature is required.',
        pageWidth / 2,
        footerY + 5,
        { align: 'center' }
      );

      // ========================================
      // SAVE PDF
      // ========================================
      const fileName = `Attendance_${employeeName.replace(/\s+/g, '_')}_${attendance.date || 'Record'}.pdf`;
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
      disabled={loading}
      className="p-1.5 text-purple-600 hover:bg-purple-50 rounded-lg transition-colors disabled:opacity-50"
      title="Export Attendance as PDF"
    >
      {loading ? (
        <div className="w-4 h-4 border-2 border-purple-600 border-t-transparent rounded-full animate-spin" />
      ) : (
        <FileDown className="w-4 h-4" />
      )}
    </button>
  );
}