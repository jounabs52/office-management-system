/**
 * PDF Theme Schema - Version 1.0
 *
 * This module defines the complete schema for PDF theming across the application.
 * All PDF generation components MUST derive their styles from this configuration.
 *
 * Schema is versioned for future migrations and backwards compatibility.
 */

export const PDF_THEME_SCHEMA_VERSION = '1.0.0';

/**
 * Default PDF Theme Configuration
 * This serves as the fallback for any missing settings and as the "Default" theme
 */
export const DEFAULT_PDF_THEME = {
  // Schema metadata
  _version: PDF_THEME_SCHEMA_VERSION,
  _name: 'Default',
  _description: 'Default professional theme for all PDFs',

  // ============================================
  // HEADER CONFIGURATION
  // ============================================
  header: {
    enabled: true,
    backgroundColor: '#1E3A8A', // Deep blue
    textColor: '#FFFFFF',
    height: 80, // in pixels
    padding: { top: 20, right: 40, bottom: 20, left: 40 },
    logo: {
      enabled: true,
      position: 'left', // 'left' | 'center' | 'right'
      maxWidth: 120,
      maxHeight: 60,
      style: 'rounded', // 'none' | 'square' | 'rounded' | 'circle'
      backgroundColor: '#FFFFFF',
      backgroundEnabled: true,
      borderRadius: 8,
    },
    title: {
      enabled: true,
      text: '', // Dynamic based on PDF type
      fontSize: 24,
      fontWeight: 'bold',
      position: 'right', // 'left' | 'center' | 'right'
    },
    subtitle: {
      enabled: true,
      text: '',
      fontSize: 12,
      fontWeight: 'normal',
    },
    showGeneratedDate: true,
    dateFormat: 'MMMM DD, YYYY', // Moment.js format
    companyInfo: {
      showName: true,
      showEmail: true,
      showPhone: true,
      showAddress: true,
    },
  },

  // ============================================
  // FOOTER CONFIGURATION
  // ============================================
  footer: {
    enabled: true,
    backgroundColor: '#1E3A8A',
    textColor: '#FFFFFF',
    height: 60,
    padding: { top: 15, right: 40, bottom: 15, left: 40 },
    pageNumbers: {
      enabled: true,
      format: 'Page {current} of {total}', // Supports {current}, {total}
      position: 'center', // 'left' | 'center' | 'right'
      fontSize: 9,
    },
    customText: {
      enabled: false,
      text: '',
      position: 'left',
    },
    showPrintDate: true,
    companyInfo: {
      showName: true,
      showEmail: true,
      showPhone: true,
      showAddress: true,
      layout: 'inline', // 'inline' | 'stacked'
    },
    thankYouMessage: {
      enabled: true,
      text: 'Thank you for your business!',
      fontSize: 14,
      fontWeight: 'bold',
    },
  },

  // ============================================
  // TYPOGRAPHY CONFIGURATION
  // ============================================
  typography: {
    fontFamily: {
      primary: 'Helvetica',
      fallback: 'Arial, sans-serif',
    },
    fontSizes: {
      title: 24,
      heading1: 18,
      heading2: 14,
      heading3: 12,
      body: 10,
      small: 8,
      tiny: 7,
    },
    fontWeights: {
      light: 300,
      normal: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
    },
    lineHeight: 1.5,
    letterSpacing: 0,
  },

  // ============================================
  // COLOR PALETTE
  // ============================================
  colors: {
    primary: '#1E3A8A',      // Main brand color
    secondary: '#E67635',    // Accent/highlight color
    accent: '#4CAF50',       // Success/positive color
    text: {
      primary: '#1F2937',    // Main text
      secondary: '#6B7280',  // Muted text
      light: '#9CA3AF',      // Light/disabled text
      inverse: '#FFFFFF',    // Text on dark backgrounds
    },
    background: {
      primary: '#FFFFFF',    // Main background
      secondary: '#F8FAFC',  // Alternate/muted background
      accent: '#EFF6FF',     // Highlighted background
    },
    border: {
      light: '#E5E7EB',
      medium: '#D1D5DB',
      dark: '#9CA3AF',
    },
    status: {
      success: '#10B981',
      warning: '#F59E0B',
      error: '#EF4444',
      info: '#3B82F6',
    },
  },

  // ============================================
  // LAYOUT CONFIGURATION
  // ============================================
  layout: {
    pageSize: 'A4', // 'A4' | 'A3' | 'Letter' | 'Legal'
    orientation: 'portrait', // 'portrait' | 'landscape'
    margins: {
      top: 40,
      right: 40,
      bottom: 40,
      left: 40,
    },
    sectionSpacing: 20,
    contentPadding: 16,
    compactLayout: false, // If true, all content flows continuously without section page breaks
    titleAlignment: 'center', // 'left' | 'center' | 'right' - Main title alignment
    sectionTitleAlignment: 'center', // 'left' | 'center' | 'right' - Section header text alignment
  },

  // ============================================
  // TABLE STYLES
  // ============================================
  tables: {
    style: 'grid', // 'grid' | 'striped' | 'bordered' | 'minimal' | 'modern'
    header: {
      backgroundColor: '#1E3A8A',
      textColor: '#FFFFFF',
      fontSize: 10,
      fontWeight: 'bold',
      textTransform: 'uppercase', // 'none' | 'uppercase' | 'capitalize'
      padding: { top: 10, right: 12, bottom: 10, left: 12 },
      borderBottom: { width: 2, color: '#1E3A8A' },
    },
    body: {
      fontSize: 10,
      padding: { top: 8, right: 12, bottom: 8, left: 12 },
      textColor: '#1F2937',
    },
    row: {
      borderBottom: { width: 1, color: '#E5E7EB' },
      alternateBackground: '#F8FAFC',
      hoverBackground: '#EFF6FF',
    },
    footer: {
      backgroundColor: '#F3F4F6',
      fontWeight: 'bold',
      borderTop: { width: 2, color: '#1E3A8A' },
    },
  },

  // ============================================
  // BORDER STYLES
  // ============================================
  borders: {
    radius: {
      none: 0,
      small: 4,
      medium: 8,
      large: 12,
      full: 9999,
    },
    width: {
      thin: 0.5,
      medium: 1,
      thick: 2,
    },
    style: 'solid', // 'solid' | 'dashed' | 'dotted'
  },

  // ============================================
  // SECTION HEADERS
  // ============================================
  sectionHeaders: {
    style: 'filled', // 'filled' | 'underlined' | 'bordered' | 'minimal'
    backgroundColor: '#1E3A8A',
    textColor: '#FFFFFF',
    fontSize: 11,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    padding: { top: 8, right: 12, bottom: 8, left: 12 },
    borderRadius: 4,
    marginBottom: 12,
  },

  // ============================================
  // MISCELLANEOUS
  // ============================================
  misc: {
    watermark: {
      enabled: false,
      text: '',
      opacity: 0.1,
      fontSize: 60,
      rotation: -45, // degrees
      color: '#000000',
    },
    textDirection: 'ltr', // 'ltr' | 'rtl'
    currency: {
      code: 'PKR',
      symbol: 'Rs',
      position: 'before', // 'before' | 'after'
      thousandSeparator: ',',
      decimalSeparator: '.',
      decimalPlaces: 0,
    },
    dateFormat: {
      short: 'MM/DD/YYYY',
      medium: 'MMM DD, YYYY',
      long: 'MMMM DD, YYYY',
      full: 'dddd, MMMM DD, YYYY',
    },
    signature: {
      enabled: true,
      label: 'Authorized Signature',
      lineWidth: 200,
      lineColor: '#1E3A8A',
    },
  },

  // ============================================
  // SPECIFIC PDF TYPE OVERRIDES
  // ============================================
  pdfTypeOverrides: {
    invoice: {
      header: {
        title: { text: 'INVOICE' },
      },
      footer: {
        thankYouMessage: { text: 'Thank you for your business!' },
      },
    },
    receipt: {
      header: {
        title: { text: 'RECEIPT' },
      },
    },
    report: {
      header: {
        title: { text: 'REPORT' },
      },
      layout: {
        orientation: 'landscape',
      },
    },
    employee: {
      header: {
        title: { text: 'EMPLOYEE INFORMATION RECORD' },
      },
    },
    attendance: {
      header: {
        title: { text: 'ATTENDANCE RECORD' },
      },
      layout: {
        orientation: 'landscape',
      },
    },
    payroll: {
      header: {
        title: { text: 'PAYROLL STATEMENT' },
      },
    },
    expense: {
      header: {
        title: { text: 'EXPENSE REPORT' },
      },
    },
    income: {
      header: {
        title: { text: 'INCOME REPORT' },
      },
    },
  },
};

