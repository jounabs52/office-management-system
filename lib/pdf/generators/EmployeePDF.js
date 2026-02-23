/**
 * Employee PDF Generator
 *
 * Generates employee information records matching the live preview style exactly.
 * Single page, compact layout with styled header and footer.
 */

import jsPDF from 'jspdf';

export class EmployeePDFGenerator {
  constructor(settings = {}, company = null) {
    this.settings = settings;
    this.company = company;
    this.doc = null;
    this.pageWidth = 210; // A4 width in mm
    this.pageHeight = 297; // A4 height in mm
    this.margin = 15;
    this.contentWidth = this.pageWidth - (this.margin * 2);
    this.currentY = 0;
  }

  /**
   * Convert hex color to RGB array
   */
  hexToRgb(hex) {
    if (!hex) return [30, 58, 138]; // Default blue
    hex = hex.replace('#', '');
    return [
      parseInt(hex.substring(0, 2), 16),
      parseInt(hex.substring(2, 4), 16),
      parseInt(hex.substring(4, 6), 16)
    ];
  }

  /**
   * Format currency
   */
  formatCurrency(amount) {
    if (!amount) return null;
    const symbol = this.settings.currency_symbol || 'Rs';
    const position = this.settings.currency_position || 'before';
    const formatted = new Intl.NumberFormat('en-PK', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);

    return position === 'before' ? `${symbol} ${formatted}` : `${formatted} ${symbol}`;
  }

  /**
   * Format date
   */
  formatDate(dateString) {
    if (!dateString) return null;

    const date = new Date(dateString);
    const format = this.settings.date_format || 'medium';

    const formats = {
      short: { year: 'numeric', month: '2-digit', day: '2-digit' },
      medium: { year: 'numeric', month: 'short', day: 'numeric' },
      long: { year: 'numeric', month: 'long', day: 'numeric' },
      full: { weekday: 'short', year: 'numeric', month: 'long', day: 'numeric' },
    };

    return date.toLocaleDateString('en-US', formats[format] || formats.medium);
  }

  /**
   * Format status for display
   */
  formatStatus(status) {
    if (!status) return null;
    return status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ');
  }

