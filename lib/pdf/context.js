'use client';

/**
 * PDF Theme Context Provider
 *
 * Provides PDF theme settings to all components through React Context.
 * This ensures consistent styling across all PDF generation components.
 */

import { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { createStyleResolver, clearStyleCache } from './resolver';
import { DEFAULT_PDF_THEME, PREDEFINED_THEMES } from './schema';

// Create the context
const PDFThemeContext = createContext(null);

/**
 * Default settings that match the flat structure used in existing settings
 */
export const DEFAULT_PDF_SETTINGS = {
  // Page Settings
  page_size: 'A4',
  orientation: 'portrait',
  margin: 'normal',

  // Font Settings
  font_family: 'Helvetica',
  font_size: '10',
  content_scale: '100',

  // Color Settings
  primary_color: '#1E3A8A',
  secondary_color: '#E67635',
  accent_color: '#4CAF50',
  text_color: '#1F2937',
  background_color: '#FFFFFF',
  header_background_color: '#1E3A8A',
  table_header_color: '#1E3A8A',
  section_header_color: '#1E3A8A',
  alternate_row_color: '#F8FAFC',
  border_color: '#E5E7EB',

  // Logo Settings
  include_logo: true,
  logo_position: 'left',
  logo_size: '80',
  logo_style: 'rounded',
  logo_background_color: '#FFFFFF',
  logo_has_background: true,

  // Layout Settings
  layout_format: 'key_value',
  field_order: 'field_first',

  // Header Settings
  include_header: true,
  header_text: '',
  header_height: '80',
  include_generated_date: true,

  // Footer Settings
  include_footer: true,
  footer_text: '',
  footer_height: '60',
  include_page_numbers: true,
  page_number_format: 'Page {current} of {total}',
  include_print_date: true,
  footer_company_name: true,
  footer_company_email: true,
  footer_company_phone: true,
  footer_company_address: true,
  thank_you_message: 'Thank you for your business!',
  show_thank_you: true,

  // Table & Border Settings
  table_style: 'grid',
  border_style: 'thin',
  cell_padding: 'medium',
  line_width: 'thin',
  border_radius: 'medium',

  // Section Header Settings
  section_header_style: 'filled',

  // Watermark Settings
  watermark_enabled: false,
  watermark_text: '',
  watermark_opacity: '0.1',

  // Signature Settings
  signature_enabled: true,
  signature_label: 'Authorized Signature',
  signature_line_width: '200',

  // Currency & Date Format
  currency_code: 'PKR',
  currency_symbol: 'Rs',
  currency_position: 'before',
  date_format: 'medium',

  // Theme Selection
  selected_theme: 'default',
};

/**
 * PDF Theme Provider Component
 */
export function PDFThemeProvider({ children, initialSettings = null }) {
  const [settings, setSettings] = useState(initialSettings || DEFAULT_PDF_SETTINGS);
  const [loading, setLoading] = useState(!initialSettings);
  const [error, setError] = useState(null);
  const [company, setCompany] = useState(null);

  // Fetch settings from API on mount
  useEffect(() => {
    if (!initialSettings) {
      fetchSettings();
    }
    fetchCompany();
  }, [initialSettings]);

  // Fetch PDF settings
  const fetchSettings = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/settings?category=pdf_settings');

      if (!response.ok) {
        throw new Error('Failed to fetch PDF settings');
      }

      const data = await response.json();
      if (data.settings && Object.keys(data.settings).length > 0) {
        setSettings(prev => ({ ...DEFAULT_PDF_SETTINGS, ...data.settings }));
      }
    } catch (err) {
      console.error('Error fetching PDF settings:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Fetch company info
  const fetchCompany = async () => {
    try {
      const response = await fetch('/api/company');
      if (response.ok) {
        const data = await response.json();
        setCompany(data.company);
      }
    } catch (err) {
      console.error('Error fetching company:', err);
    }
  };

  // Update settings
  const updateSettings = useCallback(async (newSettings) => {
    const mergedSettings = { ...settings, ...newSettings };
    setSettings(mergedSettings);

    // Clear style cache when settings change
    clearStyleCache();

    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: 'pdf_settings',
          settings: mergedSettings,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save settings');
      }

      return { success: true };
    } catch (err) {
      console.error('Error saving PDF settings:', err);
      return { success: false, error: err.message };
    }
  }, [settings]);

  // Reset to defaults
  const resetToDefaults = useCallback(async () => {
    setSettings(DEFAULT_PDF_SETTINGS);
    clearStyleCache();

    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: 'pdf_settings',
          settings: DEFAULT_PDF_SETTINGS,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to reset settings');
      }

      return { success: true };
    } catch (err) {
      console.error('Error resetting PDF settings:', err);
      return { success: false, error: err.message };
    }
  }, []);

  // Apply predefined theme
  const applyTheme = useCallback(async (themeName) => {
    const theme = PREDEFINED_THEMES[themeName];
    if (!theme) return { success: false, error: 'Theme not found' };

    // Convert nested theme to flat settings
    const flatSettings = {
      ...settings,
      selected_theme: themeName,
      primary_color: theme.colors.primary,
      secondary_color: theme.colors.secondary,
      accent_color: theme.colors.accent,
      text_color: theme.colors.text.primary,
      background_color: theme.colors.background.primary,
      header_background_color: theme.header.backgroundColor,
      table_header_color: theme.tables.header.backgroundColor,
      section_header_color: theme.sectionHeaders.backgroundColor,
      alternate_row_color: theme.tables.row.alternateBackground,
      border_color: theme.colors.border.light,
    };

    return updateSettings(flatSettings);
  }, [settings, updateSettings]);

  // Create memoized style resolver
  const styleResolver = useMemo(() => {
    return createStyleResolver(settings);
  }, [settings]);

  // Get resolved styles
  const styles = useMemo(() => {
    return styleResolver.getStyles();
  }, [styleResolver]);

  // Context value
  const value = useMemo(() => ({
    // Raw settings (flat structure for forms)
    settings,

    // Resolved styles (for PDF rendering)
    styles,

    // Style resolver instance
    styleResolver,

    // Company info
    company,

    // State
    loading,
    error,

    // Actions
    updateSettings,
    resetToDefaults,
    applyTheme,
    refetch: fetchSettings,

    // Get style by path
    getStyle: (path, defaultValue) => styleResolver.get(path, defaultValue),

    // Generate CSS for HTML PDFs
    generateCSS: () => styleResolver.generateCSS(),

    // Available themes
    availableThemes: Object.entries(PREDEFINED_THEMES).map(([key, theme]) => ({
      id: key,
      name: theme._name,
      description: theme._description,
      primaryColor: theme.colors.primary,
    })),
  }), [
    settings,
    styles,
    styleResolver,
    company,
    loading,
    error,
    updateSettings,
    resetToDefaults,
    applyTheme,
  ]);

  return (
    <PDFThemeContext.Provider value={value}>
      {children}
    </PDFThemeContext.Provider>
  );
}

/**
 * Hook to use PDF theme context
 */
export function usePDFTheme() {
  const context = useContext(PDFThemeContext);

  if (!context) {
    throw new Error('usePDFTheme must be used within a PDFThemeProvider');
  }

  return context;
}

/**
 * Hook for PDF rendering with specific PDF type overrides
 */
export function usePDFStyles(pdfType = null) {
  const { settings, company, loading, error } = usePDFTheme();

  const styleResolver = useMemo(() => {
    return createStyleResolver(settings, pdfType);
  }, [settings, pdfType]);

  const styles = useMemo(() => {
    return styleResolver.getStyles();
  }, [styleResolver]);

  return {
    styles,
    settings,
    company,
    loading,
    error,
    resolver: styleResolver,
    getStyle: (path, defaultValue) => styleResolver.get(path, defaultValue),
    generateCSS: () => styleResolver.generateCSS(),
  };
}

/**
 * HOC to wrap components with PDF theme
 */
export function withPDFTheme(Component) {
  return function WrappedComponent(props) {
    return (
      <PDFThemeProvider>
        <Component {...props} />
      </PDFThemeProvider>
    );
  };
}

export default PDFThemeContext;
