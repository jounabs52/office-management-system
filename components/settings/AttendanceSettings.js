'use client';

import { useState, useEffect } from 'react';
import { Clock, Save, X } from 'lucide-react';

export default function AttendanceSettings() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    office_start_time: '09:00',
    office_end_time: '18:00',
    break_duration_minutes: '60',
    grace_period_minutes: '15',
    late_threshold_minutes: '30',
    very_late_threshold_minutes: '60',
    half_day_hours: '4',
    full_day_hours: '8',
    overtime_start_after_hours: '8',
    overtime_rate_multiplier: '1.5',
    auto_mark_absent: true,
    absent_mark_time: '12:00',
    allow_manual_attendance: true,
    require_checkout: true
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await fetch('/api/settings?category=attendance');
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
      console.error('Error fetching attendance settings:', err);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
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
          category: 'attendance',
          settings: formData
        })
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess('Attendance settings updated successfully!');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(data.error || 'Failed to update settings');
      }
    } catch (err) {
      setError('Failed to update settings');
      console.error('Error updating attendance settings:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6">
      <div className="bg-white rounded-xl border border-neutral-200 p-6">
        <div className="flex items-center gap-3 mb-6 pb-6 border-b border-neutral-200">
          <div className="w-10 h-10 bg-[#E6F7F7] rounded-lg flex items-center justify-center">
            <Clock className="w-5 h-5 text-[#018790]" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-neutral-900">Attendance Rules</h2>
            <p className="text-sm text-neutral-500">Configure attendance policies and working hours</p>
          </div>
        </div>

      {success && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg flex items-center justify-between">
          <span className="text-sm">{success}</span>
          <button onClick={() => setSuccess('')}><X className="w-4 h-4" /></button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Office Hours */}
        <div>
          <h3 className="text-sm font-semibold text-neutral-900 mb-4">Office Hours</h3>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">Start Time</label>
              <input
                type="time"
                name="office_start_time"
                value={formData.office_start_time}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">End Time</label>
              <input
                type="time"
                name="office_end_time"
                value={formData.office_end_time}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">Break Duration (mins)</label>
              <input
                type="number"
                name="break_duration_minutes"
                value={formData.break_duration_minutes}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                min="0"
              />
            </div>
          </div>
        </div>

        {/* Arrival Rules */}
        <div className="pt-6 border-t border-neutral-200">
          <h3 className="text-sm font-semibold text-neutral-900 mb-4">Arrival Status Rules</h3>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">Grace Period (mins)</label>
              <input
                type="number"
                name="grace_period_minutes"
                value={formData.grace_period_minutes}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                min="0"
              />
              <p className="text-xs text-neutral-500 mt-1">Marked as "On Time"</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">Late Threshold (mins)</label>
              <input
                type="number"
                name="late_threshold_minutes"
                value={formData.late_threshold_minutes}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                min="0"
              />
              <p className="text-xs text-neutral-500 mt-1">Marked as "Late"</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">Very Late (mins)</label>
              <input
                type="number"
                name="very_late_threshold_minutes"
                value={formData.very_late_threshold_minutes}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                min="0"
              />
              <p className="text-xs text-neutral-500 mt-1">Marked as "Very Late"</p>
            </div>
          </div>
        </div>

        {/* Working Hours */}
        <div className="pt-6 border-t border-neutral-200">
          <h3 className="text-sm font-semibold text-neutral-900 mb-4">Working Hours Configuration</h3>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">Half Day Hours</label>
              <input
                type="number"
                name="half_day_hours"
                value={formData.half_day_hours}
                onChange={handleChange}
                step="0.5"
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">Full Day Hours</label>
              <input
                type="number"
                name="full_day_hours"
                value={formData.full_day_hours}
                onChange={handleChange}
                step="0.5"
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">OT Start After (hrs)</label>
              <input
                type="number"
                name="overtime_start_after_hours"
                value={formData.overtime_start_after_hours}
                onChange={handleChange}
                step="0.5"
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Overtime */}
        <div className="pt-6 border-t border-neutral-200">
          <h3 className="text-sm font-semibold text-neutral-900 mb-4">Overtime Calculation</h3>
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-2">Overtime Rate Multiplier</label>
            <input
              type="number"
              name="overtime_rate_multiplier"
              value={formData.overtime_rate_multiplier}
              onChange={handleChange}
              step="0.1"
              className="w-full max-w-xs px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
            />
            <p className="text-xs text-neutral-500 mt-1">1.0 = normal rate, 1.5 = 1.5x normal rate</p>
          </div>
        </div>

        {/* Additional Rules */}
        <div className="pt-6 border-t border-neutral-200">
          <h3 className="text-sm font-semibold text-neutral-900 mb-3">Additional Rules</h3>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                name="auto_mark_absent"
                checked={formData.auto_mark_absent}
                onChange={handleChange}
                className="mt-1 w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
              />
              <div className="flex-1">
                <label className="text-sm font-medium text-neutral-700">Auto-mark Absent</label>
                <p className="text-xs text-neutral-500">Automatically mark employees absent if no check-in by specified time</p>
                {formData.auto_mark_absent && (
                  <input
                    type="time"
                    name="absent_mark_time"
                    value={formData.absent_mark_time}
                    onChange={handleChange}
                    className="mt-2 px-3 py-1.5 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent text-sm"
                  />
                )}
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                name="allow_manual_attendance"
                checked={formData.allow_manual_attendance}
                onChange={handleChange}
                className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
              />
              <span className="text-sm text-neutral-700">Allow manual attendance marking by HR/Admin</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                name="require_checkout"
                checked={formData.require_checkout}
                onChange={handleChange}
                className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
              />
              <span className="text-sm text-neutral-700">Require check-out time (affects hour calculation)</span>
            </label>
          </div>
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
