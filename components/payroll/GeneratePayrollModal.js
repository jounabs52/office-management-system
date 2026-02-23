'use client';

import { useState, useEffect } from 'react';
import { X, Zap, Calendar, Building2, Users, AlertCircle, CheckCircle } from 'lucide-react';
import SearchableSelect from '@/components/SearchableSelect';

const MONTHS = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' }
];

export default function GeneratePayrollModal({ isOpen, onClose, onPayrollGenerated }) {
  const currentDate = new Date();
  const [formData, setFormData] = useState({
    month: currentDate.getMonth() + 1,
    year: currentDate.getFullYear(),
    department_id: ''
  });
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingDepartments, setLoadingDepartments] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  // Fetch departments when modal opens
  useEffect(() => {
    if (isOpen) {
      fetchDepartments();
      setFormData({
        month: currentDate.getMonth() + 1,
        year: currentDate.getFullYear(),
        department_id: ''
      });
      setError('');
      setResult(null);
    }
  }, [isOpen]);

  const fetchDepartments = async () => {
    setLoadingDepartments(true);
    try {
      const response = await fetch('/api/departments');
      const data = await response.json();
      if (response.ok) {
        setDepartments(data.departments || []);
      }
    } catch (error) {
      console.error('Error fetching departments:', error);
    } finally {
      setLoadingDepartments(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);
    setLoading(true);

    try {
      const response = await fetch('/api/payroll/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          month: parseInt(formData.month),
          year: parseInt(formData.year),
          department_id: formData.department_id || null
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate payroll');
      }

      setResult(data);

      // If payroll was generated successfully, notify parent
      if (data.generated > 0) {
        setTimeout(() => {
          onPayrollGenerated();
        }, 2000);
      }
    } catch (error) {
      console.error('Error generating payroll:', error);
      setError(error.message || 'Failed to generate payroll. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getMonthName = (monthNum) => {
    const month = MONTHS.find(m => m.value === parseInt(monthNum));
    return month ? month.label : monthNum;
  };

  // Generate year options
  const yearOptions = [];
  for (let i = 2020; i <= 2050; i++) {
    yearOptions.push({ value: i, label: i.toString() });
  }

  // Convert departments to options format
  const departmentOptions = [
    { value: '', label: 'All Departments' },
    ...departments.map(dept => ({ value: dept.id, label: dept.name }))
  ];

  // Convert months to options format
  const monthOptions = MONTHS.map(m => ({ value: m.value, label: m.label }));

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden flex items-center justify-center backdrop-blur-sm bg-white/30">
      <div className="absolute inset-0" onClick={onClose} />

      <div className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full mx-4">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#018790] to-[#016b73] px-6 py-5 rounded-t-2xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Generate Payroll</h2>
              <p className="text-sm text-white/80">Auto-generate from attendance</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Info Box */}
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
            <div className="flex gap-3">
              <AlertCircle className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-blue-700">
                <p className="font-medium mb-1">How it works:</p>
                <ul className="list-disc list-inside space-y-1 text-blue-600">
                  <li>Payroll will be generated for all active employees</li>
                  <li>Attendance data will be used to calculate overtime</li>
                  <li>Employee allowances and deductions will be applied</li>
                  <li>Existing payroll records will be skipped</li>
                </ul>
              </div>
            </div>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {result && (
            <div className={`mb-6 p-4 rounded-lg border ${result.generated > 0 ? 'bg-green-50 border-green-200' : 'bg-yellow-50 border-yellow-200'}`}>
              <div className="flex items-start gap-3">
                <CheckCircle className={`w-5 h-5 flex-shrink-0 mt-0.5 ${result.generated > 0 ? 'text-green-500' : 'text-yellow-500'}`} />
                <div>
                  <p className={`font-medium ${result.generated > 0 ? 'text-green-700' : 'text-yellow-700'}`}>
                    {result.message}
                  </p>
                  {result.skipped && result.skipped.length > 0 && (
                    <div className="mt-2">
                      <p className="text-sm text-neutral-600 mb-1">Skipped employees:</p>
                      <ul className="text-sm text-neutral-500 space-y-0.5">
                        {result.skipped.slice(0, 5).map((emp, idx) => (
                          <li key={idx}>• {emp.name}: {emp.reason}</li>
                        ))}
                        {result.skipped.length > 5 && (
                          <li className="text-neutral-400">... and {result.skipped.length - 5} more</li>
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {!result && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">
                    <Calendar className="w-4 h-4 inline mr-1" />
                    Month <span className="text-red-500">*</span>
                  </label>
                  <SearchableSelect
                    name="month"
                    value={formData.month}
                    onChange={handleInputChange}
                    options={monthOptions}
                    placeholder="Select month"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">
                    <Calendar className="w-4 h-4 inline mr-1" />
                    Year <span className="text-red-500">*</span>
                  </label>
                  <SearchableSelect
                    name="year"
                    value={formData.year}
                    onChange={handleInputChange}
                    options={yearOptions}
                    placeholder="Select year"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">
                  <Building2 className="w-4 h-4 inline mr-1" />
                  Department (Optional)
                </label>
                <SearchableSelect
                  name="department_id"
                  value={formData.department_id}
                  onChange={handleInputChange}
                  options={departmentOptions}
                  placeholder="Select department"
                />
                <p className="text-xs text-neutral-500 mt-1">
                  Leave empty to generate for all active employees
                </p>
              </div>

              {/* Summary */}
              <div className="bg-[#E6F7F7] rounded-xl p-4 mt-4">
                <h3 className="text-sm font-semibold text-neutral-900 mb-2">Generation Summary</h3>
                <div className="flex items-center gap-2 text-sm text-neutral-600">
                  <Users className="w-4 h-4" />
                  <span>
                    Generating payroll for <strong>{getMonthName(formData.month)} {formData.year}</strong>
                    {formData.department_id ? (
                      <> in <strong>{departments.find(d => d.id == formData.department_id)?.name || 'selected department'}</strong></>
                    ) : (
                      <> across <strong>all departments</strong></>
                    )}
                  </span>
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 pb-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2.5 text-sm font-medium text-neutral-700 bg-white border border-neutral-300 rounded-lg hover:bg-neutral-50 transition-colors"
          >
            {result ? 'Close' : 'Cancel'}
          </button>
          {!result && (
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="px-6 py-2.5 text-sm font-medium text-white bg-[#018790] rounded-lg hover:bg-[#016b73] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  Generate Payroll
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