/**
 * Predefined themes that users can choose from
 */
export const PREDEFINED_THEMES = {
  default: {
    ...DEFAULT_PDF_THEME,
    _name: 'Default',
    _description: 'Professional blue theme',
  },

  minimal: {
    ...DEFAULT_PDF_THEME,
    _name: 'Minimal',
    _description: 'Clean and simple design',
    colors: {
      ...DEFAULT_PDF_THEME.colors,
      primary: '#374151',
      secondary: '#6B7280',
    },
    header: {
      ...DEFAULT_PDF_THEME.header,
      backgroundColor: '#FFFFFF',
      textColor: '#374151',
      logo: {
        ...DEFAULT_PDF_THEME.header.logo,
        backgroundEnabled: false,
      },
    },
    footer: {
      ...DEFAULT_PDF_THEME.footer,
      backgroundColor: '#F9FAFB',
      textColor: '#374151',
    },
    tables: {
      ...DEFAULT_PDF_THEME.tables,
      style: 'minimal',
      header: {
        ...DEFAULT_PDF_THEME.tables.header,
        backgroundColor: '#F3F4F6',
        textColor: '#374151',
      },
    },
    sectionHeaders: {
      ...DEFAULT_PDF_THEME.sectionHeaders,
      style: 'underlined',
      backgroundColor: 'transparent',
      textColor: '#374151',
    },
  },

  corporate: {
    ...DEFAULT_PDF_THEME,
    _name: 'Corporate',
    _description: 'Formal business style',
    colors: {
      ...DEFAULT_PDF_THEME.colors,
      primary: '#1F2937',
      secondary: '#DC2626',
    },
    header: {
      ...DEFAULT_PDF_THEME.header,
      backgroundColor: '#1F2937',
    },
    footer: {
      ...DEFAULT_PDF_THEME.footer,
      backgroundColor: '#1F2937',
    },
    tables: {
      ...DEFAULT_PDF_THEME.tables,
      header: {
        ...DEFAULT_PDF_THEME.tables.header,
        backgroundColor: '#1F2937',
      },
    },
    sectionHeaders: {
      ...DEFAULT_PDF_THEME.sectionHeaders,
      backgroundColor: '#1F2937',
    },
  },

  modern: {
    ...DEFAULT_PDF_THEME,
    _name: 'Modern',
    _description: 'Contemporary gradient style',
    colors: {
      ...DEFAULT_PDF_THEME.colors,
      primary: '#6366F1',
      secondary: '#EC4899',
      accent: '#14B8A6',
    },
    header: {
      ...DEFAULT_PDF_THEME.header,
      backgroundColor: '#6366F1',
    },
    footer: {
      ...DEFAULT_PDF_THEME.footer,
      backgroundColor: '#6366F1',
    },
    tables: {
      ...DEFAULT_PDF_THEME.tables,
      style: 'modern',
      header: {
        ...DEFAULT_PDF_THEME.tables.header,
        backgroundColor: '#6366F1',
      },
    },
    sectionHeaders: {
      ...DEFAULT_PDF_THEME.sectionHeaders,
      backgroundColor: '#6366F1',
    },
    borders: {
      ...DEFAULT_PDF_THEME.borders,
      radius: {
        ...DEFAULT_PDF_THEME.borders.radius,
        medium: 12,
        large: 16,
      },
    },
  },

  green: {
    ...DEFAULT_PDF_THEME,
    _name: 'Nature',
    _description: 'Fresh green theme',
    colors: {
      ...DEFAULT_PDF_THEME.colors,
      primary: '#059669',
      secondary: '#047857',
      accent: '#10B981',
    },
    header: {
      ...DEFAULT_PDF_THEME.header,
      backgroundColor: '#059669',
    },
    footer: {
      ...DEFAULT_PDF_THEME.footer,
      backgroundColor: '#059669',
    },
    tables: {
      ...DEFAULT_PDF_THEME.tables,
      header: {
        ...DEFAULT_PDF_THEME.tables.header,
        backgroundColor: '#059669',
      },
    },
    sectionHeaders: {
      ...DEFAULT_PDF_THEME.sectionHeaders,
      backgroundColor: '#059669',
    },
  },
};

