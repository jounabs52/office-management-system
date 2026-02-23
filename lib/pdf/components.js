/**
 * PDF Components Library
 *
 * Reusable PDF generation components for jsPDF that automatically
 * apply theme styles. These components ensure consistent styling
 * across all PDF types in the application.
 *
 * Usage:
 * const pdf = new PDFDocument(settings, 'invoice');
 * pdf.addHeader({ title: 'INVOICE', company, logo });
 * pdf.addSection('Customer Details', fields);
 * pdf.addTable(headers, rows);
 * pdf.addFooter();
 * pdf.save('invoice.pdf');
 */

import jsPDF from 'jspdf';
import { createStyleResolver, hexToRgb } from './resolver';
import { PAGE_DIMENSIONS } from './schema';

/**
 * PDFDocument - Main class for creating themed PDFs
 */
export class PDFDocument {
  constructor(settings = {}, pdfType = null) {
    this.resolver = createStyleResolver(settings, pdfType);
    this.styles = this.resolver.getStyles();
    this.pdfType = pdfType;

    // Initialize jsPDF
    const { page } = this.styles;
    this.doc = new jsPDF({
      orientation: page.orientation,
      unit: 'mm',
      format: page.size,
    });

    // Get page dimensions
    this.pageWidth = this.doc.internal.pageSize.getWidth();
    this.pageHeight = this.doc.internal.pageSize.getHeight();
    this.margins = page.margins;
    this.contentWidth = this.pageWidth - this.margins.left - this.margins.right;

    // Track current Y position
    this.currentY = this.margins.top;

    // Page tracking
    this.currentPage = 1;
    this.totalPages = 1;
  }

  /**
   * Get the jsPDF instance
   */
  getDoc() {
    return this.doc;
  }

  /**
   * Get current Y position
   */
  getY() {
    return this.currentY;
  }

  /**
   * Set current Y position
   */
  setY(y) {
    this.currentY = y;
    return this;
  }

  /**
   * Move Y position down
   */
  moveDown(amount = 10) {
    this.currentY += amount;
    return this;
  }

  /**
   * Check if we need a new page
   */
  checkPageBreak(neededHeight = 40) {
    const availableHeight = this.pageHeight - this.currentY - this.margins.bottom;
    if (availableHeight < neededHeight) {
      this.addPage();
      return true;
    }
    return false;
  }

  /**
   * Add a new page
   */
  addPage() {
    this.doc.addPage();
    this.currentPage++;
    this.totalPages++;
    this.currentY = this.margins.top;
    return this;
  }

