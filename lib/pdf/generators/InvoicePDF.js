/**
 * Invoice PDF Generator
 *
 * Generates professional invoices using the global PDF theme system.
 * This serves as a reference implementation for other PDF generators.
 *
 * Usage:
 * const generator = new InvoicePDFGenerator(pdfSettings, company);
 * generator.generate(invoice, payments);
 * generator.save(`invoice-${invoice.invoice_number}.pdf`);
 */

import { PDFDocument } from '../components';
import { createStyleResolver } from '../resolver';

export class InvoicePDFGenerator {
  constructor(settings = {}, company = null) {
    this.settings = settings;
    this.company = company;
    this.pdfDoc = null;
  }

  /**
   * Format currency based on settings
   */
  formatCurrency(amount) {
    const symbol = this.settings.currency_symbol || 'Rs';
    const position = this.settings.currency_position || 'before';
    const formatted = new Intl.NumberFormat('en-PK', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount || 0);

    return position === 'before' ? `${symbol} ${formatted}` : `${formatted} ${symbol}`;
  }

  /**
   * Format date based on settings
   */
  formatDate(dateString) {
    if (!dateString) return 'N/A';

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
   * Generate the invoice PDF
   */
  generate(invoice, payments = []) {
    // Create PDF document with invoice-specific type
    this.pdfDoc = new PDFDocument(this.settings, 'invoice');
    const styles = this.pdfDoc.styles;

    // Add header with company info and logo
    this.pdfDoc.addHeader({
      title: 'INVOICE',
      company: this.company,
      logo: this.company?.logo?.file_url || null,
    });

    // Add divider
    this.pdfDoc.addDivider({ thickness: 1.5 });

    // Invoice details row
    this.pdfDoc.addFields([
      { label: 'Invoice ID', value: invoice.invoice_number },
      { label: 'Date', value: this.formatDate(invoice.issue_date) },
      { label: 'Due Date', value: this.formatDate(invoice.due_date) },
      { label: 'Client', value: invoice.client_name },
      { label: 'Status', value: (invoice.status || 'pending').toUpperCase() },
    ], { columns: 3 });

    this.pdfDoc.moveDown(10);

    // Items table
    const items = invoice.items || [];
    if (items.length > 0) {
      this.pdfDoc.addTable(
        ['#', 'Description', 'Qty', 'Unit Price', 'Total'],
        items.map((item, index) => [
          index + 1,
          item.description || item.name || 'Service',
          item.quantity || 1,
          this.formatCurrency(item.unit_price || item.price),
          this.formatCurrency((item.quantity || 1) * (item.unit_price || item.price || 0)),
        ]),
        {
          columnWidths: [15, 70, 20, 35, 35],
          align: ['center', 'left', 'center', 'right', 'right'],
        }
      );
    } else {
      // Single item invoice
      this.pdfDoc.addTable(
        ['#', 'Description', 'Qty', 'Unit Price', 'Total'],
        [[
          1,
          invoice.project?.name || 'Services Rendered',
          1,
          this.formatCurrency(invoice.total_amount),
          this.formatCurrency(invoice.total_amount),
        ]],
        {
          columnWidths: [15, 70, 20, 35, 35],
          align: ['center', 'left', 'center', 'right', 'right'],
        }
      );
    }

    // Payment info and totals section
    const latestPayment = payments.length > 0 ? payments[0] : null;

    // Add payment info if available
    if (latestPayment) {
      this.pdfDoc.addSectionHeader('Payment Information');
      this.pdfDoc.addFields([
        { label: 'Payment Method', value: latestPayment.payment_method?.replace('_', ' ').toUpperCase() },
        { label: 'Transaction ID', value: latestPayment.transaction_id || 'N/A' },
        { label: 'Amount Paid', value: this.formatCurrency(latestPayment.amount) },
        { label: 'Payment Date', value: this.formatDate(latestPayment.payment_date) },
      ], { columns: 2 });
    }

    // Totals
    const totals = [
      { label: 'Subtotal', value: this.formatCurrency(invoice.total_amount) },
    ];

    if (invoice.tax_amount > 0) {
      totals.push({ label: 'Tax', value: this.formatCurrency(invoice.tax_amount) });
    }

    if (invoice.discount > 0) {
      totals.push({ label: 'Discount', value: `- ${this.formatCurrency(invoice.discount)}` });
    }

    if (invoice.amount_paid > 0) {
      totals.push({ label: 'Amount Paid', value: this.formatCurrency(invoice.amount_paid) });
    }

    const balanceDue = (invoice.final_amount || invoice.total_amount) - (invoice.amount_paid || 0);
    totals.push({ label: 'Balance Due', value: this.formatCurrency(balanceDue) });

    this.pdfDoc.addTotals(totals);

    // Terms and conditions
    if (invoice.notes || invoice.terms) {
      this.pdfDoc.addSectionHeader('Terms & Conditions');
      this.pdfDoc.addText(invoice.notes || invoice.terms || 'Payment is due within 30 days.');
    }

    // Signature
    this.pdfDoc.addSignature();

    // Add footer
    this.pdfDoc.addFooter(this.company);

    // Add watermark if enabled
    if (this.settings.watermark_enabled && this.settings.watermark_text) {
      this.pdfDoc.addWatermark(this.settings.watermark_text);
    }

    return this;
  }

  /**
   * Save the PDF
   */
  save(filename) {
    if (this.pdfDoc) {
      this.pdfDoc.save(filename);
    }
    return this;
  }

  /**
   * Get PDF as blob
   */
  getBlob() {
    return this.pdfDoc?.getBlob();
  }

  /**
   * Get PDF as data URL
   */
  getDataUrl() {
    return this.pdfDoc?.getDataUrl();
  }
}

/**
 * Generate invoice PDF with a single function call
 */
export async function generateInvoicePDF(invoice, settings, company, payments = []) {
  const generator = new InvoicePDFGenerator(settings, company);
  generator.generate(invoice, payments);
  return generator;
}

export default InvoicePDFGenerator;
