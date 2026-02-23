/**
 * PDF Theme Style Resolver
 *
 * This module converts PDF theme configuration into ready-to-use styles
 * for jsPDF rendering. It handles:
 * - Deep merging of theme configurations
 * - Converting theme values to jsPDF-compatible formats
 * - Caching resolved styles for performance
 * - Sanitizing user input to prevent CSS injection
 */

import {
  DEFAULT_PDF_THEME,
  PREDEFINED_THEMES,
  MARGIN_PRESETS,
  CELL_PADDING_PRESETS,
  BORDER_WIDTH_PRESETS,
  PAGE_DIMENSIONS,
  FLAT_TO_NESTED_MAP,
  THEME_VALIDATION,
} from './schema';

// Style cache for performance
const styleCache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

/**
 * Deep merge utility for theme objects
 */
function deepMerge(target, source) {
  const result = { ...target };

  for (const key in source) {
    if (source[key] !== null && source[key] !== undefined) {
      if (typeof source[key] === 'object' && !Array.isArray(source[key])) {
        result[key] = deepMerge(target[key] || {}, source[key]);
      } else {
        result[key] = source[key];
      }
    }
  }

  return result;
}

/**
 * Get nested value from object using dot notation
 */
function getNestedValue(obj, path) {
  return path.split('.').reduce((acc, part) => acc?.[part], obj);
}

/**
 * Set nested value in object using dot notation
 */
function setNestedValue(obj, path, value) {
  const parts = path.split('.');
  const last = parts.pop();
  const target = parts.reduce((acc, part) => {
    if (!acc[part]) acc[part] = {};
    return acc[part];
  }, obj);
  target[last] = value;
}

/**
 * Convert hex color to RGB array for jsPDF
 */
