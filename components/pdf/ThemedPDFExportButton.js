'use client';

/**
 * Themed PDF Export Button
 *
 * A reusable button component for exporting PDFs using the global theme system.
 * This component handles:
 * - Fetching PDF settings automatically
 * - Applying the theme to any PDF generator
 * - Loading states and error handling
 *
 * Usage:
 * <ThemedPDFExportButton
 *   generator={InvoicePDFGenerator}
 *   data={invoice}
 *   pdfType="invoice"
 *   filename="invoice-001.pdf"
 * />
 */

import { useState } from 'react';
import { FileDown, Loader2 } from 'lucide-react';
import { fetchPDFContext } from '@/lib/pdf';

export default function ThemedPDFExportButton({
  generator: GeneratorClass,
  data,
  pdfType = null,
  filename = 'document.pdf',
  onBeforeGenerate = null,
  onAfterGenerate = null,
  onError = null,
  className = '',
  iconClassName = 'w-4 h-4',
  showLabel = false,
  label = 'Export PDF',
  disabled = false,
}) {
  const [loading, setLoading] = useState(false);

  const handleExport = async () => {
    if (loading || disabled) return;

    try {
      setLoading(true);

      // Fetch PDF context (settings and company)
      const { settings, company } = await fetchPDFContext();

      // Allow pre-processing of data if needed
      let processedData = data;
      if (onBeforeGenerate) {
        processedData = await onBeforeGenerate(data, settings, company);
        if (processedData === false) {
          // Cancel generation if onBeforeGenerate returns false
          return;
        }
      }

      // Generate PDF
      const generator = new GeneratorClass(settings, company);

      if (typeof generator.generate === 'function') {
        generator.generate(processedData);
      } else {
        throw new Error('Generator must have a generate() method');
      }

      // Save PDF
      generator.save(filename);

      // Post-generation callback
      if (onAfterGenerate) {
        await onAfterGenerate(generator, processedData);
      }

    } catch (error) {
      console.error('Error generating PDF:', error);

      if (onError) {
        onError(error);
      } else {
        alert('Failed to generate PDF. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const defaultClassName = 'p-1.5 text-purple-600 hover:bg-purple-50 rounded transition-colors disabled:opacity-50 inline-flex items-center gap-2';

  return (
    <button
      onClick={handleExport}
      disabled={loading || disabled}
      className={className || defaultClassName}
      title={label}
    >
      {loading ? (
        <Loader2 className={`${iconClassName} animate-spin`} />
      ) : (
        <FileDown className={iconClassName} />
      )}
      {showLabel && <span>{loading ? 'Generating...' : label}</span>}
    </button>
  );
}

/**
 * HOC to create a specialized PDF export button
 */
export function createPDFExportButton(GeneratorClass, pdfType) {
  return function SpecializedPDFExportButton(props) {
    return (
      <ThemedPDFExportButton
        generator={GeneratorClass}
        pdfType={pdfType}
        {...props}
      />
    );
  };
}