  /**
   * Add header to the PDF
   */
  addHeader({ title, company, logo = null, subtitle = null }) {
    const { header, fonts, colors } = this.styles;

    if (!header.enabled) return this;

    const headerHeight = header.height || 80;
    const startY = this.currentY;

    // Draw header background
    this.doc.setFillColor(...header.backgroundColor);
    this.doc.rect(0, 0, this.pageWidth, headerHeight, 'F');

    // Add decorative corner (optional)
    this.doc.setFillColor(...colors.secondary);
    this.doc.triangle(0, 0, 80, 0, 0, 40, 'F');

    let logoEndX = this.margins.left;

    // Add logo if enabled and provided
    if (header.logo.enabled && logo) {
      const logoX = this.margins.left;
      const logoY = 15;
      const logoMaxWidth = header.logo.maxWidth || 60;
      const logoMaxHeight = header.logo.maxHeight || 40;

      // Logo background
      if (header.logo.backgroundEnabled) {
        this.doc.setFillColor(...header.logo.backgroundColor);
        const bgPadding = 8;
        const borderRadius = header.logo.borderRadius || 4;
        this.doc.roundedRect(
          logoX - bgPadding / 2,
          logoY - bgPadding / 2,
          logoMaxWidth + bgPadding,
          logoMaxHeight + bgPadding,
          borderRadius,
          borderRadius,
          'F'
        );
      }

      // Add logo image if available
      if (typeof logo === 'string' && logo.startsWith('data:')) {
        try {
          this.doc.addImage(logo, 'PNG', logoX, logoY, logoMaxWidth, logoMaxHeight);
        } catch (e) {
          console.warn('Failed to add logo image:', e);
        }
      }

      logoEndX = logoX + logoMaxWidth + 15;
    }

    // Add company info on the right side
    if (company) {
      const infoX = this.pageWidth - this.margins.right;
      let infoY = 20;

      this.doc.setTextColor(...header.textColor);
      this.doc.setFontSize(10);
      this.doc.setFont(fonts.family, 'normal');

      if (header.companyInfo.showPhone && company.phone) {
        this.doc.text(company.phone, infoX, infoY, { align: 'right' });
        infoY += 6;
      }

      if (header.companyInfo.showEmail && company.email) {
        this.doc.text(company.email, infoX, infoY, { align: 'right' });
        infoY += 6;
      }

      if (header.companyInfo.showAddress && company.address) {
        const address = [company.address, company.city, company.country]
          .filter(Boolean)
          .join(', ');
        this.doc.text(address, infoX, infoY, { align: 'right' });
      }
    }

    this.currentY = headerHeight + 5;

    // Add title below header
    if (title && header.title.enabled) {
      this.doc.setFontSize(header.title.fontSize || 28);
      this.doc.setFont(fonts.family, 'bold');
      this.doc.setTextColor(...colors.primary);

      const titleY = this.currentY + 15;

      // Use layout.titleAlignment if available, otherwise fall back to header.title.position
      const titlePosition = this.styles.layout?.titleAlignment || header.title.position || 'center';
      const titleX =
        titlePosition === 'left'
          ? this.margins.left
          : titlePosition === 'center'
          ? this.pageWidth / 2
          : this.pageWidth - this.margins.right;
      const titleAlign =
        titlePosition === 'left'
          ? 'left'
          : titlePosition === 'center'
          ? 'center'
          : 'right';

      this.doc.text(title, titleX, titleY, { align: titleAlign });
      this.currentY = titleY + 10;
    }

    // Add generated date if enabled
    if (header.showGeneratedDate) {
      this.doc.setFontSize(9);
      this.doc.setFont(fonts.family, 'normal');
      this.doc.setTextColor(...colors.text.secondary);

      const dateText = `Generated: ${new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })}`;

      const dateX =
        header.logo.position === 'left'
          ? this.pageWidth - this.margins.right
          : this.margins.left;
      const dateAlign = header.logo.position === 'left' ? 'right' : 'left';

      this.doc.text(dateText, dateX, headerHeight - 5, { align: dateAlign });
    }

    return this;
  }

  /**
   * Add a section header
   */
  addSectionHeader(text) {
    const { sectionHeaders, fonts, spacing } = this.styles;

    // Only check for 15mm needed - more compact
    this.checkPageBreak(15);

    const sectionHeight = sectionHeaders.padding.top + sectionHeaders.padding.bottom + 4;
    const sectionWidth = this.contentWidth;

    // Draw background
    this.doc.setFillColor(...sectionHeaders.backgroundColor);
    this.doc.roundedRect(
      this.margins.left,
      this.currentY,
      sectionWidth,
      sectionHeight,
      sectionHeaders.borderRadius || 2,
      sectionHeaders.borderRadius || 2,
      'F'
    );

    // Draw text
    this.doc.setTextColor(...sectionHeaders.textColor);
    this.doc.setFontSize(sectionHeaders.fontSize);
    this.doc.setFont(fonts.family, sectionHeaders.fontWeight === 'bold' ? 'bold' : 'normal');

    const displayText =
      sectionHeaders.textTransform === 'uppercase' ? text.toUpperCase() : text;

    // Use layout.sectionTitleAlignment if available, otherwise default to 'left'
    const sectionAlignment = this.styles.layout?.sectionTitleAlignment || 'left';
    let textX;
    let textAlign;

    if (sectionAlignment === 'center') {
      textX = this.margins.left + sectionWidth / 2;
      textAlign = 'center';
    } else if (sectionAlignment === 'right') {
      textX = this.margins.left + sectionWidth - sectionHeaders.padding.right;
      textAlign = 'right';
    } else {
      // Default to left
      textX = this.margins.left + sectionHeaders.padding.left;
      textAlign = 'left';
    }

    this.doc.text(
      displayText,
      textX,
      this.currentY + sectionHeight / 2 + 1.5,
      { align: textAlign }
    );

    // Use reduced margin (8mm instead of default marginBottom) for more compact layout
    const marginBottom = Math.min(sectionHeaders.marginBottom, 8);
    this.currentY += sectionHeight + marginBottom;

    return this;
  }