export function hexToRgb(hex) {
  // Validate and sanitize hex color
  if (!hex || typeof hex !== 'string') {
    return [30, 58, 138]; // Default blue
  }

  const sanitized = hex.replace(/[^#a-fA-F0-9]/g, '');
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(sanitized);

  if (result) {
    return [
      parseInt(result[1], 16),
      parseInt(result[2], 16),
      parseInt(result[3], 16),
    ];
  }

  // Handle 3-digit hex
  const shortResult = /^#?([a-f\d])([a-f\d])([a-f\d])$/i.exec(sanitized);
  if (shortResult) {
    return [
      parseInt(shortResult[1] + shortResult[1], 16),
      parseInt(shortResult[2] + shortResult[2], 16),
      parseInt(shortResult[3] + shortResult[3], 16),
    ];
  }

  return [30, 58, 138]; // Default blue
}

/**
 * Convert flat settings object to nested theme structure
 * For backwards compatibility with existing settings
 */
export function flatSettingsToTheme(flatSettings) {
  const theme = deepMerge({}, DEFAULT_PDF_THEME);

  for (const [flatKey, nestedPath] of Object.entries(FLAT_TO_NESTED_MAP)) {
    if (flatSettings[flatKey] !== undefined && flatSettings[flatKey] !== null) {
      let value = flatSettings[flatKey];

      // Handle special cases
      if (flatKey === 'margin' && MARGIN_PRESETS[value]) {
        setNestedValue(theme, 'layout.margins', MARGIN_PRESETS[value]);
        continue;
      }

      if (flatKey === 'cell_padding' && CELL_PADDING_PRESETS[value]) {
        setNestedValue(theme, 'tables.header.padding', CELL_PADDING_PRESETS[value]);
        setNestedValue(theme, 'tables.body.padding', CELL_PADDING_PRESETS[value]);
        continue;
      }

      if ((flatKey === 'border_style' || flatKey === 'line_width') && BORDER_WIDTH_PRESETS[value]) {
        const widthValue = BORDER_WIDTH_PRESETS[value];
        setNestedValue(theme, 'borders.width.medium', widthValue);
        setNestedValue(theme, 'tables.header.borderBottom.width', widthValue);
        setNestedValue(theme, 'tables.row.borderBottom.width', widthValue);
        continue;
      }

      // Handle boolean strings
      if (value === 'true') value = true;
      if (value === 'false') value = false;

      // Handle numeric strings (except colors)
      if (typeof value === 'string' && !value.startsWith('#') && !isNaN(value) && value !== '') {
        value = Number(value);
      }

      // Handle logo size mapping
      if (flatKey === 'logo_size') {
        value = Number(value) || 80;
      }

      if (!nestedPath.startsWith('_')) {
        setNestedValue(theme, nestedPath, value);
      } else {
        theme[nestedPath] = value;
      }
    }
  }

  return theme;
}

/**
 * Sanitize user input to prevent injection
 */
function sanitizeValue(value, type) {
  if (value === null || value === undefined) return null;

  switch (type) {
    case 'color':
      if (typeof value !== 'string') return null;
      const sanitizedColor = value.replace(/[^#a-fA-F0-9]/g, '');
      return THEME_VALIDATION.colors.pattern.test(sanitizedColor) ? sanitizedColor : null;

    case 'number':
      const num = Number(value);
      return isNaN(num) ? null : num;

    case 'boolean':
      if (typeof value === 'boolean') return value;
      if (value === 'true') return true;
      if (value === 'false') return false;
      return null;

    case 'string':
      if (typeof value !== 'string') return String(value);
      // Remove potentially harmful characters for PDF text
      return value.replace(/[<>]/g, '').substring(0, 500);

    case 'enum':
      return typeof value === 'string' ? value.replace(/[^a-zA-Z0-9_-]/g, '') : null;

    default:
      return value;
  }
}

/**
 * Validate theme configuration
 */
export function validateTheme(theme) {
  const errors = [];

  // Validate colors
  const colorPaths = [
    'colors.primary',
    'colors.secondary',
    'colors.accent',
    'colors.text.primary',
    'colors.text.secondary',
    'colors.background.primary',
    'header.backgroundColor',
    'header.textColor',
    'footer.backgroundColor',
    'footer.textColor',
    'tables.header.backgroundColor',
    'tables.header.textColor',
    'sectionHeaders.backgroundColor',
    'sectionHeaders.textColor',
  ];

  for (const path of colorPaths) {
    const value = getNestedValue(theme, path);
    if (value && !THEME_VALIDATION.colors.pattern.test(value)) {
      errors.push({ path, message: THEME_VALIDATION.colors.message });
    }
  }

  // Validate font sizes
  const fontSizePaths = [
    'typography.fontSizes.title',
    'typography.fontSizes.heading1',
    'typography.fontSizes.body',
    'header.title.fontSize',
    'tables.header.fontSize',
  ];

  for (const path of fontSizePaths) {
    const value = getNestedValue(theme, path);
    if (value !== undefined && (value < THEME_VALIDATION.fontSize.min || value > THEME_VALIDATION.fontSize.max)) {
      errors.push({ path, message: THEME_VALIDATION.fontSize.message });
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Main class for resolving PDF styles from theme configuration
 */
export class PDFStyleResolver {
  constructor(theme = {}, pdfType = null) {
    this.rawTheme = theme;
    this.pdfType = pdfType;
    this.resolvedTheme = null;
    this.resolvedStyles = null;
  }

  /**
   * Get cache key for this configuration
   */
  getCacheKey() {
    return JSON.stringify({ theme: this.rawTheme, pdfType: this.pdfType });
  }

  /**
   * Check if cached styles are still valid
   */
  getCachedStyles() {
    const key = this.getCacheKey();
    const cached = styleCache.get(key);

    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return cached.styles;
    }

    return null;
  }

  /**
   * Cache resolved styles
   */
  setCachedStyles(styles) {
    const key = this.getCacheKey();
    styleCache.set(key, {
      styles,
      timestamp: Date.now(),
    });
  }

  /**
   * Resolve and merge theme with defaults and PDF type overrides
   */
  resolveTheme() {
    if (this.resolvedTheme) return this.resolvedTheme;

    // Check if rawTheme is flat settings format
    const isFlat = Object.keys(this.rawTheme).some((key) => FLAT_TO_NESTED_MAP[key]);

    let baseTheme;
    if (isFlat) {
      baseTheme = flatSettingsToTheme(this.rawTheme);
    } else {
      // Start with default theme
      baseTheme = deepMerge({}, DEFAULT_PDF_THEME);

      // Check if it's a predefined theme name
      if (typeof this.rawTheme === 'string' && PREDEFINED_THEMES[this.rawTheme]) {
        baseTheme = deepMerge(baseTheme, PREDEFINED_THEMES[this.rawTheme]);
      } else if (typeof this.rawTheme === 'object') {
        baseTheme = deepMerge(baseTheme, this.rawTheme);
      }
    }

    // Apply PDF type overrides
    if (this.pdfType && baseTheme.pdfTypeOverrides?.[this.pdfType]) {
      baseTheme = deepMerge(baseTheme, baseTheme.pdfTypeOverrides[this.pdfType]);
    }

    this.resolvedTheme = baseTheme;
    return this.resolvedTheme;
  }

  /**
   * Get resolved styles for jsPDF rendering
   */
  getStyles() {
    // Check cache first
    const cached = this.getCachedStyles();
    if (cached) {
      this.resolvedStyles = cached;
      return cached;
    }

    const theme = this.resolveTheme();

    // Build styles object
    const styles = {
      // Page configuration
      page: {
        size: theme.layout.pageSize,
        orientation: theme.layout.orientation,
        margins: theme.layout.margins,
        dimensions: this.getPageDimensions(),
        contentWidth: this.getContentWidth(),
      },

      // Typography
      fonts: {
        family: theme.typography.fontFamily.primary,
        fallback: theme.typography.fontFamily.fallback,
        sizes: theme.typography.fontSizes,
        weights: theme.typography.fontWeights,
        lineHeight: theme.typography.lineHeight,
      },

      // Colors as RGB arrays for jsPDF
      colors: {
        primary: hexToRgb(theme.colors.primary),
        secondary: hexToRgb(theme.colors.secondary),
        accent: hexToRgb(theme.colors.accent),
        text: {
          primary: hexToRgb(theme.colors.text.primary),
          secondary: hexToRgb(theme.colors.text.secondary),
          light: hexToRgb(theme.colors.text.light),
          inverse: hexToRgb(theme.colors.text.inverse),
        },
        background: {
          primary: hexToRgb(theme.colors.background.primary),
          secondary: hexToRgb(theme.colors.background.secondary),
          accent: hexToRgb(theme.colors.background.accent),
        },
        border: {
          light: hexToRgb(theme.colors.border.light),
          medium: hexToRgb(theme.colors.border.medium),
          dark: hexToRgb(theme.colors.border.dark),
        },
        status: {
          success: hexToRgb(theme.colors.status.success),
          warning: hexToRgb(theme.colors.status.warning),
          error: hexToRgb(theme.colors.status.error),
          info: hexToRgb(theme.colors.status.info),
        },
        // Hex values for CSS/HTML rendering
        hex: {
          primary: theme.colors.primary,
          secondary: theme.colors.secondary,
          accent: theme.colors.accent,
          text: theme.colors.text,
          background: theme.colors.background,
          border: theme.colors.border,
          status: theme.colors.status,
        },
      },

      // Header styles
      header: {
        enabled: theme.header.enabled,
        backgroundColor: hexToRgb(theme.header.backgroundColor),
        backgroundColorHex: theme.header.backgroundColor,
        textColor: hexToRgb(theme.header.textColor),
        textColorHex: theme.header.textColor,
        height: theme.header.height,
        padding: theme.header.padding,
        logo: {
          enabled: theme.header.logo.enabled,
          position: theme.header.logo.position,
          maxWidth: theme.header.logo.maxWidth,
          maxHeight: theme.header.logo.maxHeight,
          style: theme.header.logo.style,
          backgroundColor: hexToRgb(theme.header.logo.backgroundColor),
          backgroundColorHex: theme.header.logo.backgroundColor,
          backgroundEnabled: theme.header.logo.backgroundEnabled,
          borderRadius: theme.header.logo.borderRadius,
        },
        title: {
          enabled: theme.header.title.enabled,
          text: theme.header.title.text,
          fontSize: theme.header.title.fontSize,
          fontWeight: theme.header.title.fontWeight,
          position: theme.header.title.position,
        },
        subtitle: theme.header.subtitle,
        showGeneratedDate: theme.header.showGeneratedDate,
        dateFormat: theme.header.dateFormat,
        companyInfo: theme.header.companyInfo,
      },

      // Footer styles
      footer: {
        enabled: theme.footer.enabled,
        backgroundColor: hexToRgb(theme.footer.backgroundColor),
        backgroundColorHex: theme.footer.backgroundColor,
        textColor: hexToRgb(theme.footer.textColor),
        textColorHex: theme.footer.textColor,
        height: theme.footer.height,
        padding: theme.footer.padding,
        pageNumbers: theme.footer.pageNumbers,
        customText: theme.footer.customText,
        showPrintDate: theme.footer.showPrintDate,
        companyInfo: theme.footer.companyInfo,
        thankYouMessage: theme.footer.thankYouMessage,
      },

      // Table styles
      tables: {
        style: theme.tables.style,
        header: {
          backgroundColor: hexToRgb(theme.tables.header.backgroundColor),
          backgroundColorHex: theme.tables.header.backgroundColor,
          textColor: hexToRgb(theme.tables.header.textColor),
          textColorHex: theme.tables.header.textColor,
          fontSize: theme.tables.header.fontSize,
          fontWeight: theme.tables.header.fontWeight,
          textTransform: theme.tables.header.textTransform,
          padding: theme.tables.header.padding,
          borderBottom: {
            width: theme.tables.header.borderBottom.width,
            color: hexToRgb(theme.tables.header.borderBottom.color),
          },
        },
        body: {
          fontSize: theme.tables.body.fontSize,
          padding: theme.tables.body.padding,
          textColor: hexToRgb(theme.tables.body.textColor),
          textColorHex: theme.tables.body.textColor,
        },
        row: {
          borderBottom: {
            width: theme.tables.row.borderBottom.width,
            color: hexToRgb(theme.tables.row.borderBottom.color),
          },
          alternateBackground: hexToRgb(theme.tables.row.alternateBackground),
          alternateBackgroundHex: theme.tables.row.alternateBackground,
          hoverBackground: hexToRgb(theme.tables.row.hoverBackground),
        },
        footer: {
          backgroundColor: hexToRgb(theme.tables.footer.backgroundColor),
          fontWeight: theme.tables.footer.fontWeight,
          borderTop: {
            width: theme.tables.footer.borderTop.width,
            color: hexToRgb(theme.tables.footer.borderTop.color),
          },
        },
      },

      // Section header styles
      sectionHeaders: {
        style: theme.sectionHeaders.style,
        backgroundColor: hexToRgb(theme.sectionHeaders.backgroundColor),
        backgroundColorHex: theme.sectionHeaders.backgroundColor,
        textColor: hexToRgb(theme.sectionHeaders.textColor),
        textColorHex: theme.sectionHeaders.textColor,
        fontSize: theme.sectionHeaders.fontSize,
        fontWeight: theme.sectionHeaders.fontWeight,
        textTransform: theme.sectionHeaders.textTransform,
        padding: theme.sectionHeaders.padding,
        borderRadius: theme.sectionHeaders.borderRadius,
        marginBottom: theme.sectionHeaders.marginBottom,
      },

      // Border styles
      borders: {
        radius: theme.borders.radius,
        width: theme.borders.width,
        style: theme.borders.style,
      },

      // Miscellaneous
      misc: {
        watermark: {
          ...theme.misc.watermark,
          color: hexToRgb(theme.misc.watermark.color),
        },
        textDirection: theme.misc.textDirection,
        currency: theme.misc.currency,
        dateFormat: theme.misc.dateFormat,
        signature: {
          ...theme.misc.signature,
          lineColor: hexToRgb(theme.misc.signature.lineColor),
        },
      },

      // Layout spacing
      spacing: {
        section: theme.layout.sectionSpacing,
        content: theme.layout.contentPadding,
      },

      // Layout options
      layout: {
        compactLayout: theme.layout.compactLayout || false,
        titleAlignment: theme.layout.titleAlignment || 'center',
        sectionTitleAlignment: theme.layout.sectionTitleAlignment || 'center',
      },
    };

    // Cache the resolved styles
    this.setCachedStyles(styles);
    this.resolvedStyles = styles;

    return styles;
  }

  /**
   * Get page dimensions based on size and orientation
   */
  getPageDimensions() {
    const theme = this.resolveTheme();
    const base = PAGE_DIMENSIONS[theme.layout.pageSize] || PAGE_DIMENSIONS.A4;

    if (theme.layout.orientation === 'landscape') {
      return { width: base.height, height: base.width };
    }

    return base;
  }

  /**
   * Get content width (page width minus margins)
   */
  getContentWidth() {
    const dimensions = this.getPageDimensions();
    const theme = this.resolveTheme();
    return dimensions.width - theme.layout.margins.left - theme.layout.margins.right;
  }

  /**
   * Get content height (page height minus margins)
   */
  getContentHeight() {
    const dimensions = this.getPageDimensions();
    const theme = this.resolveTheme();
    return dimensions.height - theme.layout.margins.top - theme.layout.margins.bottom;
  }

  /**
   * Get style value by dot notation path
   */
  get(path, defaultValue = null) {
    const styles = this.getStyles();
    const value = getNestedValue(styles, path);
    return value !== undefined ? value : defaultValue;
  }

  /**
   * Generate CSS styles string for HTML-based PDF rendering
   */
  generateCSS() {
    const styles = this.getStyles();
    const s = styles;

    return `
      :root {
        --pdf-primary: ${s.colors.hex.primary};
        --pdf-secondary: ${s.colors.hex.secondary};
        --pdf-accent: ${s.colors.hex.accent};
        --pdf-text: ${s.colors.hex.text.primary};
        --pdf-text-muted: ${s.colors.hex.text.secondary};
        --pdf-bg: ${s.colors.hex.background.primary};
        --pdf-bg-alt: ${s.colors.hex.background.secondary};
        --pdf-border: ${s.colors.hex.border.light};
        --pdf-font-family: ${s.fonts.family}, ${s.fonts.fallback};
      }

      body {
        font-family: var(--pdf-font-family);
        font-size: ${s.fonts.sizes.body}pt;
        color: var(--pdf-text);
        background: var(--pdf-bg);
        line-height: ${s.fonts.lineHeight};
        margin: 0;
        padding: ${s.page.margins.top}px ${s.page.margins.right}px ${s.page.margins.bottom}px ${s.page.margins.left}px;
      }

      .pdf-header {
        background: ${s.header.backgroundColorHex};
        color: ${s.header.textColorHex};
        padding: ${s.header.padding.top}px ${s.header.padding.right}px ${s.header.padding.bottom}px ${s.header.padding.left}px;
        min-height: ${s.header.height}px;
      }

      .pdf-footer {
        background: ${s.footer.backgroundColorHex};
        color: ${s.footer.textColorHex};
        padding: ${s.footer.padding.top}px ${s.footer.padding.right}px ${s.footer.padding.bottom}px ${s.footer.padding.left}px;
        min-height: ${s.footer.height}px;
      }

      .pdf-section-header {
        background: ${s.sectionHeaders.backgroundColorHex};
        color: ${s.sectionHeaders.textColorHex};
        font-size: ${s.sectionHeaders.fontSize}pt;
        font-weight: ${s.sectionHeaders.fontWeight};
        text-transform: ${s.sectionHeaders.textTransform};
        padding: ${s.sectionHeaders.padding.top}px ${s.sectionHeaders.padding.right}px ${s.sectionHeaders.padding.bottom}px ${s.sectionHeaders.padding.left}px;
        border-radius: ${s.sectionHeaders.borderRadius}px;
        margin-bottom: ${s.sectionHeaders.marginBottom}px;
      }

      .pdf-table {
        width: 100%;
        border-collapse: collapse;
        font-size: ${s.tables.body.fontSize}pt;
      }

      .pdf-table th {
        background: ${s.tables.header.backgroundColorHex};
        color: ${s.tables.header.textColorHex};
        font-size: ${s.tables.header.fontSize}pt;
        font-weight: ${s.tables.header.fontWeight};
        text-transform: ${s.tables.header.textTransform};
        padding: ${s.tables.header.padding.top}px ${s.tables.header.padding.right}px ${s.tables.header.padding.bottom}px ${s.tables.header.padding.left}px;
        text-align: left;
        border-bottom: ${s.tables.header.borderBottom.width}px solid rgba(255,255,255,0.3);
      }

      .pdf-table td {
        padding: ${s.tables.body.padding.top}px ${s.tables.body.padding.right}px ${s.tables.body.padding.bottom}px ${s.tables.body.padding.left}px;
        color: ${s.tables.body.textColorHex};
        border-bottom: ${s.tables.row.borderBottom.width}px solid ${s.colors.hex.border.light};
      }

      .pdf-table tr:nth-child(even) {
        background: ${s.tables.row.alternateBackgroundHex};
      }

      .pdf-title {
        font-size: ${s.fonts.sizes.title}pt;
        font-weight: bold;
        color: var(--pdf-primary);
      }

      .pdf-heading {
        font-size: ${s.fonts.sizes.heading1}pt;
        font-weight: bold;
      }

      .pdf-logo {
        max-width: ${s.header.logo.maxWidth}px;
        max-height: ${s.header.logo.maxHeight}px;
        ${s.header.logo.style === 'circle' ? 'border-radius: 50%;' : ''}
        ${s.header.logo.style === 'rounded' ? `border-radius: ${s.header.logo.borderRadius}px;` : ''}
        ${s.header.logo.backgroundEnabled ? `background: ${s.header.logo.backgroundColorHex}; padding: 8px;` : ''}
        object-fit: contain;
      }

      .pdf-signature-line {
        border-top: 2px solid ${s.colors.hex.primary};
        width: ${s.misc.signature.lineWidth}px;
        margin-top: 30px;
        padding-top: 8px;
      }

      @media print {
        body { background: white !important; padding: 0 !important; }
        .pdf-no-print { display: none !important; }
      }
    `;
  }
}

/**
 * Factory function to create a style resolver
 */
export function createStyleResolver(themeOrSettings, pdfType = null) {
  return new PDFStyleResolver(themeOrSettings, pdfType);
}

/**
 * Clear the style cache
 */
export function clearStyleCache() {
  styleCache.clear();
}

/**
 * Export default resolver with default theme
 */
export const defaultResolver = new PDFStyleResolver(DEFAULT_PDF_THEME);