  /**
   * Generate the employee PDF - matching preview style exactly
   */
  generate(employee) {
    this.doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    // Get colors from settings
    const primaryColor = this.hexToRgb(this.settings.primary_color || '#1E3A8A');
    const secondaryColor = this.hexToRgb(this.settings.secondary_color || '#E67635');
    const headerBgColor = this.hexToRgb(this.settings.header_background_color || '#1E3A8A');
    const textColor = this.hexToRgb(this.settings.text_color || '#1F2937');
    const sectionHeaderColor = this.hexToRgb(this.settings.section_header_color || this.settings.primary_color || '#1E3A8A');

    const includeHeader = this.settings.include_header === true || this.settings.include_header === 'true';
    const includeFooter = this.settings.include_footer === true || this.settings.include_footer === 'true';
    const includeLogo = this.settings.include_logo === true || this.settings.include_logo === 'true';

    this.currentY = 0;

    // ==================== HEADER ====================
    if (includeHeader) {
      const headerHeight = 35;

      // Header background
      this.doc.setFillColor(...headerBgColor);
      this.doc.rect(0, 0, this.pageWidth, headerHeight, 'F');

      // Corner accent (top-left triangle)
      this.doc.setFillColor(...secondaryColor);
      this.doc.triangle(0, 0, 40, 0, 0, 20, 'F');

      // Logo placeholder
      if (includeLogo) {
        const logoSize = Math.min(parseInt(this.settings.logo_size) || 25, 25);
        const logoX = this.margin;
        const logoY = (headerHeight - logoSize) / 2 + 2;

        // Logo background
        this.doc.setFillColor(255, 255, 255);
        this.doc.roundedRect(logoX, logoY, logoSize, logoSize - 4, 2, 2, 'F');

        // Logo text placeholder
        this.doc.setFontSize(8);
        this.doc.setTextColor(100, 100, 100);
        this.doc.text('Logo', logoX + logoSize / 2, logoY + (logoSize - 4) / 2 + 2, { align: 'center' });
      }

      // Company info on right side of header
      this.doc.setFontSize(8);
      this.doc.setTextColor(255, 255, 255);
      const infoX = this.pageWidth - this.margin;

      if (this.company?.email) {
        this.doc.text(this.company.email, infoX, 12, { align: 'right' });
      }
      if (this.company?.phone) {
        this.doc.text(this.company.phone, infoX, 18, { align: 'right' });
      }

      // Generated date
      if (this.settings.include_generated_date === true || this.settings.include_generated_date === 'true') {
        const today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
        this.doc.setFontSize(7);
        this.doc.text(today, infoX, 24, { align: 'right' });
      }

      this.currentY = headerHeight + 5;
    } else {
      this.currentY = this.margin;
    }

    // ==================== TITLE ====================
    const titleAlignment = this.settings.title_alignment || 'center';
    this.doc.setFontSize(22);
    this.doc.setFont('helvetica', 'bold');
    this.doc.setTextColor(...primaryColor);

    let titleX = this.pageWidth / 2;
    if (titleAlignment === 'left') titleX = this.margin;
    if (titleAlignment === 'right') titleX = this.pageWidth - this.margin;

    this.doc.text('EMPLOYEE RECORD', titleX, this.currentY + 8, { align: titleAlignment });
    this.currentY += 15;

    // Title underline
    this.doc.setDrawColor(230, 230, 230);
    this.doc.setLineWidth(0.5);
    this.doc.line(this.margin, this.currentY, this.pageWidth - this.margin, this.currentY);
    this.currentY += 8;

    // ==================== BASIC INFORMATION ====================
    this.addSectionHeader('Basic Information', sectionHeaderColor);
    this.addFieldsGrid([
      { label: 'EMPLOYEE ID', value: employee.employee_id || 'N/A' },
      { label: 'NAME', value: `${employee.first_name || ''} ${employee.last_name || ''}`.trim() || 'N/A' },
      { label: 'DEPARTMENT', value: employee.departments?.name || employee.department || 'N/A' },
      { label: 'DESIGNATION', value: employee.designations?.name || employee.designation || 'N/A' },
    ], primaryColor, textColor);

    // ==================== CONTACT INFORMATION ====================
    this.addSectionHeader('Contact Information', sectionHeaderColor);
    this.addFieldsGrid([
      { label: 'EMAIL', value: employee.email || 'N/A' },
      { label: 'PHONE', value: employee.phone || 'N/A' },
    ], primaryColor, textColor);

    // ==================== EMPLOYMENT DETAILS ====================
    this.addSectionHeader('Employment Details', sectionHeaderColor);
    this.addFieldsGrid([
      { label: 'JOIN DATE', value: this.formatDate(employee.date_of_joining) || 'N/A' },
      { label: 'STATUS', value: this.formatStatus(employee.status) || 'N/A' },
      { label: 'SALARY', value: this.formatCurrency(employee.base_salary) || 'N/A' },
      { label: 'TYPE', value: this.formatStatus(employee.employment_type) || 'N/A' },
    ], primaryColor, textColor);

    // ==================== SIGNATURE ====================
    if (this.settings.signature_enabled === true || this.settings.signature_enabled === 'true') {
      this.currentY += 15;
      const signatureWidth = parseInt(this.settings.signature_line_width) || 60;
      const signatureX = this.pageWidth - this.margin - signatureWidth;

      this.doc.setDrawColor(...primaryColor);
      this.doc.setLineWidth(0.5);
      this.doc.line(signatureX, this.currentY, this.pageWidth - this.margin, this.currentY);

      this.doc.setFontSize(8);
      this.doc.setTextColor(...textColor);
      this.doc.text(this.settings.signature_label || 'Authorized Signature', this.pageWidth - this.margin, this.currentY + 5, { align: 'right' });
    }

    // ==================== FOOTER ====================
    if (includeFooter) {
      const footerHeight = 30;
      const footerY = this.pageHeight - footerHeight;

      // Footer background
      this.doc.setFillColor(...headerBgColor);
      this.doc.rect(0, footerY, this.pageWidth, footerHeight, 'F');

      // Decorative curve (white ellipse at top of footer)
      this.doc.setFillColor(255, 255, 255);
      this.doc.ellipse(this.pageWidth * 0.35, footerY, this.pageWidth * 0.5, 8, 'F');

      // Corner accent (bottom-right triangle)
      this.doc.setFillColor(...secondaryColor);
      this.doc.triangle(this.pageWidth - 50, footerY, this.pageWidth, footerY, this.pageWidth, footerY + 15, 'F');

      // Thank you message
      if (this.settings.show_thank_you === true || this.settings.show_thank_you === 'true') {
        this.doc.setFontSize(10);
        this.doc.setFont('helvetica', 'bold');
        this.doc.setTextColor(...primaryColor);
        this.doc.text(
          this.settings.thank_you_message || 'Thank you for your business!',
          this.margin,
          footerY + 12
        );
      }

      // Footer company info
      this.doc.setFontSize(8);
      this.doc.setTextColor(255, 255, 255);
      const footerInfoY = footerY + 20;
      const footerParts = [];

      if ((this.settings.footer_company_name === true || this.settings.footer_company_name === 'true') && this.company?.name) {
        footerParts.push(this.company.name);
      }
      if ((this.settings.footer_company_email === true || this.settings.footer_company_email === 'true') && this.company?.email) {
        footerParts.push(this.company.email);
      }
      if ((this.settings.footer_company_phone === true || this.settings.footer_company_phone === 'true') && this.company?.phone) {
        footerParts.push(this.company.phone);
      }

      if (footerParts.length > 0) {
        this.doc.text(footerParts.join('  •  '), this.pageWidth / 2, footerInfoY, { align: 'center' });
      }

      // Page number
      if (this.settings.include_page_numbers === true || this.settings.include_page_numbers === 'true') {
        const pageFormat = (this.settings.page_number_format || 'Page {current} of {total}')
          .replace('{current}', '1')
          .replace('{total}', '1');
        this.doc.setFontSize(7);
        this.doc.text(pageFormat, this.pageWidth / 2, footerY + 26, { align: 'center' });
      }
    }

    // ==================== WATERMARK ====================
    if ((this.settings.watermark_enabled === true || this.settings.watermark_enabled === 'true') && this.settings.watermark_text) {
      this.doc.setFontSize(60);
      this.doc.setTextColor(...primaryColor);
      this.doc.setGState(new this.doc.GState({ opacity: parseFloat(this.settings.watermark_opacity) || 0.1 }));
      this.doc.text(
        this.settings.watermark_text,
        this.pageWidth / 2,
        this.pageHeight / 2,
        { align: 'center', angle: 45 }
      );
      this.doc.setGState(new this.doc.GState({ opacity: 1 }));
    }

    return this;
  }

