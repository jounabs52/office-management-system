'use client';

/**
 * usePDFTheme Hook
 *
 * A standalone hook for PDF theming that can be used without the context provider.
 * This is useful for components that need to fetch and use PDF settings independently.
 */

import { useState, useEffect, useMemo, useCallback } from 'react';
import { createStyleResolver, clearStyleCache } from '@/lib/pdf/resolver';
import { DEFAULT_PDF_SETTINGS } from '@/lib/pdf/context';

/**
 * Hook for fetching and using PDF theme settings
 *
 * @param {string} pdfType - Optional PDF type for type-specific overrides
 * @returns {object} PDF theme settings and utilities
 */
export function usePDFTheme(pdfType = null) {
  const [settings, setSettings] = useState(DEFAULT_PDF_SETTINGS);
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch settings on mount
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch settings and company in parallel
      const [settingsResponse, companyResponse] = await Promise.all([
        fetch('/api/settings?category=pdf_settings'),
        fetch('/api/company'),
      ]);

      // Handle settings
      if (settingsResponse.ok) {
        const settingsData = await settingsResponse.json();
        if (settingsData.settings && Object.keys(settingsData.settings).length > 0) {
          setSettings(prev => ({ ...DEFAULT_PDF_SETTINGS, ...settingsData.settings }));
        }
      }

      // Handle company
      if (companyResponse.ok) {
        const companyData = await companyResponse.json();
        setCompany(companyData.company);
      }
    } catch (err) {
      console.error('Error fetching PDF theme data:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Create style resolver
  const styleResolver = useMemo(() => {
    return createStyleResolver(settings, pdfType);
  }, [settings, pdfType]);

  // Get resolved styles
  const styles = useMemo(() => {
    return styleResolver.getStyles();
  }, [styleResolver]);

  // Update settings
  const updateSettings = useCallback(async (newSettings) => {
    const mergedSettings = { ...settings, ...newSettings };
    setSettings(mergedSettings);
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

  return {
    // Raw settings
    settings,

    // Resolved styles for jsPDF
    styles,

    // Style resolver instance
    resolver: styleResolver,

    // Company info
    company,

    // State
    loading,
    error,

    // Actions
    updateSettings,
    refetch: fetchData,

    // Utility functions
    getStyle: (path, defaultValue) => styleResolver.get(path, defaultValue),
    generateCSS: () => styleResolver.generateCSS(),
  };
}

/**
 * Hook for fetching PDF settings only (without resolver)
 * Lighter weight for forms and settings pages
 */
export function usePDFSettings() {
  const [settings, setSettings] = useState(DEFAULT_PDF_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchSettings();
  }, []);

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

  const saveSettings = async (newSettings) => {
    try {
      const mergedSettings = { ...settings, ...newSettings };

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

      setSettings(mergedSettings);
      clearStyleCache();

      return { success: true };
    } catch (err) {
      console.error('Error saving PDF settings:', err);
      return { success: false, error: err.message };
    }
  };

  return {
    settings,
    loading,
    error,
    setSettings,
    saveSettings,
    refetch: fetchSettings,
  };
}

export default usePDFTheme;
