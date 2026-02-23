'use client';

import { useState } from 'react';
import { FileDown } from 'lucide-react';
import { EmployeePDFGenerator, fetchPDFContext, generatePDFFilename } from '@/lib/pdf';

export default function ExportEmployeePdfButton({ employee }) {
  const [loading, setLoading] = useState(false);

  const handleExportPdf = async () => {
    try {
      setLoading(true);

      // Fetch PDF context (settings and company)
      const { settings, company } = await fetchPDFContext();

      // Generate PDF using the theme system
      const generator = new EmployeePDFGenerator(settings, company);
      generator.generate(employee);

      // Save PDF with generated filename
      const fileName = generatePDFFilename(
        'Employee',
        employee.employee_id,
        `${employee.first_name}_${employee.last_name}`
      );
      generator.save(fileName);

    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Failed to generate PDF. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleExportPdf}
      disabled={loading}
      className="p-1.5 text-purple-600 hover:bg-purple-50 rounded transition-colors disabled:opacity-50"
      title="Export PDF"
    >
      <FileDown className="w-4 h-4" />
    </button>
  );
}
