'use client';

import { useState, useEffect } from 'react';
import { BarChart3, Save, X } from 'lucide-react';

export default function ReportSettings() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    default_report_format: 'pdf',
    enable_report_scheduling: true,
    report_email_recipients: '',
    include_company_logo: true,
    include_watermark: false,
    watermark_text: 'CONFIDENTIAL',
    default_date_range: '30',
    auto_generate_monthly_reports: false,
    enabled_report_types: [
      'income_expense',
      'attendance',
      'payroll',
      'project_summary'
    ]
  });

  const reportTypes = [
    { value: 'income_expense', label: 'Income & Expense Reports' },
    { value: 'attendance', label: 'Attendance Reports' },
    { value: 'payroll', label: 'Payroll Reports' },
    { value: 'project_summary', label: 'Project Summary Reports' },
    { value: 'employee_performance', label: 'Employee Performance' },
    { value: 'tax_summary', label: 'Tax Summary' },
    { value: 'cash_flow', label: 'Cash Flow Reports' }
  ];

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await fetch('/api/settings?category=reports');
      if (response.ok) {
        const data = await response.json();
        if (data.settings && Object.keys(data.settings).length > 0) {
          setFormData(prev => ({
            ...prev,
            ...data.settings
          }));
        }
      }
    } catch (err) {
      console.error('Error fetching report settings:', err);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleReportTypeToggle = (type) => {
    setFormData(prev => ({
      ...prev,
      enabled_report_types: prev.enabled_report_types.includes(type)
        ? prev.enabled_report_types.filter(t => t !== type)
        : [...prev.enabled_report_types, type]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          category: 'reports',
          settings: formData
        })
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess('Report settings updated successfully!');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(data.error || 'Failed to update settings');
      }
    } catch (err) {
      setError('Failed to update settings');
      console.error('Error updating report settings:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6">
      <div className="bg-white rounded-xl border border-neutral-200 p-6">
        <div className="flex items-center gap-3 mb-6 pb-6 border-b border-neutral-200">
          <div className="w-10 h-10 bg-[#E6F7F7] rounded-lg flex items-center justify-center">
            <BarChart3 className="w-5 h-5 text-[#018790]" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-neutral-900">Reports Settings</h2>
            <p className="text-sm text-neutral-500">Reporting configurations and formats</p>
          </div>
        </div>

        {success && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg flex items-center justify-between">
            <span className="text-sm">{success}</span>
            <button onClick={() => setSuccess('')}><X className="w-4 h-4" /></button>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center justify-between">
            <span className="text-sm">{error}</span>
            <button onClick={() => setError('')}><X className="w-4 h-4" /></button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Report Format */}
          <div>
            <h3 className="text-sm font-semibold text-neutral-900 mb-4">Report Generation</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Default Report Format</label>
                <select
                  name="default_report_format"
                  value={formData.default_report_format}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                >
                  <option value="pdf">PDF</option>
                  <option value="excel">Excel (XLSX)</option>
                  <option value="csv">CSV</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Default Date Range (Days)</label>
                <input
                  type="number"
                  name="default_date_range"
                  value={formData.default_date_range}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                  min="1"
                  placeholder="30"
                />
              </div>
            </div>
          </div>

          {/* Report Types */}
          <div className="pt-6 border-t border-neutral-200">
            <h3 className="text-sm font-semibold text-neutral-900 mb-3">Enabled Report Types</h3>
            <div className="grid grid-cols-2 gap-3">
              {reportTypes.map(type => (
                <label key={type.value} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.enabled_report_types.includes(type.value)}
                    onChange={() => handleReportTypeToggle(type.value)}
                    className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                  />
                  <span className="text-sm text-neutral-700">{type.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Report Appearance */}
          <div className="pt-6 border-t border-neutral-200">
            <h3 className="text-sm font-semibold text-neutral-900 mb-3">Report Appearance</h3>
            <div className="space-y-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="include_company_logo"
                  checked={formData.include_company_logo}
                  onChange={handleChange}
                  className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                />
                <span className="text-sm text-neutral-700">Include company logo in reports</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="include_watermark"
                  checked={formData.include_watermark}
                  onChange={handleChange}
                  className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                />
                <span className="text-sm text-neutral-700">Include watermark on reports</span>
              </label>

              {formData.include_watermark && (
                <div className="ml-6">
                  <label className="block text-sm font-medium text-neutral-700 mb-2">Watermark Text</label>
                  <input
                    type="text"
                    name="watermark_text"
                    value={formData.watermark_text}
                    onChange={handleChange}
                    className="w-full max-w-xs px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                    placeholder="CONFIDENTIAL"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Scheduling */}
          <div className="pt-6 border-t border-neutral-200">
            <h3 className="text-sm font-semibold text-neutral-900 mb-3">Report Scheduling</h3>
            <div className="space-y-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="enable_report_scheduling"
                  checked={formData.enable_report_scheduling}
                  onChange={handleChange}
                  className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                />
                <span className="text-sm text-neutral-700">Enable scheduled report generation</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="auto_generate_monthly_reports"
                  checked={formData.auto_generate_monthly_reports}
                  onChange={handleChange}
                  className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                />
                <span className="text-sm text-neutral-700">Auto-generate monthly summary reports</span>
              </label>

              {formData.enable_report_scheduling && (
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">Email Recipients</label>
                  <input
                    type="text"
                    name="report_email_recipients"
                    value={formData.report_email_recipients}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                    placeholder="email1@example.com, email2@example.com"
                  />
                  <p className="text-xs text-neutral-500 mt-1">Comma-separated email addresses</p>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end pt-6 border-t border-neutral-200">
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-[#018790] text-white rounded-lg hover:bg-[#016b73] transition-colors disabled:opacity-50 inline-flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
