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

export default function ExportCustomerPdfButton({ customer }) {
  const [loading, setLoading] = useState(false);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount || 0);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatLabel = (value) => {
    if (!value) return '-';
    return value
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const handleExportPdf = async () => {
    try {
      setLoading(true);

      // Fetch company details and PDF settings in parallel
      const [companyResponse, settingsResponse] = await Promise.all([
        fetch('/api/company'),
        fetch('/api/settings?category=pdf_settings')
      ]);

      if (!companyResponse.ok) {
        throw new Error('Failed to fetch company details');
      }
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

      // Create PDF
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      let currentY = 10;

      // Company Header with Background (Height: 35)
      doc.setFillColor(...headerBgColor);
      doc.rect(0, 0, pageWidth, 35, 'F');

      // Logo Circle (White background on left)
      doc.setFillColor(255, 255, 255);
      doc.circle(22, 17.5, 10, 'F');

      // Add logo text "airoxlab" in the circle
      doc.setTextColor(0, 0, 0); // Black for 'airo'
      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      doc.text('airo', 16, 16);
      doc.setTextColor(0, 174, 239); // Bright blue for 'x'
      doc.text('x', 22.5, 16);
      doc.setTextColor(0, 0, 0); // Black for 'lab'
      doc.text('lab', 25, 16);
      doc.setFontSize(5);
      doc.setTextColor(0, 0, 0); // Black for 'software' matching 'airo'
      doc.text('software', 17, 20);

      // Company Name (shifted right to accommodate logo)
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(20);
      doc.setFont('helvetica', 'bold');
      doc.text(company.name || 'Company Name', 36, 15);

      // Company Contact
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      const contactInfo = [];
      if (company.email) contactInfo.push(`Email: ${company.email}`);
      if (company.phone) contactInfo.push(`Phone: ${company.phone}`);
      if (company.address) contactInfo.push(`Address: ${company.address}`);
      if (company.city && company.country) contactInfo.push(`${company.city}, ${company.country}`);

      doc.text(contactInfo.join(' | '), 36, 23);

      // Document Title
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('Customer Receipt', 36, 30);

      // Reset text color
      doc.setTextColor(0, 0, 0);
      currentY = 35;

      // Add padding between header and content
      currentY += 12;

      // Document Title Section
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text('Customer Details', 14, currentY);
      currentY += 10;

      // Customer Name Section
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(60, 60, 60);
      doc.text('Customer:', 14, currentY);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(0, 0, 0);
      doc.text(customer.name || '-', 40, currentY);

      currentY += 8;

      // Draw a line separator
      doc.setLineWidth(0.5);
      doc.setDrawColor(200, 200, 200);
      doc.line(14, currentY, pageWidth - 14, currentY);
      currentY += 10;

      // Customer Details Table
      const tableData = [
        ['Customer Name', customer.name || '-'],
        ['Phone', customer.phone || '-'],
        ['Email', customer.email || '-'],
        ['Address', customer.address || '-'],
        ['Software/Project', customer.project_name || '-'],
        ['Pricing Method', formatLabel(customer.pricing_method)],
        ['Software Price', formatCurrency(customer.software_price)],
        ['Hardware Total', formatCurrency(customer.hardware_total)],
        ['Parcel Charges', formatCurrency(customer.parcel_charges)],
        ['Total Price', formatCurrency(customer.total_price)],
        ['Discount', formatCurrency(customer.discount)],
        ['Final Price', formatCurrency(customer.final_price)],
        ['Paid Amount', formatCurrency(customer.paid_amount)],
        ['Pending Amount', formatCurrency(customer.pending_amount)],
        ['Payment Status', formatLabel(customer.payment_status)],
        ['Remarks', customer.remarks || '-']
      ];

      autoTable(doc, {
        startY: currentY,
        head: [['Field', 'Details']],
        body: tableData,
        theme: 'striped',
        headStyles: {
          fillColor: tableHeaderColor,
          textColor: [255, 255, 255],
          fontSize: parseInt(pdfSettings.font_size) || 10,
          fontStyle: 'bold',
          halign: 'left'
        },
        bodyStyles: {
          fontSize: (parseInt(pdfSettings.font_size) || 10) - 1,
          cellPadding: 4
        },
        columnStyles: {
          0: {
            cellWidth: 60,
            fontStyle: 'bold',
            textColor: [60, 60, 60],
            halign: 'left'
          },
          1: {
            cellWidth: 'auto',
            halign: 'right'
          }
        },
        alternateRowStyles: {
          fillColor: alternateRowColor
        }
      });

      let finalY = doc.lastAutoTable.finalY || currentY;

      // Hardware Items Table (if any)
      if (customer.hardware_items && customer.hardware_items.length > 0) {
        finalY += 12;

        // Hardware Items Title
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...primaryColor);
        doc.text('Hardware Items', 14, finalY);
        finalY += 6;

        // Prepare hardware items data
        const hardwareData = customer.hardware_items.map(item => [
          item.hardware_name,
          item.quantity.toString(),
          formatCurrency(item.selling_price),
          formatCurrency(item.selling_price * item.quantity)
        ]);

        autoTable(doc, {
          startY: finalY,
          head: [['Item Name', 'Qty', 'Unit Price', 'Total']],
          body: hardwareData,
          foot: [['', '', 'Hardware Total:', formatCurrency(customer.hardware_total)]],
          theme: 'grid',
          headStyles: {
            fillColor: tableHeaderColor,
            textColor: [255, 255, 255],
            fontSize: 9,
            fontStyle: 'bold'
          },
          bodyStyles: {
            fontSize: 8,
            cellPadding: 3
          },
          footStyles: {
            fillColor: [240, 240, 240],
            textColor: [0, 0, 0],
            fontSize: 9,
            fontStyle: 'bold',
            halign: 'right'
          },
          columnStyles: {
            0: { cellWidth: 80 },
            1: { cellWidth: 20, halign: 'center' },
            2: { cellWidth: 40, halign: 'right' },
            3: { cellWidth: 45, halign: 'right', fontStyle: 'bold' }
          }
        });

        finalY = doc.lastAutoTable.finalY || finalY;
      }

      // Installment Plan Section (if any)
      if (customer.has_installment && customer.installment_plan && Object.keys(customer.installment_plan).length > 0) {
        finalY += 12;

        // Installment Plan Title
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...primaryColor);
        doc.text('Installment Plan', 14, finalY);
        finalY += 6;

        const installmentData = [
          ['Total Installments', customer.installment_plan.total_installments || '-'],
          ['Paid Installments', customer.installment_plan.paid_installments || '0'],
          ['Installment Amount', formatCurrency(customer.installment_plan.installment_amount)],
          ['Next Due Date', formatDate(customer.installment_plan.next_due_date)]
        ];

        autoTable(doc, {
          startY: finalY,
          body: installmentData,
          theme: 'grid',
          bodyStyles: {
            fontSize: 9,
            cellPadding: 3
          },
          columnStyles: {
            0: {
              cellWidth: 60,
              fontStyle: 'bold',
              textColor: [60, 60, 60],
              halign: 'left',
              fillColor: [248, 248, 248]
            },
            1: {
              cellWidth: 'auto',
              halign: 'right'
            }
          }
        });

        finalY = doc.lastAutoTable.finalY || finalY;
      }

      // Footer - Positioned at bottom of page
      const footerY = pageHeight - 20;

      // Draw a thin line above footer
      doc.setLineWidth(0.3);
      doc.setDrawColor(200, 200, 200);
      doc.line(14, footerY - 2, pageWidth - 14, footerY - 2);

      // Footer with generation timestamp - left aligned
      doc.setFontSize(7);
      doc.setTextColor(100, 100, 100);
      doc.setFont('helvetica', 'italic');
      doc.text(
        `Generated on ${new Date().toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        })}`,
        14,
        footerY + 3
      );

      // Footer note - centered at bottom with spacing
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 100, 100);
      doc.text(
        'This is a computer-generated document. No signature is required.',
        pageWidth / 2,
        footerY + 9,
        { align: 'center' }
      );

      // Save PDF
      const fileName = `Customer_${customer.name.replace(/\s+/g, '_')}_${customer.id}.pdf`;
      doc.save(fileName);

    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Failed to generate PDF. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleExportPdf}
      disabled={loading}
      className="p-1.5 text-purple-600 hover:bg-purple-50 rounded transition-colors disabled:opacity-50"
      title="Export PDF"
    >
      <FileDown className="w-4 h-4" />
    </button>
  );
}