  /**
   * Add key-value fields
   */
  addFields(fields, options = {}) {
    const { columns = 2, spacing: fieldSpacing = 6 } = options;
    const { fonts, colors, spacing } = this.styles;

    // Filter out empty fields
    const validFields = fields.filter(
      (f) => f.value !== null && f.value !== undefined && f.value !== ''
    );

    if (validFields.length === 0) return this;

    const columnWidth = this.contentWidth / columns;

    validFields.forEach((field, index) => {
      const column = index % columns;
      const x = this.margins.left + column * columnWidth;

      if (column === 0 && index > 0) {
        this.currentY += fieldSpacing;
      }

      // Check page break at start of each row
      if (column === 0) {
        this.checkPageBreak(fieldSpacing + 5);
      }

      // Label
      this.doc.setFontSize(fonts.sizes.small);
      this.doc.setFont(fonts.family, 'bold');
      this.doc.setTextColor(...colors.text.secondary);
      this.doc.text(`${field.label}:`, x, this.currentY);

      // Value
      const labelWidth = this.doc.getTextWidth(`${field.label}: `);
      this.doc.setFont(fonts.family, 'normal');
      this.doc.setTextColor(...colors.text.primary);
      this.doc.text(String(field.value), x + labelWidth, this.currentY);
    });

    this.currentY += fieldSpacing;

    return this;
  }

  /**
   * Add a data table
   */
  addTable(headers, rows, options = {}) {
    const { tables, fonts, colors, spacing } = this.styles;
    const { columnWidths = null, align = null } = options;

    this.checkPageBreak(40);

    const tableX = this.margins.left;
    const tableWidth = this.contentWidth;
    const rowHeight = tables.header.padding.top + tables.header.padding.bottom + 4;

    // Calculate column widths
    const colCount = headers.length;
    const colWidths = columnWidths || headers.map(() => tableWidth / colCount);

    // Draw header
    this.doc.setFillColor(...tables.header.backgroundColor);
    this.doc.rect(tableX, this.currentY, tableWidth, rowHeight, 'F');

    this.doc.setTextColor(...tables.header.textColor);
    this.doc.setFontSize(tables.header.fontSize);
    this.doc.setFont(fonts.family, tables.header.fontWeight === 'bold' ? 'bold' : 'normal');

    let headerX = tableX + tables.header.padding.left;
    headers.forEach((header, i) => {
      const displayHeader =
        tables.header.textTransform === 'uppercase' ? header.toUpperCase() : header;
      this.doc.text(displayHeader, headerX, this.currentY + rowHeight / 2 + 1.5);
      headerX += colWidths[i];
    });

    this.currentY += rowHeight;

    // Draw rows
    this.doc.setFontSize(tables.body.fontSize);

    rows.forEach((row, rowIndex) => {
      // Check for page break
      if (this.checkPageBreak(rowHeight)) {
        // Redraw header on new page
        this.doc.setFillColor(...tables.header.backgroundColor);
        this.doc.rect(tableX, this.currentY, tableWidth, rowHeight, 'F');

        this.doc.setTextColor(...tables.header.textColor);
        this.doc.setFontSize(tables.header.fontSize);
        this.doc.setFont(fonts.family, tables.header.fontWeight === 'bold' ? 'bold' : 'normal');

        let hdrX = tableX + tables.header.padding.left;
        headers.forEach((header, i) => {
          const displayHeader =
            tables.header.textTransform === 'uppercase' ? header.toUpperCase() : header;
          this.doc.text(displayHeader, hdrX, this.currentY + rowHeight / 2 + 1.5);
          hdrX += colWidths[i];
        });

        this.currentY += rowHeight;
      }

      // Alternate row background
      if (rowIndex % 2 === 1) {
        this.doc.setFillColor(...tables.row.alternateBackground);
        this.doc.rect(tableX, this.currentY, tableWidth, rowHeight, 'F');
      }

      // Row border
      this.doc.setDrawColor(...tables.row.borderBottom.color);
      this.doc.setLineWidth(tables.row.borderBottom.width);
      this.doc.line(
        tableX,
        this.currentY + rowHeight,
        tableX + tableWidth,
        this.currentY + rowHeight
      );

      // Cell content
      this.doc.setTextColor(...tables.body.textColor);
      this.doc.setFont(fonts.family, 'normal');
      this.doc.setFontSize(tables.body.fontSize);

      let cellX = tableX + tables.body.padding.left;
      row.forEach((cell, cellIndex) => {
        const cellAlign = align?.[cellIndex] || 'left';
        const cellWidth = colWidths[cellIndex];

        let textX = cellX;
        if (cellAlign === 'center') {
          textX = cellX + cellWidth / 2 - tables.body.padding.left;
        } else if (cellAlign === 'right') {
          textX = cellX + cellWidth - tables.body.padding.left * 2;
        }

        this.doc.text(String(cell), textX, this.currentY + rowHeight / 2 + 1.5, {
          align: cellAlign,
        });

        cellX += cellWidth;
      });

      this.currentY += rowHeight;
    });

    this.moveDown(spacing.section);

    return this;
  }

