'use client';

import { X, Image as ImageIcon, FileText, Download } from 'lucide-react';

export default function ViewEmployeeModal({ isOpen, onClose, employee }) {
  if (!isOpen || !employee) return null;

  // Debug: Log employee data to console
  console.log('Employee data in ViewEmployeeModal:', employee);
  console.log('Picture file:', employee.picture_file);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      active: { bg: 'bg-white', text: 'text-green-700', label: 'Active', border: 'border-green-200' },
      inactive: { bg: 'bg-white', text: 'text-gray-700', label: 'Inactive', border: 'border-gray-200' },
      on_leave: { bg: 'bg-white', text: 'text-yellow-700', label: 'On Leave', border: 'border-yellow-200' },
      terminated: { bg: 'bg-white', text: 'text-red-700', label: 'Terminated', border: 'border-red-200' },
      probation: { bg: 'bg-white', text: 'text-blue-700', label: 'Probation', border: 'border-blue-200' },
    };

    const config = statusConfig[status] || statusConfig.active;
    return (
      <span className={`px-3 py-1.5 rounded-full text-xs font-semibold ${config.bg} ${config.text} border-2 ${config.border} shadow-sm`}>
        {config.label}
      </span>
    );
  };

  const formatLabel = (value) => {
    if (!value) return '-';
    return value
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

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
          className="bg-white w-full max-w-2xl h-full overflow-y-auto shadow-2xl scrollbar-hide"
          onClick={(e) => e.stopPropagation()}
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
        {/* Header */}
        <div className="sticky top-0 bg-[#018790] text-white px-6 py-4 flex justify-between items-center z-10">
          <h2 className="text-xl font-semibold">Employee Details</h2>
          <button
            onClick={onClose}
            className="text-white hover:text-gray-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5">
          {/* Employee Header Card */}
          <div className="mb-5 bg-gradient-to-r from-[#018790] to-[#01a0ab] rounded-xl p-5 text-white shadow-lg">
            <div className="flex items-start gap-4">
              {/* Employee Picture */}
              {employee.picture_file && (
                <a
                  href={employee.picture_file.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative flex-shrink-0"
                >
                  <img
                    src={employee.picture_file.file_url}
                    alt="Employee"
                    className="w-20 h-20 object-cover rounded-lg border-3 border-white shadow-md group-hover:scale-105 transition-transform"
                  />
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 rounded-lg transition-all flex items-center justify-center">
                    <ImageIcon className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </a>
              )}

              {/* Name and Status */}
              <div className="flex-1">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="text-2xl font-bold">
                      {employee.first_name} {employee.last_name}
                    </h3>
                    <p className="text-sm text-white/90 mt-1">{employee.employee_id || '-'}</p>
                  </div>
                  <div className="ml-3">
                    {getStatusBadge(employee.status)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Personal Information Section */}
          <div className="mb-5">
            <h3 className="text-lg font-semibold text-gray-900 mb-3 pb-2 border-b-2 border-[#018790]">
              Personal Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 bg-gray-50 p-4 rounded-lg">
              {employee.title && (
                <div className="flex justify-between items-center py-2 border-b border-gray-200">
                  <span className="text-sm font-medium text-gray-600">Title</span>
                  <span className="text-sm font-semibold text-gray-900">{formatLabel(employee.title)}</span>
                </div>
              )}
              {employee.gender && (
                <div className="flex justify-between items-center py-2 border-b border-gray-200">
                  <span className="text-sm font-medium text-gray-600">Gender</span>
                  <span className="text-sm font-semibold text-gray-900">{formatLabel(employee.gender)}</span>
                </div>
              )}
              {employee.date_of_birth && (
                <div className="flex justify-between items-center py-2 border-b border-gray-200">
                  <span className="text-sm font-medium text-gray-600">Date of Birth</span>
                  <span className="text-sm font-semibold text-gray-900">{formatDate(employee.date_of_birth)}</span>
                </div>
              )}
              {employee.phone && (
                <div className="flex justify-between items-center py-2 border-b border-gray-200">
                  <span className="text-sm font-medium text-gray-600">Phone</span>
                  <span className="text-sm font-semibold text-gray-900">{employee.phone}</span>
                </div>
              )}
              {employee.email && (
                <div className="flex justify-between items-center py-2 border-b border-gray-200 md:col-span-2">
                  <span className="text-sm font-medium text-gray-600">Email</span>
                  <span className="text-sm font-semibold text-gray-900">{employee.email}</span>
                </div>
              )}
              {employee.date_of_joining && (
                <div className="flex justify-between items-center py-2 border-b border-gray-200 md:col-span-2">
                  <span className="text-sm font-medium text-gray-600">Hiring Date</span>
                  <span className="text-sm font-semibold text-gray-900">{formatDate(employee.date_of_joining)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Address Information Section */}
          {(employee.address || employee.city || employee.region || employee.country) && (
            <div className="mb-5">
              <h3 className="text-lg font-semibold text-gray-900 mb-3 pb-2 border-b-2 border-[#018790]">
                Address Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 bg-gray-50 p-4 rounded-lg">
                {employee.address && (
                  <div className="flex justify-between items-center py-2 border-b border-gray-200 md:col-span-2">
                    <span className="text-sm font-medium text-gray-600">Address</span>
                    <span className="text-sm font-semibold text-gray-900">{employee.address}</span>
                  </div>
                )}
                {employee.city && (
                  <div className="flex justify-between items-center py-2 border-b border-gray-200">
                    <span className="text-sm font-medium text-gray-600">City</span>
                    <span className="text-sm font-semibold text-gray-900">{employee.city}</span>
                  </div>
                )}
                {employee.region && (
                  <div className="flex justify-between items-center py-2 border-b border-gray-200">
                    <span className="text-sm font-medium text-gray-600">Region</span>
                    <span className="text-sm font-semibold text-gray-900">{employee.region}</span>
                  </div>
                )}
                {employee.country && (
                  <div className="flex justify-between items-center py-2 border-b border-gray-200 md:col-span-2">
                    <span className="text-sm font-medium text-gray-600">Country</span>
                    <span className="text-sm font-semibold text-gray-900">{employee.country}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Employment Information Section */}
          <div className="mb-5">
            <h3 className="text-lg font-semibold text-gray-900 mb-3 pb-2 border-b-2 border-[#018790]">
              Employment Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 bg-gray-50 p-4 rounded-lg">
              <div className="flex justify-between items-center py-2 border-b border-gray-200">
                <span className="text-sm font-medium text-gray-600">Department</span>
                <span className="text-sm font-semibold text-gray-900">{employee.departments?.name || '-'}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gray-200">
                <span className="text-sm font-medium text-gray-600">Designation</span>
                <span className="text-sm font-semibold text-gray-900">{employee.designations?.name || '-'}</span>
              </div>
              {employee.base_salary && (
                <div className="flex justify-between items-center py-2 border-b border-gray-200 md:col-span-2">
                  <span className="text-sm font-medium text-gray-600">Base Salary</span>
                  <span className="text-sm font-semibold text-gray-900">{formatCurrency(employee.base_salary)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Identification Section */}
          {(employee.id_type || employee.id_number) && (
            <div className="mb-5">
              <h3 className="text-lg font-semibold text-gray-900 mb-3 pb-2 border-b-2 border-[#018790]">
                Identification
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 bg-gray-50 p-4 rounded-lg">
                {employee.id_type && (
                  <div className="flex justify-between items-center py-2 border-b border-gray-200">
                    <span className="text-sm font-medium text-gray-600">ID Type</span>
                    <span className="text-sm font-semibold text-gray-900">{formatLabel(employee.id_type)}</span>
                  </div>
                )}
                {employee.id_number && (
                  <div className="flex justify-between items-center py-2 border-b border-gray-200">
                    <span className="text-sm font-medium text-gray-600">ID Number</span>
                    <span className="text-sm font-semibold text-gray-900">{employee.id_number}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Remarks */}
          {employee.remarks && (
            <div className="mt-6 pt-6 border-t">
              <label className="block text-xs font-medium text-gray-500 mb-2">
                Remarks
              </label>
              <p className="text-sm text-gray-700 whitespace-pre-wrap">
                {employee.remarks}
              </p>
            </div>
          )}

          {/* Performance Notes */}
          {employee.performance_notes && (
            <div className="mt-6 pt-6 border-t">
              <label className="block text-xs font-medium text-gray-500 mb-2">
                Performance Notes
              </label>
              <p className="text-sm text-gray-700 whitespace-pre-wrap">
                {employee.performance_notes}
              </p>
            </div>
          )}

          {/* CV Document */}
          {employee.cv_file && (
            <div className="mt-6 pt-6 border-t">
              <label className="block text-xs font-medium text-gray-500 mb-3">
                CV Document
              </label>
              <a
                href={employee.cv_file.file_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-4 bg-[#E6F7F7] rounded-lg hover:bg-[#d0f0f0] transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center flex-shrink-0">
                    <FileText className="w-5 h-5 text-[#018790]" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{employee.cv_file.file_name}</p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {employee.cv_file.file_type || 'Document'}
                    </p>
                  </div>
                </div>
                <Download className="w-5 h-5 text-[#018790] group-hover:scale-110 transition-transform" />
              </a>
            </div>
          )}

          {/* Experience Letter */}
          {employee.experience_letter && (
            <div className="mt-6 pt-6 border-t">
              <label className="block text-xs font-medium text-gray-500 mb-3">
                Experience Letter
              </label>
              <a
                href={employee.experience_letter.file_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-4 bg-[#E6F7F7] rounded-lg hover:bg-[#d0f0f0] transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center flex-shrink-0">
                    <FileText className="w-5 h-5 text-[#018790]" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{employee.experience_letter.file_name}</p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {employee.experience_letter.file_type || 'Document'}
                    </p>
                  </div>
                </div>
                <Download className="w-5 h-5 text-[#018790] group-hover:scale-110 transition-transform" />
              </a>
            </div>
          )}

          {/* Additional Info */}
          <div className="mt-6 pt-6 border-t">
            <div className="grid grid-cols-2 gap-4 text-xs text-gray-500">
              <div>
                <span className="font-medium">Created:</span>{' '}
                {employee.created_at ? new Date(employee.created_at).toLocaleString('en-US', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                }) : '-'}
              </div>
              <div>
                <span className="font-medium">Updated:</span>{' '}
                {employee.updated_at ? new Date(employee.updated_at).toLocaleString('en-US', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                }) : '-'}
              </div>
            </div>
          </div>

          {/* Close Button */}
          <div className="flex justify-end mt-6 pt-6 border-t">
            <button
              onClick={onClose}
              className="px-6 py-2.5 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors font-medium"
            >
              Close
            </button>
          </div>
        </div>
      </div>
      </div>
    </>
  );
}
