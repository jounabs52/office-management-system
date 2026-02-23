'use client';

import { X } from 'lucide-react';

export default function ViewDesignationModal({ isOpen, onClose, designation, departments }) {
  if (!isOpen || !designation) return null;

  // Get department name by ID
  const getDepartmentName = (departmentId) => {
    if (!departmentId) return '-';
    const dept = departments?.find(d => d.id === departmentId);
    return dept ? dept.name : '-';
  };

  return (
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
          <h2 className="text-xl font-semibold">Designation Details</h2>
          <button
            onClick={onClose}
            className="text-white hover:text-gray-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content - Scrollable */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-6">
            {/* Basic Information */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Basic Information</h3>
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-gray-500">Designation Name</label>
                  <p className="text-sm text-gray-900 mt-1">{designation.name || '-'}</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-gray-500">Designation Code</label>
                    <p className="text-sm text-gray-900 mt-1">{designation.code || '-'}</p>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-gray-500">Status</label>
                    <div className="mt-1">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          designation.status === 'active'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {designation.status === 'active' ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-500">Department</label>
                  <p className="text-sm text-gray-900 mt-1">{getDepartmentName(designation.department_id)}</p>
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-500">Level / Grade</label>
                  <p className="text-sm text-gray-900 mt-1">{designation.level || '-'}</p>
                </div>
              </div>
            </div>

            {/* Description */}
            {designation.description && (
              <div className="border-t pt-4">
                <h3 className="text-sm font-semibold text-gray-900 mb-3">Description / Remarks</h3>
                <p className="text-sm text-gray-600 whitespace-pre-wrap">{designation.description}</p>
              </div>
            )}

            {/* Timestamps */}
            <div className="border-t pt-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Timestamps</h3>
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-gray-500">Created At</label>
                  <p className="text-sm text-gray-900 mt-1">
                    {designation.created_at
                      ? new Date(designation.created_at).toLocaleString()
                      : '-'}
                  </p>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500">Last Updated</label>
                  <p className="text-sm text-gray-900 mt-1">
                    {designation.updated_at
                      ? new Date(designation.updated_at).toLocaleString()
                      : '-'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 px-6 py-4 border-t">
          <button
            onClick={onClose}
            className="px-6 py-2.5 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
