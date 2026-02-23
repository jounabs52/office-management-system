'use client';

import { useState, useEffect, useRef } from 'react';
import { X, Clock } from 'lucide-react';
import SearchableSelect from '@/components/SearchableSelect';
import { useSettings, getAttendanceRules } from '@/hooks/useSettings';

export default function EditAttendanceModal({ isOpen, onClose, onSuccess, attendance, employees }) {
  const { settings: attendanceSettings } = useSettings('attendance');
  const attendanceRules = getAttendanceRules(attendanceSettings || {});
  const [formData, setFormData] = useState({
    employee_id: '',
    date: '',
    check_in_time: '',
    break_start_time: '',
    break_end_time: '',
    check_out_time: '',
    arrival_status: '',
    status: 'present',
    remarks: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Refs for time inputs
  const checkInRef = useRef(null);
  const breakStartRef = useRef(null);
  const breakEndRef = useRef(null);
  const checkOutRef = useRef(null);

  // Extract time from datetime string in Pakistan timezone
  const extractTime = (dateTimeString) => {
    if (!dateTimeString) return '';
    const date = new Date(dateTimeString);
    // Format time in Pakistan timezone
    const timeString = date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Karachi'
    });
    return timeString;
  };

  useEffect(() => {
    if (attendance) {
      setFormData({
        employee_id: attendance.employee_id?.toString() || '',
        date: attendance.date || '',
        check_in_time: extractTime(attendance.check_in_time),
        break_start_time: extractTime(attendance.break_start_time),
        break_end_time: extractTime(attendance.break_end_time),
        check_out_time: extractTime(attendance.check_out_time),
        arrival_status: attendance.arrival_status || '',
        status: attendance.status || 'present',
        remarks: attendance.remarks || ''
      });
    }
  }, [attendance]);

  const statusOptions = [
    { value: 'present', label: 'Present' },
    { value: 'absent', label: 'Absent' },
    { value: 'leave', label: 'Leave' },
    { value: 'half_day', label: 'Half Day' }
  ];

  const arrivalOptions = [
    { value: '', label: 'Select arrival status' },
    { value: 'on_time', label: 'On Time' },
    { value: 'late', label: 'Late' }
  ];

  const employeeOptions = employees
    .filter(emp => emp.status === 'active')
    .map(emp => ({
      value: emp.id.toString(),
      label: `${emp.first_name} ${emp.last_name} (${emp.employee_id || 'N/A'})`
    }));

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setError('');
  };

  // Handle keyboard navigation for time inputs
  const handleTimeKeyDown = (e, currentRef) => {
    const timeInputs = [checkInRef, breakStartRef, breakEndRef, checkOutRef];
    const currentIndex = timeInputs.indexOf(currentRef);

    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      // Move to next input
      const nextIndex = currentIndex + 1;
      if (nextIndex < timeInputs.length && timeInputs[nextIndex].current) {
        timeInputs[nextIndex].current.focus();
      }
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      // Move to previous input
      const prevIndex = currentIndex - 1;
      if (prevIndex >= 0 && timeInputs[prevIndex].current) {
        timeInputs[prevIndex].current.focus();
      }
    }
  };

  // Convert time input to ISO datetime in Pakistan timezone
  const timeToDateTime = (date, time) => {
    if (!time) return null;
    // Create date in Pakistan timezone
    const dateTimeString = `${date}T${time}:00`;
    const localDate = new Date(dateTimeString);

    // Convert to ISO string for storage
    return localDate.toISOString();
  };

  const validateForm = () => {
    if (!formData.employee_id) {
      setError('Please select an employee');
      return false;
    }
    if (!formData.date) {
      setError('Date is required');
      return false;
    }
    if (formData.status === 'present' && !formData.check_in_time) {
      setError('Check-in time is required for present status');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`/api/attendance/${attendance.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          employee_id: formData.employee_id,
          date: formData.date,
          check_in_time: timeToDateTime(formData.date, formData.check_in_time),
          break_start_time: timeToDateTime(formData.date, formData.break_start_time),
          break_end_time: timeToDateTime(formData.date, formData.break_end_time),
          check_out_time: timeToDateTime(formData.date, formData.check_out_time),
          arrival_status: formData.arrival_status || null,
          status: formData.status,
          remarks: formData.remarks || null
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to update attendance record');
      }

      // Close immediately - no waiting for data refetch
      onClose();
      onSuccess();
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
      <div
        className="fixed inset-0 backdrop-blur-sm bg-white/30 flex items-end justify-end z-50"
        onClick={onClose}
      >
        <div
          className="bg-white w-full max-w-2xl h-full shadow-2xl flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="sticky top-0 bg-[#018790] text-white px-6 py-4 flex justify-between items-center z-10 flex-shrink-0">
            <h2 className="text-xl font-semibold">Edit Attendance</h2>
            <button
              onClick={onClose}
              className="text-white hover:text-gray-200 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
          <div className="p-6">
            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">
                {error}
              </div>
            )}

            <div className="space-y-4">
              {/* Employee */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Employee <span className="text-red-500">*</span>
                </label>
                <SearchableSelect
                  name="employee_id"
                  value={formData.employee_id}
                  onChange={handleChange}
                  options={employeeOptions}
                  placeholder="Select employee"
                />
              </div>

              {/* Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  name="date"
                  value={formData.date}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                  required
                />
              </div>

              {/* Status */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Status <span className="text-red-500">*</span>
                </label>
                <SearchableSelect
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  options={statusOptions}
                  placeholder="Select status"
                />
              </div>

              {/* Time fields - only show when status is present or half_day */}
              {(formData.status === 'present' || formData.status === 'half_day') && (
                <>
                  {/* Check-in Time */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Check-in Time <span className="text-red-500">*</span>
                    </label>
                    <input
                      ref={checkInRef}
                      type="time"
                      name="check_in_time"
                      value={formData.check_in_time}
                      onChange={handleChange}
                      onKeyDown={(e) => handleTimeKeyDown(e, checkInRef)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                      placeholder="Enter exact check-in time"
                    />
                  </div>

                  {/* Break Times */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Break Start
                      </label>
                      <input
                        ref={breakStartRef}
                        type="time"
                        name="break_start_time"
                        value={formData.break_start_time}
                        onChange={handleChange}
                        onKeyDown={(e) => handleTimeKeyDown(e, breakStartRef)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Break End
                      </label>
                      <input
                        ref={breakEndRef}
                        type="time"
                        name="break_end_time"
                        value={formData.break_end_time}
                        onChange={handleChange}
                        onKeyDown={(e) => handleTimeKeyDown(e, breakEndRef)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                      />
                    </div>
                  </div>

                  {/* Check-out Time */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Check-out Time
                    </label>
                    <input
                      ref={checkOutRef}
                      type="time"
                      name="check_out_time"
                      value={formData.check_out_time}
                      onChange={handleChange}
                      onKeyDown={(e) => handleTimeKeyDown(e, checkOutRef)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                      placeholder="Enter exact check-out time"
                    />
                  </div>

                  {/* Arrival Status */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Arrival Status
                    </label>
                    <SearchableSelect
                      name="arrival_status"
                      value={formData.arrival_status}
                      onChange={handleChange}
                      options={arrivalOptions}
                      placeholder="Select arrival status"
                    />
                  </div>
                </>
              )}

              {/* Remarks */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Remarks
                </label>
                <textarea
                  name="remarks"
                  value={formData.remarks}
                  onChange={handleChange}
                  rows="3"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent resize-none"
                  placeholder="Add any notes or comments..."
                />
              </div>
            </div>

            {/* Auto-calculation info */}
            {formData.check_in_time && formData.check_out_time && (
              <div className="mt-4 p-3 bg-[#E6F7F7] rounded-lg">
                <div className="flex items-center gap-2 text-sm text-[#018790]">
                  <Clock className="w-4 h-4" />
                  <span>Hours will be recalculated based on check-in/out times</span>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-3 mt-6 pt-6 border-t">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors font-medium"
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 bg-[#018790] text-white rounded-lg hover:bg-[#016970] transition-colors disabled:opacity-50 font-medium"
                disabled={loading}
              >
                {loading ? 'Saving...' : 'Update Attendance'}
              </button>
            </div>
          </div>
        </form>
      </div>
      </div>
    </>
  );
}