  /**
   * Add a section header
   */
  addSectionHeader(text, bgColor) {
    const sectionAlignment = this.settings.section_title_alignment || 'center';

    this.doc.setFillColor(...bgColor);
    this.doc.roundedRect(this.margin, this.currentY, this.contentWidth, 8, 1, 1, 'F');

    this.doc.setFontSize(9);
    this.doc.setFont('helvetica', 'bold');
    this.doc.setTextColor(255, 255, 255);

    let textX = this.margin + this.contentWidth / 2;
    if (sectionAlignment === 'left') textX = this.margin + 4;
    if (sectionAlignment === 'right') textX = this.pageWidth - this.margin - 4;

    this.doc.text(text.toUpperCase(), textX, this.currentY + 5.5, { align: sectionAlignment });
    this.currentY += 12;
  }

  /**
   * Add fields in a 2-column grid layout
   */
  addFieldsGrid(fields, labelColor, valueColor) {
    const colWidth = this.contentWidth / 2;
    const rowHeight = 12;

    fields.forEach((field, index) => {
      const col = index % 2;
      const x = this.margin + (col * colWidth);

      if (col === 0 && index > 0) {
        this.currentY += rowHeight;
      }

      // Label
      this.doc.setFontSize(7);
      this.doc.setFont('helvetica', 'bold');
      this.doc.setTextColor(...labelColor);
      this.doc.text(field.label, x, this.currentY);

      // Value
      this.doc.setFontSize(9);
      this.doc.setFont('helvetica', 'normal');
      this.doc.setTextColor(...valueColor);
      this.doc.text(String(field.value || 'N/A'), x, this.currentY + 5);
    });

    this.currentY += rowHeight + 5;
  }

  /**
   * Save the PDF
   */
  save(filename) {
    if (this.doc) {
      this.doc.save(filename);
    }
    return this;
  }

  /**
   * Get PDF as blob
   */
  getBlob() {
    return this.doc?.output('blob');
  }
}

/**
 * Generate employee PDF with a single function call
 */
export async function generateEmployeePDF(employee, settings, company) {
  const generator = new EmployeePDFGenerator(settings, company);
  generator.generate(employee);
  return generator;
}

export default EmployeePDFGenerator;
