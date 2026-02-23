'use client';

import { useState, useEffect } from 'react';
import { Shield, Save, X } from 'lucide-react';

export default function SystemSecuritySettings() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    session_timeout_minutes: '60',
    password_expiry_days: '90',
    require_password_change_on_first_login: true,
    enable_two_factor_authentication: false,
    max_login_attempts: '5',
    lockout_duration_minutes: '30',
    enable_audit_logging: true,
    auto_backup_enabled: true,
    backup_frequency: 'daily',
    data_retention_days: '365',
    enable_email_notifications: true,
    enable_sms_notifications: false
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await fetch('/api/settings?category=system_security');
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
      console.error('Error fetching system/security settings:', err);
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
          category: 'system_security',
          settings: formData
        })
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess('System & Security settings updated successfully!');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(data.error || 'Failed to update settings');
      }
    } catch (err) {
      setError('Failed to update settings');
      console.error('Error updating system/security settings:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6">
      <div className="bg-white rounded-xl border border-neutral-200 p-6">
        <div className="flex items-center gap-3 mb-6 pb-6 border-b border-neutral-200">
          <div className="w-10 h-10 bg-[#E6F7F7] rounded-lg flex items-center justify-center">
            <Shield className="w-5 h-5 text-[#018790]" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-neutral-900">System & Security</h2>
            <p className="text-sm text-neutral-500">Access control and system integrity</p>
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
          {/* Session & Authentication */}
          <div>
            <h3 className="text-sm font-semibold text-neutral-900 mb-4">Session & Authentication</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Session Timeout (Minutes)</label>
                <input
                  type="number"
                  name="session_timeout_minutes"
                  value={formData.session_timeout_minutes}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                  min="5"
                  placeholder="60"
                />
                <p className="text-xs text-neutral-500 mt-1">Auto-logout after inactivity</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Password Expiry (Days)</label>
                <input
                  type="number"
                  name="password_expiry_days"
                  value={formData.password_expiry_days}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                  min="0"
                  placeholder="90"
                />
                <p className="text-xs text-neutral-500 mt-1">0 = Never expires</p>
              </div>

              <div className="col-span-2 space-y-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    name="require_password_change_on_first_login"
                    checked={formData.require_password_change_on_first_login}
                    onChange={handleChange}
                    className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                  />
                  <span className="text-sm text-neutral-700">Require password change on first login</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    name="enable_two_factor_authentication"
                    checked={formData.enable_two_factor_authentication}
                    onChange={handleChange}
                    className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                  />
                  <span className="text-sm text-neutral-700">Enable two-factor authentication (2FA)</span>
                </label>
              </div>
            </div>
          </div>

          {/* Login Security */}
          <div className="pt-6 border-t border-neutral-200">
            <h3 className="text-sm font-semibold text-neutral-900 mb-4">Login Security</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Max Login Attempts</label>
                <input
                  type="number"
                  name="max_login_attempts"
                  value={formData.max_login_attempts}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                  min="1"
                  placeholder="5"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Lockout Duration (Minutes)</label>
                <input
                  type="number"
                  name="lockout_duration_minutes"
                  value={formData.lockout_duration_minutes}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                  min="1"
                  placeholder="30"
                />
              </div>
            </div>
          </div>

          {/* System Logging */}
          <div className="pt-6 border-t border-neutral-200">
            <h3 className="text-sm font-semibold text-neutral-900 mb-4">System Logging & Data</h3>
            <div className="space-y-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="enable_audit_logging"
                  checked={formData.enable_audit_logging}
                  onChange={handleChange}
                  className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                />
                <span className="text-sm text-neutral-700">Enable audit logging (track all user actions)</span>
              </label>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Data Retention Period (Days)</label>
                <input
                  type="number"
                  name="data_retention_days"
                  value={formData.data_retention_days}
                  onChange={handleChange}
                  className="w-full max-w-xs px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                  min="30"
                  placeholder="365"
                />
                <p className="text-xs text-neutral-500 mt-1">How long to keep audit logs and old records</p>
              </div>
            </div>
          </div>

          {/* Backup Settings */}
          <div className="pt-6 border-t border-neutral-200">
            <h3 className="text-sm font-semibold text-neutral-900 mb-4">Backup Settings</h3>
            <div className="space-y-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="auto_backup_enabled"
                  checked={formData.auto_backup_enabled}
                  onChange={handleChange}
                  className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                />
                <span className="text-sm text-neutral-700">Enable automatic backups</span>
              </label>

              {formData.auto_backup_enabled && (
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">Backup Frequency</label>
                  <select
                    name="backup_frequency"
                    value={formData.backup_frequency}
                    onChange={handleChange}
                    className="w-full max-w-xs px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                  >
                    <option value="hourly">Hourly</option>
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Notifications */}
          <div className="pt-6 border-t border-neutral-200">
            <h3 className="text-sm font-semibold text-neutral-900 mb-4">System Notifications</h3>
            <div className="space-y-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="enable_email_notifications"
                  checked={formData.enable_email_notifications}
                  onChange={handleChange}
                  className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                />
                <span className="text-sm text-neutral-700">Enable email notifications</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="enable_sms_notifications"
                  checked={formData.enable_sms_notifications}
                  onChange={handleChange}
                  className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                />
                <span className="text-sm text-neutral-700">Enable SMS notifications</span>
              </label>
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
