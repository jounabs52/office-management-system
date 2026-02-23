import { useState, useEffect } from 'react';

/**
 * Custom hook to fetch and use settings from the database
 * @param {string} category - The settings category to fetch (e.g., 'employee_hr', 'attendance', 'payroll')
 * @returns {object} { settings, loading, error, refetch }
 */
export function useSettings(category) {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/settings?category=${category}`);

      if (!response.ok) {
        throw new Error('Failed to fetch settings');
      }

      const data = await response.json();
      setSettings(data.settings || {});
    } catch (err) {
      console.error(`Error fetching ${category} settings:`, err);
      setError(err.message);
      // Set empty object as fallback
      setSettings({});
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (category) {
      fetchSettings();
    }
  }, [category]);

  return {
    settings,
    loading,
    error,
    refetch: fetchSettings
  };
}

/**
 * Helper function to get allowed ID types from settings
 * @param {object} settings - Employee HR settings object
 * @returns {array} Array of allowed ID type objects
 */
export function getAllowedIdTypes(settings) {
  const defaultIdTypes = [
    { value: 'cnic', label: 'CNIC' },
    { value: 'passport', label: 'Passport' },
    { value: 'driving_license', label: 'Driving License' }
  ];

  if (!settings || !settings.allowed_id_types) {
    return defaultIdTypes;
  }

  const allowedTypes = Array.isArray(settings.allowed_id_types)
    ? settings.allowed_id_types
    : [];

  return defaultIdTypes.filter(type => allowedTypes.includes(type.value));
}

/**
 * Helper function to get allowed document types from settings
 * @param {object} settings - Employee HR settings object
 * @returns {array} Array of allowed document type objects
 */
export function getAllowedDocumentTypes(settings) {
  const defaultDocTypes = [
    { value: 'certificate', label: 'Certificate' },
    { value: 'degree', label: 'Degree' },
    { value: 'contract', label: 'Contract' },
    { value: 'resume', label: 'Resume' },
    { value: 'experience_letter', label: 'Experience Letter' },
    { value: 'other', label: 'Other' }
  ];

  if (!settings || !settings.allowed_document_types) {
    return defaultDocTypes;
  }

  const allowedTypes = Array.isArray(settings.allowed_document_types)
    ? settings.allowed_document_types
    : [];

  return defaultDocTypes.filter(type => allowedTypes.includes(type.value));
}

/**
 * Helper function to get default employment status from settings
 * @param {object} settings - Employee HR settings object
 * @returns {string} Default employment status
 */
export function getDefaultEmploymentStatus(settings) {
  return settings?.default_employment_status || 'active';
}

/**
 * Helper function to check if employee ID should be auto-generated
 * @param {object} settings - Employee HR settings object
 * @returns {boolean} Whether to auto-generate employee ID
 */
export function shouldAutoGenerateEmployeeId(settings) {
  return settings?.auto_generate_employee_id !== false; // Default to true
}

/**
 * Helper function to get attendance settings
 * @param {object} settings - Attendance settings object
 * @returns {object} Processed attendance settings
 */
export function getAttendanceRules(settings) {
  return {
    officeStartTime: settings?.office_start_time || '09:00',
    officeEndTime: settings?.office_end_time || '18:00',
    breakDuration: parseInt(settings?.break_duration_minutes) || 60,
    gracePeriod: parseInt(settings?.grace_period_minutes) || 15,
    lateThreshold: parseInt(settings?.late_threshold_minutes) || 30,
    veryLateThreshold: parseInt(settings?.very_late_threshold_minutes) || 60,
    halfDayHours: parseFloat(settings?.half_day_hours) || 4,
    fullDayHours: parseFloat(settings?.full_day_hours) || 8,
    overtimeStartAfter: parseFloat(settings?.overtime_start_after_hours) || 8,
    overtimeMultiplier: parseFloat(settings?.overtime_rate_multiplier) || 1.5,
    autoMarkAbsent: settings?.auto_mark_absent !== false,
    absentMarkTime: settings?.absent_mark_time || '12:00',
    allowManualAttendance: settings?.allow_manual_attendance !== false,
    requireCheckout: settings?.require_checkout !== false
  };
}

/**
 * Helper function to get payroll settings
 * @param {object} settings - Payroll settings object
 * @returns {object} Processed payroll settings
 */
export function getPayrollRules(settings) {
  return {
    payFrequency: settings?.pay_frequency || 'monthly',
    paymentDayOfMonth: parseInt(settings?.payment_day_of_month) || 28,
    enableOvertimeCalculation: settings?.enable_overtime_calculation !== false,
    enableBonus: settings?.enable_bonus !== false,
    autoGeneratePayslips: settings?.auto_generate_payslips !== false
  };
}

/**
 * Helper function to get enabled payment methods from settings
 * @param {object} settings - Payment methods settings object
 * @returns {array} Array of enabled payment method objects
 */
export function getEnabledPaymentMethods(settings) {
  const allPaymentMethods = [
    { value: 'cash', label: 'Cash' },
    { value: 'bank_transfer', label: 'Bank Transfer' },
    { value: 'jazzcash', label: 'JazzCash' },
    { value: 'easypaisa', label: 'Easypaisa' },
    { value: 'nayapay', label: 'Nayapay' },
    { value: 'sadapay', label: 'SadaPay' },
    { value: 'credit_card', label: 'Credit Card' },
    { value: 'debit_card', label: 'Debit Card' },
    { value: 'cheque', label: 'Cheque' }
  ];

  if (!settings || !settings.enabled_payment_methods) {
    return allPaymentMethods;
  }

  const enabledMethods = Array.isArray(settings.enabled_payment_methods)
    ? settings.enabled_payment_methods
    : [];

  return allPaymentMethods.filter(method => enabledMethods.includes(method.value));
}

/**
 * Helper function to get default payment method from settings
 * @param {object} settings - Payment methods settings object
 * @returns {string} Default payment method
 */
export function getDefaultPaymentMethod(settings) {
  return settings?.default_payment_method || 'bank_transfer';
}

/**
 * Helper function to generate next employee ID based on settings
 * @param {object} settings - Employee HR settings object
 * @param {number} lastNumber - The last employee number used
 * @returns {string} Generated employee ID
 */
export function generateEmployeeId(settings, lastNumber = 0) {
  if (!settings?.auto_generate_employee_id) {
    return '';
  }

  const format = settings?.employee_id_format || 'EMP-####';
  const startNumber = parseInt(settings?.employee_id_start) || 1;
  const nextNumber = Math.max(lastNumber + 1, startNumber);

  // Replace #### with the number, padding with zeros
  const hashCount = (format.match(/#/g) || []).length;
  const paddedNumber = String(nextNumber).padStart(hashCount, '0');

  return format.replace(/##+/g, paddedNumber);
}

/**
 * Helper function to generate next invoice number based on settings
 * @param {object} settings - Income/Invoice settings object
 * @param {number} lastNumber - The last invoice number used
 * @returns {string} Generated invoice number
 */
export function generateInvoiceNumber(settings, lastNumber = 0) {
  if (!settings?.auto_generate_invoice_number) {
    return '';
  }

  const prefix = settings?.invoice_prefix || 'INV-';
  const startNumber = parseInt(settings?.invoice_starting_number) || 1001;
  const nextNumber = Math.max(lastNumber + 1, startNumber);

  return `${prefix}${nextNumber}`;
}

/**
 * Default PDF settings values
 */
export const defaultPDFSettings = {
  // Page Settings
  page_size: 'A4',
  orientation: 'landscape',
  margin: 'narrow',

  // Font Settings
  font_family: 'Helvetica',
  font_size: '8',

  // Color Settings
  primary_color: '#dc2626',
  secondary_color: '#1f2937',
  text_color: '#000000',
  background_color: '#ffffff',
  header_background_color: '#1E3A8A',
  table_header_color: '#1E3A8A',
  alternate_row_color: '#F8FAFC',

  // Logo Settings
  include_logo: true,
  logo_position: 'left',
  logo_size: 'medium',
  logo_style: 'circle',

  // Header & Footer
  include_header: true,
  header_text: '',
  include_footer: true,
  footer_text: '',
  include_page_numbers: true,
  include_print_date: true,
  include_generated_date: true,
  include_section_text: false,

  // Table & Border Settings
  table_style: 'grid',
  border_style: 'thin',
  cell_padding: 'medium',
  line_width: 'thin'
};

/**
 * Helper function to get PDF settings with defaults
 * @param {object} settings - PDF settings object from API
 * @returns {object} Merged PDF settings with defaults
 */
export function getPDFSettings(settings) {
  return {
    ...defaultPDFSettings,
    ...settings
  };
}

/**
 * Helper function to get margin values in pixels based on setting
 * @param {string} margin - Margin setting (narrow, normal, wide)
 * @returns {object} Margin values { top, right, bottom, left }
 */
export function getPDFMargins(margin) {
  const margins = {
    narrow: { top: 20, right: 20, bottom: 20, left: 20 },
    normal: { top: 40, right: 40, bottom: 40, left: 40 },
    wide: { top: 60, right: 60, bottom: 60, left: 60 }
  };
  return margins[margin] || margins.normal;
}

/**
 * Helper function to get font size in points
 * @param {string} size - Font size setting
 * @returns {number} Font size in points
 */
export function getPDFFontSize(size) {
  return parseInt(size) || 8;
}

/**
 * Helper function to get cell padding values
 * @param {string} padding - Padding setting (small, medium, large)
 * @returns {number} Padding value in pixels
 */
export function getPDFCellPadding(padding) {
  const paddings = {
    small: 4,
    medium: 8,
    large: 12
  };
  return paddings[padding] || paddings.medium;
}

/**
 * Helper function to get border width
 * @param {string} style - Border style (thin, medium, thick)
 * @returns {number} Border width in pixels
 */
export function getPDFBorderWidth(style) {
  const widths = {
    thin: 0.5,
    medium: 1,
    thick: 2
  };
  return widths[style] || widths.thin;
}

/**
 * Helper function to get logo size in pixels
 * @param {string} size - Logo size setting (small, medium, large)
 * @returns {object} Logo dimensions { width, height }
 */
export function getPDFLogoSize(size) {
  const sizes = {
    small: { width: 40, height: 40 },
    medium: { width: 60, height: 60 },
    large: { width: 80, height: 80 }
  };
  return sizes[size] || sizes.medium;
}

/**
 * Helper function to generate CSS styles for PDF based on settings
 * @param {object} settings - PDF settings object
 * @returns {string} CSS styles string
 */
export function generatePDFStyles(settings) {
  const s = getPDFSettings(settings);
  const margins = getPDFMargins(s.margin);
  const cellPadding = getPDFCellPadding(s.cell_padding);
  const borderWidth = getPDFBorderWidth(s.border_style);

  return `
    body {
      font-family: ${s.font_family}, sans-serif;
      font-size: ${s.font_size}pt;
      color: ${s.text_color};
      background-color: ${s.background_color};
      margin: 0;
      padding: ${margins.top}px ${margins.right}px ${margins.bottom}px ${margins.left}px;
    }

    .pdf-header {
      background-color: ${s.header_background_color};
      color: white;
      padding: 16px;
    }

    table {
      width: 100%;
      border-collapse: collapse;
    }

    th {
      background-color: ${s.table_header_color};
      color: white;
      padding: ${cellPadding}px;
      border: ${borderWidth}px solid ${s.secondary_color};
      text-align: left;
    }

    td {
      padding: ${cellPadding}px;
      border: ${borderWidth}px solid #e5e7eb;
    }

    tr:nth-child(even) {
      background-color: ${s.alternate_row_color};
    }

    .primary-text {
      color: ${s.primary_color};
    }

    .secondary-text {
      color: ${s.secondary_color};
    }

    .pdf-logo {
      width: ${getPDFLogoSize(s.logo_size).width}px;
      height: ${getPDFLogoSize(s.logo_size).height}px;
      ${s.logo_style === 'circle' ? 'border-radius: 50%;' : ''}
      ${s.logo_style === 'rounded' ? 'border-radius: 8px;' : ''}
      object-fit: cover;
    }

    .pdf-footer {
      position: fixed;
      bottom: ${margins.bottom}px;
      left: ${margins.left}px;
      right: ${margins.right}px;
      text-align: center;
      font-size: ${parseInt(s.font_size) - 2}pt;
      color: ${s.secondary_color};
    }
  `;
}