  /**
   * Add totals section (for invoices)
   */
  addTotals(totals, options = {}) {
    const { width = 80 } = options;
    const { fonts, colors, spacing } = this.styles;

    this.checkPageBreak(totals.length * 10 + 20);

    const boxX = this.pageWidth - this.margins.right - width;
    const rowHeight = 10;

    totals.forEach((item, index) => {
      const isLast = index === totals.length - 1;
      const y = this.currentY;

      if (isLast) {
        // Grand total with colored background
        this.doc.setFillColor(...colors.primary);
        this.doc.rect(boxX, y, width, rowHeight + 2, 'F');

        this.doc.setTextColor(...colors.text.inverse);
        this.doc.setFontSize(fonts.sizes.body + 2);
        this.doc.setFont(fonts.family, 'bold');
      } else {
        // Regular row with border
        this.doc.setDrawColor(...colors.border.light);
        this.doc.setLineWidth(0.5);
        this.doc.rect(boxX, y, width, rowHeight, 'S');

        this.doc.setTextColor(...colors.text.secondary);
        this.doc.setFontSize(fonts.sizes.body);
        this.doc.setFont(fonts.family, 'normal');
      }

      // Label
      this.doc.text(item.label, boxX + 4, y + rowHeight / 2 + 1.5);

      // Value
      this.doc.setFont(fonts.family, 'bold');
      this.doc.text(item.value, boxX + width - 4, y + rowHeight / 2 + 1.5, { align: 'right' });

      this.currentY += isLast ? rowHeight + 4 : rowHeight;
    });

    this.moveDown(spacing.section);

    return this;
  }

  /**
   * Add signature section
   */
  addSignature(label = null) {
    const { misc, colors, fonts } = this.styles;

    if (!misc.signature.enabled) return this;

    this.checkPageBreak(40);

    const signatureLabel = label || misc.signature.label;
    const lineWidth = misc.signature.lineWidth || 200;
    const lineX = this.pageWidth - this.margins.right - lineWidth;

    this.moveDown(20);

    // Signature line
    this.doc.setDrawColor(...misc.signature.lineColor);
    this.doc.setLineWidth(1);
    this.doc.line(lineX, this.currentY, lineX + lineWidth, this.currentY);

    // Label
    this.doc.setTextColor(...colors.text.secondary);
    this.doc.setFontSize(fonts.sizes.small);
    this.doc.setFont(fonts.family, 'normal');
    this.doc.text(signatureLabel, lineX + lineWidth / 2, this.currentY + 6, { align: 'center' });

    this.moveDown(15);

    return this;
  }

