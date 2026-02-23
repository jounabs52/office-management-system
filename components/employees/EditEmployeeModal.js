'use client';

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import SearchableSelect from '@/components/SearchableSelect';
import AddItemModal from '@/components/AddItemModal';
import { useSettings, getAllowedIdTypes } from '@/hooks/useSettings';

export default function EditEmployeeModal({ isOpen, onClose, onSuccess, employee, departments: initialDepartments, designations: initialDesignations }) {
  // Fetch employee HR settings
  const { settings: employeeSettings } = useSettings('employee_hr');

  // Local state for departments and designations (to update when new ones are added)
  const [departments, setDepartments] = useState(initialDepartments || []);
  const [designations, setDesignations] = useState(initialDesignations || []);

  // Modal states for adding department/designation
  const [showAddDepartmentModal, setShowAddDepartmentModal] = useState(false);
  const [showAddDesignationModal, setShowAddDesignationModal] = useState(false);

  // Update local state when props change
  useEffect(() => {
    setDepartments(initialDepartments || []);
  }, [initialDepartments]);

  useEffect(() => {
    setDesignations(initialDesignations || []);
  }, [initialDesignations]);

  const [formData, setFormData] = useState({
    employee_id: '',
    title: '',
    first_name: '',
    last_name: '',
    gender: '',
    date_of_birth: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    country: '',
    department_id: '',
    designation_id: '',
    date_of_joining: '',
    base_salary: '',
    id_type: '',
    id_number: '',
    status: 'active',
    remarks: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const titles = [
    { value: 'Mr', label: 'Mr.' },
    { value: 'Mrs', label: 'Mrs.' },
    { value: 'Ms', label: 'Ms.' },
    { value: 'Dr', label: 'Dr.' }
  ];

  const genders = [
    { value: 'male', label: 'Male' },
    { value: 'female', label: 'Female' },
    { value: 'other', label: 'Other' }
  ];

  // Get allowed ID types from settings
  const idTypes = getAllowedIdTypes(employeeSettings);

  const statuses = [
    { value: 'active', label: 'Active' },
    { value: 'inactive', label: 'Inactive' },
    { value: 'on_leave', label: 'On Leave' },
    { value: 'probation', label: 'Probation' },
    { value: 'terminated', label: 'Terminated' }
  ];

  const departmentOptions = departments.map(dept => ({ value: dept.id.toString(), label: dept.name }));
  const designationOptions = designations.map(desig => ({ value: desig.id.toString(), label: desig.name }));

  // Handler for when a new department is added
  const handleDepartmentAdded = (newDepartment) => {
    setDepartments(prev => [...prev, newDepartment]);
    setFormData(prev => ({ ...prev, department_id: newDepartment.id.toString() }));
  };

  // Handler for when a new designation is added
  const handleDesignationAdded = (newDesignation) => {
    setDesignations(prev => [...prev, newDesignation]);
    setFormData(prev => ({ ...prev, designation_id: newDesignation.id.toString() }));
  };

  useEffect(() => {
    if (employee && isOpen) {
      setFormData({
        employee_id: employee.employee_id || '',
        title: employee.title || '',
        first_name: employee.first_name || '',
        last_name: employee.last_name || '',
        gender: employee.gender || '',
        date_of_birth: employee.date_of_birth || '',
        phone: employee.phone || '',
        email: employee.email || '',
        address: employee.address || '',
        city: employee.city || '',
        country: employee.country || '',
        department_id: employee.department_id?.toString() || '',
        designation_id: employee.designation_id?.toString() || '',
        date_of_joining: employee.date_of_joining || '',
        base_salary: employee.base_salary || '',
        id_type: employee.id_type || '',
        id_number: employee.id_number || '',
        status: employee.status || 'active',
        remarks: employee.remarks || ''
      });
      setError('');
    }
  }, [employee, isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setError('');
  };

  const validateForm = () => {
    if (!formData.first_name.trim()) {
      setError('First name is required');
      return false;
    }
    if (!formData.last_name.trim()) {
      setError('Last name is required');
      return false;
    }
    return true;
  };

  // Helper function to safely convert to integer or null
  const toIntOrNull = (value) => {
    if (!value || value === '' || value === 'undefined' || value === undefined || value === null) {
      return null;
    }
    const parsed = parseInt(value);
    return isNaN(parsed) ? null : parsed;
  };

  // Helper function to safely convert to float or default
  const toFloatOrDefault = (value, defaultValue = 0) => {
    if (!value || value === '' || value === 'undefined' || value === undefined || value === null) {
      return defaultValue;
    }
    const parsed = parseFloat(value);
    return isNaN(parsed) ? defaultValue : parsed;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`/api/employees/${employee.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          employee_id: formData.employee_id || null,
          title: formData.title || null,
          first_name: formData.first_name,
          last_name: formData.last_name,
          gender: formData.gender || null,
          date_of_birth: formData.date_of_birth || null,
          phone: formData.phone || null,
          email: formData.email || null,
          address: formData.address || null,
          city: formData.city || null,
          country: formData.country || null,
          department_id: toIntOrNull(formData.department_id),
          designation_id: toIntOrNull(formData.designation_id),
          date_of_joining: formData.date_of_joining || null,
          base_salary: toFloatOrDefault(formData.base_salary, 0),
          id_type: formData.id_type || null,
          id_number: formData.id_number || null,
          status: formData.status || 'active',
          remarks: formData.remarks || null,
          allowances: employee.allowances || {},
          deductions: employee.deductions || {}
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to update employee');
      }

      // Close immediately - no waiting for data refetch
      onClose();
      onSuccess();
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  if (!isOpen || !employee) return null;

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
          {/* Header - Fixed */}
          <div className="sticky top-0 bg-[#018790] text-white px-6 py-4 flex justify-between items-center z-10 flex-shrink-0">
            <h2 className="text-xl font-semibold">Edit Employee</h2>
            <button
              onClick={onClose}
              className="text-white hover:text-gray-200 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form - Scrollable */}
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
          <div className="p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Employee ID */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Employee ID
              </label>
              <input
                type="text"
                name="employee_id"
                value={formData.employee_id}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent bg-gray-50"
                disabled
              />
            </div>

            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Title
              </label>
              <SearchableSelect
                name="title"
                value={formData.title}
                onChange={handleChange}
                options={titles}
                placeholder="Select title"
              />
            </div>

            {/* First Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                First Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="first_name"
                value={formData.first_name}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                placeholder="Enter first name"
                required
              />
            </div>

            {/* Last Name */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Last Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="last_name"
                value={formData.last_name}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                placeholder="Enter last name"
                required
              />
            </div>

            {/* Gender */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Gender
              </label>
              <SearchableSelect
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                options={genders}
                placeholder="Select gender"
              />
            </div>

            {/* Date of Birth */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Date of Birth
              </label>
              <input
                type="date"
                name="date_of_birth"
                value={formData.date_of_birth}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
              />
            </div>

            {/* Phone */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phone
              </label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                placeholder="Enter phone number"
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                placeholder="Enter email"
              />
            </div>

            {/* Address */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Address
              </label>
              <textarea
                name="address"
                value={formData.address}
                onChange={handleChange}
                rows="2"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent resize-none"
                placeholder="Enter address"
              />
            </div>

            {/* City */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                City
              </label>
              <input
                type="text"
                name="city"
                value={formData.city}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                placeholder="Enter city"
              />
            </div>

            {/* Country */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Country
              </label>
              <input
                type="text"
                name="country"
                value={formData.country}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                placeholder="Enter country"
              />
            </div>

            {/* Department */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Department
              </label>
              <SearchableSelect
                name="department_id"
                value={formData.department_id}
                onChange={handleChange}
                options={departmentOptions}
                placeholder="Select department"
                showAddButton={true}
                addButtonLabel="Add Department"
                onAddClick={() => setShowAddDepartmentModal(true)}
              />
            </div>

            {/* Designation */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Designation
              </label>
              <SearchableSelect
                name="designation_id"
                value={formData.designation_id}
                onChange={handleChange}
                options={designationOptions}
                placeholder="Select designation"
                showAddButton={true}
                addButtonLabel="Add Designation"
                onAddClick={() => setShowAddDesignationModal(true)}
              />
            </div>

            {/* Date of Joining */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Date of Joining
              </label>
              <input
                type="date"
                name="date_of_joining"
                value={formData.date_of_joining}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
              />
            </div>

            {/* Base Salary */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Base Salary (PKR)
              </label>
              <input
                type="number"
                name="base_salary"
                value={formData.base_salary}
                onChange={handleChange}
                step="0.01"
                min="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                placeholder="0.00"
              />
            </div>

            {/* ID Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                ID Type
              </label>
              <SearchableSelect
                name="id_type"
                value={formData.id_type}
                onChange={handleChange}
                options={idTypes}
                placeholder="Select ID type"
              />
            </div>

            {/* ID Number */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                ID Number
              </label>
              <input
                type="text"
                name="id_number"
                value={formData.id_number}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                placeholder="Enter ID number"
              />
            </div>

            {/* Status */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Status <span className="text-red-500">*</span>
              </label>
              <SearchableSelect
                name="status"
                value={formData.status}
                onChange={handleChange}
                options={statuses}
                placeholder="Select status"
                required
              />
            </div>

            {/* Remarks */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Remarks
              </label>
              <textarea
                name="remarks"
                value={formData.remarks}
                onChange={handleChange}
                rows="2"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent resize-none"
                placeholder="Enter any remarks..."
              />
            </div>
          </div>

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
              {loading ? 'Updating...' : 'Update Employee'}
            </button>
          </div>
          </div>
        </form>
      </div>
      </div>

      {/* Add Department Modal */}
      <AddItemModal
        isOpen={showAddDepartmentModal}
        onClose={() => setShowAddDepartmentModal(false)}
        onSuccess={handleDepartmentAdded}
        type="department"
      />

      {/* Add Designation Modal */}
      <AddItemModal
        isOpen={showAddDesignationModal}
        onClose={() => setShowAddDesignationModal(false)}
        onSuccess={handleDesignationAdded}
        type="designation"
      />
    </>
  );
}