/**
 * Theme validation schema
 * Used to validate user-provided theme configurations
 */
export const THEME_VALIDATION = {
  colors: {
    pattern: /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/,
    message: 'Invalid color format. Use hex format (e.g., #1E3A8A)',
  },
  fontSize: {
    min: 6,
    max: 72,
    message: 'Font size must be between 6 and 72',
  },
  margins: {
    min: 0,
    max: 100,
    message: 'Margin must be between 0 and 100',
  },
  opacity: {
    min: 0,
    max: 1,
    message: 'Opacity must be between 0 and 1',
  },
  logoSize: {
    min: 20,
    max: 200,
    message: 'Logo size must be between 20 and 200',
  },
};

/**
 * Flattened settings keys for backwards compatibility with existing settings system
 * Maps flat keys to nested theme structure
 */
export const FLAT_TO_NESTED_MAP = {
  // Page Settings
  page_size: 'layout.pageSize',
  orientation: 'layout.orientation',
  margin: 'layout.margins', // Special handling needed for presets

  // Font Settings
  font_family: 'typography.fontFamily.primary',
  font_size: 'typography.fontSizes.body',
  content_scale: '_contentScale', // Custom property

  // Color Settings
  primary_color: 'colors.primary',
  secondary_color: 'colors.secondary',
  text_color: 'colors.text.primary',
  background_color: 'colors.background.primary',
  header_background_color: 'header.backgroundColor',
  table_header_color: 'tables.header.backgroundColor',
  section_header_color: 'sectionHeaders.backgroundColor',
  alternate_row_color: 'tables.row.alternateBackground',

  // Logo Settings
  include_logo: 'header.logo.enabled',
  logo_position: 'header.logo.position',
  logo_size: 'header.logo.maxWidth',
  logo_style: 'header.logo.style',
  logo_background_color: 'header.logo.backgroundColor',
  logo_has_background: 'header.logo.backgroundEnabled',

  // Layout Settings
  layout_format: '_layoutFormat',
  field_order: '_fieldOrder',

  // Header & Footer
  include_header: 'header.enabled',
  header_text: 'header.title.text',
  include_footer: 'footer.enabled',
  footer_text: 'footer.customText.text',
  include_page_numbers: 'footer.pageNumbers.enabled',
  include_print_date: 'footer.showPrintDate',
  include_generated_date: 'header.showGeneratedDate',
  include_section_text: 'header.subtitle.enabled',

  // Footer Company Info
  footer_company_name: 'footer.companyInfo.showName',
  footer_company_email: 'footer.companyInfo.showEmail',
  footer_company_phone: 'footer.companyInfo.showPhone',
  footer_company_address: 'footer.companyInfo.showAddress',

  // Table & Border Settings
  table_style: 'tables.style',
  border_style: 'borders.width', // Maps to preset
  cell_padding: 'tables.body.padding', // Maps to preset
  line_width: 'borders.width', // Maps to preset

  // Layout Settings (new)
  compact_layout: 'layout.compactLayout',
  title_alignment: 'layout.titleAlignment',
  section_title_alignment: 'layout.sectionTitleAlignment',
};

/**
 * Margin presets
 */
export const MARGIN_PRESETS = {
  narrow: { top: 20, right: 20, bottom: 20, left: 20 },
  normal: { top: 40, right: 40, bottom: 40, left: 40 },
  wide: { top: 60, right: 60, bottom: 60, left: 60 },
};

/**
 * Cell padding presets
 */
export const CELL_PADDING_PRESETS = {
  small: { top: 4, right: 6, bottom: 4, left: 6 },
  medium: { top: 8, right: 12, bottom: 8, left: 12 },
  large: { top: 12, right: 16, bottom: 12, left: 16 },
};

/**
 * Border width presets
 */
export const BORDER_WIDTH_PRESETS = {
  thin: 0.5,
  medium: 1,
  thick: 2,
};

/**
 * Page dimensions in mm
 */
export const PAGE_DIMENSIONS = {
  A4: { width: 210, height: 297 },
  A3: { width: 297, height: 420 },
  Letter: { width: 215.9, height: 279.4 },
  Legal: { width: 215.9, height: 355.6 },
};