  /**
   * Add footer to all pages
   */
  addFooter(company = null) {
    const { footer, fonts, colors, spacing } = this.styles;

    if (!footer.enabled) return this;

    const totalPagesCount = this.doc.internal.getNumberOfPages();

    for (let i = 1; i <= totalPagesCount; i++) {
      this.doc.setPage(i);

      const footerY = this.pageHeight - footer.height;

      // Footer background
      this.doc.setFillColor(...footer.backgroundColor);
      this.doc.rect(0, footerY, this.pageWidth, footer.height, 'F');

      // Decorative elements
      // Wave effect
      this.doc.setFillColor(255, 255, 255);
      this.doc.ellipse(this.pageWidth * 0.3, footerY, this.pageWidth * 0.5, 30, 'F');

      // Corner accent
      this.doc.setFillColor(...colors.secondary);
      this.doc.triangle(
        this.pageWidth,
        footerY,
        this.pageWidth,
        footerY + 40,
        this.pageWidth - 100,
        footerY + 40,
        'F'
      );

      // Thank you message
      if (footer.thankYouMessage.enabled) {
        this.doc.setTextColor(...colors.primary);
        this.doc.setFontSize(footer.thankYouMessage.fontSize);
        this.doc.setFont(fonts.family, 'bold');
        this.doc.text(footer.thankYouMessage.text, this.margins.left + 10, footerY + 25);
      }

      // Company info
      if (company && footer.companyInfo) {
        this.doc.setTextColor(...footer.textColor);
        this.doc.setFontSize(fonts.sizes.small);
        this.doc.setFont(fonts.family, 'normal');

        const infoY = footerY + footer.height - 15;
        let infoText = [];

        if (footer.companyInfo.showName && company.name) {
          infoText.push(company.name);
        }
        if (footer.companyInfo.showEmail && company.email) {
          infoText.push(company.email);
        }
        if (footer.companyInfo.showPhone && company.phone) {
          infoText.push(company.phone);
        }

        if (infoText.length > 0) {
          this.doc.text(infoText.join(' | '), this.pageWidth / 2, infoY, { align: 'center' });
        }
      }

      // Page numbers
      if (footer.pageNumbers.enabled) {
        this.doc.setFontSize(footer.pageNumbers.fontSize);
        this.doc.setTextColor(...footer.textColor);

        const pageText = footer.pageNumbers.format
          .replace('{current}', i)
          .replace('{total}', totalPagesCount);

        const pageX =
          footer.pageNumbers.position === 'left'
            ? this.margins.left
            : footer.pageNumbers.position === 'center'
            ? this.pageWidth / 2
            : this.pageWidth - this.margins.right;
        const pageAlign =
          footer.pageNumbers.position === 'left'
            ? 'left'
            : footer.pageNumbers.position === 'center'
            ? 'center'
            : 'right';

        this.doc.text(pageText, pageX, this.pageHeight - 8, { align: pageAlign });
      }
    }

    return this;
  }

  /**
   * Add watermark to all pages
   */
  addWatermark(text = null) {
    const { misc, fonts } = this.styles;

    if (!misc.watermark.enabled && !text) return this;

    const watermarkText = text || misc.watermark.text;
    if (!watermarkText) return this;

    const totalPagesCount = this.doc.internal.getNumberOfPages();

    for (let i = 1; i <= totalPagesCount; i++) {
      this.doc.setPage(i);

      this.doc.saveGraphicsState();
      this.doc.setGState(new this.doc.GState({ opacity: misc.watermark.opacity }));

      this.doc.setTextColor(...misc.watermark.color);
      this.doc.setFontSize(misc.watermark.fontSize);
      this.doc.setFont(fonts.family, 'bold');

      // Rotate and place watermark
      const centerX = this.pageWidth / 2;
      const centerY = this.pageHeight / 2;

      this.doc.text(watermarkText, centerX, centerY, {
        align: 'center',
        angle: misc.watermark.rotation,
      });

      this.doc.restoreGraphicsState();
    }

    return this;
  }

  /**
   * Add custom text
   */
  addText(text, options = {}) {
    const { fontSize = null, fontWeight = 'normal', color = null, align = 'left', x = null } = options;
    const { fonts, colors } = this.styles;

    this.doc.setFontSize(fontSize || fonts.sizes.body);
    this.doc.setFont(fonts.family, fontWeight);
    this.doc.setTextColor(...(color || colors.text.primary));

    const textX = x !== null ? x : this.margins.left;

    this.doc.text(text, textX, this.currentY, { align });
    this.moveDown(fontSize ? fontSize / 2 + 3 : 7);

    return this;
  }

  /**
   * Add divider line
   */
  addDivider(options = {}) {
    const { width = this.contentWidth, color = null, thickness = 1 } = options;
    const { colors } = this.styles;

    this.doc.setDrawColor(...(color || colors.primary));
    this.doc.setLineWidth(thickness);
    this.doc.line(
      this.margins.left,
      this.currentY,
      this.margins.left + width,
      this.currentY
    );

    this.moveDown(10);

    return this;
  }

  /**
   * Add spacing
   */
  addSpacing(amount = null) {
    const { spacing } = this.styles;
    this.moveDown(amount || spacing.section);
    return this;
  }

  /**
   * Save the PDF
   */
  save(filename) {
    this.doc.save(filename);
    return this;
  }

  /**
   * Get PDF as blob
   */
  getBlob() {
    return this.doc.output('blob');
  }

  /**
   * Get PDF as data URL
   */
  getDataUrl() {
    return this.doc.output('dataurlstring');
  }

  /**
   * Get PDF as array buffer
   */
  getArrayBuffer() {
    return this.doc.output('arraybuffer');
  }
}

/**
 * Factory function to create a PDF document
 */
export function createPDFDocument(settings, pdfType = null) {
  return new PDFDocument(settings, pdfType);
}

export default PDFDocument;
