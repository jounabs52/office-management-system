'use client';

import { useState, useEffect } from 'react';
import { Users, Save, X } from 'lucide-react';

export default function EmployeeHRSettings() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    employee_id_format: 'EMP-####',
    employee_id_start: '1',
    default_employment_status: 'probation',
    probation_period_days: '90',
    allowed_id_types: ['cnic', 'passport', 'driving_license'],
    allowed_document_types: ['certificate', 'degree', 'contract', 'resume', 'other'],
    require_documents: false,
    auto_generate_employee_id: true
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await fetch('/api/settings?category=employee_hr');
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
      console.error('Error fetching employee HR settings:', err);
    }
  };

  const employmentStatuses = ['active', 'inactive', 'probation', 'on_leave', 'terminated'];
  const idTypes = ['cnic', 'passport', 'driving_license'];
  const documentTypes = ['certificate', 'degree', 'contract', 'resume', 'experience_letter', 'other'];

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleCheckboxGroup = (name, value) => {
    setFormData(prev => ({
      ...prev,
      [name]: prev[name].includes(value)
        ? prev[name].filter(item => item !== value)
        : [...prev[name], value]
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
          category: 'employee_hr',
          settings: formData
        })
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess('Employee & HR settings updated successfully!');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(data.error || 'Failed to update settings');
      }
    } catch (err) {
      setError('Failed to update settings');
      console.error('Error updating employee HR settings:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6">
      <div className="bg-white rounded-xl border border-neutral-200 p-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6 pb-6 border-b border-neutral-200">
          <div className="w-10 h-10 bg-[#E6F7F7] rounded-lg flex items-center justify-center">
            <Users className="w-5 h-5 text-[#018790]" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-neutral-900">Employee & HR Settings</h2>
            <p className="text-sm text-neutral-500">Configure employee-related master data and HR workflows</p>
          </div>
        </div>

      {/* Messages */}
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
        {/* Employee ID Settings */}
        <div>
          <h3 className="text-sm font-semibold text-neutral-900 mb-4">Employee ID Configuration</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">ID Format</label>
              <input
                type="text"
                name="employee_id_format"
                value={formData.employee_id_format}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                placeholder="EMP-####"
              />
              <p className="text-xs text-neutral-500 mt-1">Use # for numbers (e.g., EMP-#### → EMP-0001)</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">Starting Number</label>
              <input
                type="number"
                name="employee_id_start"
                value={formData.employee_id_start}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                min="1"
              />
            </div>

            <div className="col-span-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="auto_generate_employee_id"
                  checked={formData.auto_generate_employee_id}
                  onChange={handleChange}
                  className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                />
                <span className="text-sm text-neutral-700">Auto-generate Employee IDs</span>
              </label>
            </div>
          </div>
        </div>

        {/* Employment Settings */}
        <div className="pt-6 border-t border-neutral-200">
          <h3 className="text-sm font-semibold text-neutral-900 mb-4">Employment Settings</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">Default Employment Status</label>
              <select
                name="default_employment_status"
                value={formData.default_employment_status}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent capitalize"
              >
                {employmentStatuses.map(status => (
                  <option key={status} value={status} className="capitalize">
                    {status.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">Probation Period (Days)</label>
              <input
                type="number"
                name="probation_period_days"
                value={formData.probation_period_days}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                min="0"
              />
            </div>
          </div>
        </div>

        {/* Allowed ID Types */}
        <div className="pt-6 border-t border-neutral-200">
          <h3 className="text-sm font-semibold text-neutral-900 mb-3">Allowed ID Types</h3>
          <div className="space-y-2">
            {idTypes.map(type => (
              <label key={type} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.allowed_id_types.includes(type)}
                  onChange={() => handleCheckboxGroup('allowed_id_types', type)}
                  className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                />
                <span className="text-sm text-neutral-700 capitalize">{type.replace('_', ' ')}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Allowed Document Types */}
        <div className="pt-6 border-t border-neutral-200">
          <h3 className="text-sm font-semibold text-neutral-900 mb-3">Allowed Document Types</h3>
          <div className="grid grid-cols-2 gap-2">
            {documentTypes.map(type => (
              <label key={type} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.allowed_document_types.includes(type)}
                  onChange={() => handleCheckboxGroup('allowed_document_types', type)}
                  className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                />
                <span className="text-sm text-neutral-700 capitalize">{type.replace('_', ' ')}</span>
              </label>
            ))}
          </div>

          <label className="flex items-center gap-2 cursor-pointer mt-4">
            <input
              type="checkbox"
              name="require_documents"
              checked={formData.require_documents}
              onChange={handleChange}
              className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
            />
            <span className="text-sm text-neutral-700">Require at least one document during employee creation</span>
          </label>
        </div>

        {/* Submit */}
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
