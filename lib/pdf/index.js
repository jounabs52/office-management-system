/**
 * PDF Theme System - Main Export File
 *
 * This module provides a centralized PDF theming system that ensures
 * consistent styling across all PDF generation in the application.
 *
 * Usage:
 *
 * 1. Wrap your app or pages with PDFThemeProvider:
 *    <PDFThemeProvider>
 *      <YourComponent />
 *    </PDFThemeProvider>
 *
 * 2. Use the usePDFTheme hook to access settings and styles:
 *    const { styles, settings, company } = usePDFTheme();
 *
 * 3. Use usePDFStyles for specific PDF types:
 *    const { styles } = usePDFStyles('invoice');
 *
 * 4. Use the PDFStyleResolver directly for server-side rendering:
 *    const resolver = createStyleResolver(settings, 'invoice');
 *    const styles = resolver.getStyles();
 */

// Schema exports
export {
  PDF_THEME_SCHEMA_VERSION,
  DEFAULT_PDF_THEME,
  PREDEFINED_THEMES,
  THEME_VALIDATION,
  FLAT_TO_NESTED_MAP,
  MARGIN_PRESETS,
  CELL_PADDING_PRESETS,
  BORDER_WIDTH_PRESETS,
  PAGE_DIMENSIONS,
} from './schema';

// Resolver exports
export {
  PDFStyleResolver,
  createStyleResolver,
  clearStyleCache,
  hexToRgb,
  flatSettingsToTheme,
  validateTheme,
  defaultResolver,
} from './resolver';

// Context exports
export {
  PDFThemeProvider,
  usePDFTheme,
  usePDFStyles,
  withPDFTheme,
  DEFAULT_PDF_SETTINGS,
} from './context';

// Component exports
export {
  PDFDocument,
  createPDFDocument,
} from './components';

// Generator exports
export {
  InvoicePDFGenerator,
  generateInvoicePDF,
  EmployeePDFGenerator,
  generateEmployeePDF,
} from './generators';

// Utility exports
export {
  fetchPDFContext,
  formatCurrency,
  formatDate,
  formatStatus,
  generatePDFFilename,
  sanitizeText,
  calculateTotals,
  isEmpty,
  filterEmptyFields,
} from './utils';
