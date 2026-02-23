/**
 * PDF Utility Functions
 *
 * Helper functions for PDF generation that can be used across the application.
 */

import { DEFAULT_PDF_SETTINGS } from './context';

/**
 * Fetch PDF settings and company info in parallel
 * @returns {Promise<{settings: object, company: object}>}
 */
export async function fetchPDFContext() {
  const defaultCompany = {
    name: 'Company Name',
    email: 'info@company.com',
    phone: '+1 234 567 890',
    address: '123 Business Street, City, Country'
  };

  try {
    const [companyResponse, settingsResponse] = await Promise.all([
      fetch('/api/company'),
      fetch('/api/settings?category=pdf_settings')
    ]);

    let company = defaultCompany;
    let settings = { ...DEFAULT_PDF_SETTINGS };

    if (companyResponse.ok) {
      const companyData = await companyResponse.json();
      company = companyData.company || defaultCompany;
    }

    if (settingsResponse.ok) {
      const settingsData = await settingsResponse.json();
      if (settingsData.settings && Object.keys(settingsData.settings).length > 0) {
        settings = { ...DEFAULT_PDF_SETTINGS, ...settingsData.settings };
      }
    }

    return { settings, company };
  } catch (error) {
    console.error('Error fetching PDF context:', error);
    return { settings: DEFAULT_PDF_SETTINGS, company: defaultCompany };
  }
}

/**
 * Format currency based on settings
 * @param {number} amount - The amount to format
 * @param {object} settings - PDF settings object
 * @returns {string} Formatted currency string
 */
export function formatCurrency(amount, settings = {}) {
  const symbol = settings.currency_symbol || 'Rs';
  const position = settings.currency_position || 'before';
  const formatted = new Intl.NumberFormat('en-PK', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount || 0);

  return position === 'before' ? `${symbol} ${formatted}` : `${formatted} ${symbol}`;
}

/**
 * Format date based on settings
 * @param {string|Date} dateString - The date to format
 * @param {object} settings - PDF settings object
 * @returns {string} Formatted date string
 */
export function formatDate(dateString, settings = {}) {
  if (!dateString) return 'N/A';

  const date = new Date(dateString);
  const format = settings.date_format || 'medium';

  const formats = {
    short: { year: 'numeric', month: '2-digit', day: '2-digit' },
    medium: { year: 'numeric', month: 'short', day: 'numeric' },
    long: { year: 'numeric', month: 'long', day: 'numeric' },
    full: { weekday: 'short', year: 'numeric', month: 'long', day: 'numeric' },
  };

  return date.toLocaleDateString('en-US', formats[format] || formats.medium);
}

/**
 * Format status text
 * @param {string} status - The status string
 * @returns {string} Formatted status
 */
export function formatStatus(status) {
  if (!status) return null;
  return status.charAt(0).toUpperCase() + status.slice(1).replace(/_/g, ' ');
}

/**
 * Generate a filename for PDF export
 * @param {string} type - The type of PDF (invoice, employee, etc.)
 * @param {string} identifier - Unique identifier
 * @param {string} name - Optional name to include
 * @returns {string} Generated filename
 */
export function generatePDFFilename(type, identifier, name = null) {
  const timestamp = new Date().toISOString().split('T')[0];
  const parts = [type];

  if (name) {
    parts.push(name.replace(/\s+/g, '_'));
  }

  if (identifier) {
    parts.push(identifier);
  }

  return `${parts.join('_')}.pdf`;
}

/**
 * Sanitize text for PDF rendering
 * Removes potentially harmful characters
 * @param {string} text - Text to sanitize
 * @returns {string} Sanitized text
 */
export function sanitizeText(text) {
  if (!text) return '';
  return String(text)
    .replace(/[<>]/g, '')
    .substring(0, 1000);
}

/**
 * Calculate totals from items array
 * @param {Array} items - Array of items with amount/price
 * @returns {object} Calculated totals
 */
export function calculateTotals(items = [], options = {}) {
  const { taxRate = 0, discount = 0 } = options;

  const subtotal = items.reduce((sum, item) => {
    const quantity = item.quantity || 1;
    const price = item.unit_price || item.price || item.amount || 0;
    return sum + (quantity * price);
  }, 0);

  const tax = subtotal * (taxRate / 100);
  const total = subtotal + tax - discount;

  return {
    subtotal,
    tax,
    discount,
    total,
  };
}

/**
 * Check if a value is empty (null, undefined, or empty string)
 * @param {any} value - Value to check
 * @returns {boolean} True if empty
 */
export function isEmpty(value) {
  return value === null || value === undefined || value === '' || value === 'N/A';
}

/**
 * Filter out empty fields from an array of field objects
 * @param {Array} fields - Array of {label, value} objects
 * @returns {Array} Filtered array without empty values
 */
export function filterEmptyFields(fields) {
  return fields.filter(field => !isEmpty(field.value));
}
