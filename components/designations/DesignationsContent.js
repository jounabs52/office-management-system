'use client';

import { useState, useEffect, useMemo } from 'react';
import { Plus, Eye, Pencil, Trash2, Search, Briefcase, CheckCircle, XCircle } from 'lucide-react';
import AddDesignationModal from './AddDesignationModal';
import EditDesignationModal from './EditDesignationModal';
import ViewDesignationModal from './ViewDesignationModal';
import DeleteDesignationModal from './DeleteDesignationModal';
import SearchableSelect from '@/components/SearchableSelect';
import { TableLoadingSpinner } from '@/components/ui/LoadingSpinner';

// Cache keys for sessionStorage
const CACHE_KEYS = {
  DESIGNATIONS: 'cached_designations_page',
  DEPARTMENTS: 'cached_designations_departments',
  CACHE_TIME: 'designations_cache_time'
};

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export default function DesignationsContent() {
  const [designations, setDesignations] = useState([]);
  const [filteredDesignations, setFilteredDesignations] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedDesignation, setSelectedDesignation] = useState(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDepartment, setFilterDepartment] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 7;

  // Toast notification
  const [toast, setToast] = useState({ show: false, message: '', type: 'error' });

  const showToast = (message, type = 'error') => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast({ show: false, message: '', type: 'error' });
    }, 2500);
  };

  // Load cached data immediately for faster initial render
  const loadCachedData = () => {
    try {
      const cachedDesignations = sessionStorage.getItem(CACHE_KEYS.DESIGNATIONS);
      const cachedDepartments = sessionStorage.getItem(CACHE_KEYS.DEPARTMENTS);
      const cacheTime = sessionStorage.getItem(CACHE_KEYS.CACHE_TIME);

      const isCacheValid = cacheTime && (Date.now() - parseInt(cacheTime)) < CACHE_DURATION;

      if (isCacheValid && cachedDesignations) {
        const desigs = JSON.parse(cachedDesignations);
        setDesignations(desigs);
        setFilteredDesignations(desigs);
        setLoading(false);
        if (cachedDepartments) setDepartments(JSON.parse(cachedDepartments));
        return true; // Cache was valid and loaded
      }
      if (cachedDepartments) setDepartments(JSON.parse(cachedDepartments));
      return false; // No valid cache
    } catch (e) {
      console.log('Cache load error:', e);
      return false;
    }
  };

  // Fetch all data in parallel for faster loading
  const fetchAllData = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      const [designationsRes, departmentsRes] = await Promise.all([
        fetch('/api/designations'),
        fetch('/api/departments')
      ]);

      const [designationsData, departmentsData] = await Promise.all([
        designationsRes.ok ? designationsRes.json() : { designations: [] },
        departmentsRes.ok ? departmentsRes.json() : { departments: [] }
      ]);

      const desigs = designationsData.designations || [];
      const depts = departmentsData.departments || [];

      setDesignations(desigs);
      setFilteredDesignations(desigs);
      setDepartments(depts);

      // Cache the data
      try {
        sessionStorage.setItem(CACHE_KEYS.DESIGNATIONS, JSON.stringify(desigs));
        sessionStorage.setItem(CACHE_KEYS.DEPARTMENTS, JSON.stringify(depts));
        sessionStorage.setItem(CACHE_KEYS.CACHE_TIME, Date.now().toString());
      } catch (e) {}
    } catch (error) {
      console.error('Failed to fetch data:', error.message);
    } finally {
      setLoading(false);
    }
  };

  // Fetch designations only (for refresh after CRUD operations)
  const fetchDesignations = async () => {
    try {
      const response = await fetch('/api/designations', { priority: 'high', cache: 'no-store' });
      if (response.ok) {
        const data = await response.json();
        const desigs = data.designations || [];
        setDesignations(desigs);
        setFilteredDesignations(desigs);
        try {
          sessionStorage.setItem(CACHE_KEYS.DESIGNATIONS, JSON.stringify(desigs));
          sessionStorage.setItem(CACHE_KEYS.CACHE_TIME, Date.now().toString());
        } catch (e) {}
      }
    } catch (error) {
      console.error('Failed to fetch designations:', error.message);
    }
  };

  useEffect(() => {
    const hasCachedData = loadCachedData(); // Load cached data immediately for faster initial render
    fetchAllData(!hasCachedData); // Fetch fresh data - show loading only if no cache
  }, []);

  // Apply filters
  useEffect(() => {
    let filtered = [...designations];

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(designation =>
        designation.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        designation.code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        designation.level?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Status filter
    if (filterStatus) {
      filtered = filtered.filter(designation => designation.status === filterStatus);
    }

    // Department filter
    if (filterDepartment) {
      filtered = filtered.filter(designation => designation.department_id === parseInt(filterDepartment));
    }

    setFilteredDesignations(filtered);
    setCurrentPage(1);
  }, [searchQuery, filterStatus, filterDepartment, designations]);

  // Calculate stats with memoization for better performance
  const { totalDesignations, activeDesignations, inactiveDesignations } = useMemo(() => {
    return {
      totalDesignations: designations.length,
      activeDesignations: designations.filter(d => d.status === 'active').length,
      inactiveDesignations: designations.filter(d => d.status === 'inactive').length
    };
  }, [designations]);

  // Pagination with memoization for better performance
  const { totalPages, currentDesignations } = useMemo(() => {
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const current = filteredDesignations.slice(indexOfFirstItem, indexOfLastItem);
    const pages = Math.ceil(filteredDesignations.length / itemsPerPage);
    return { totalPages: pages, currentDesignations: current };
  }, [filteredDesignations, currentPage, itemsPerPage]);

  // Modal handlers
  const handleView = (designation) => {
    setSelectedDesignation(designation);
    setShowViewModal(true);
  };

  const handleEdit = (designation) => {
    setSelectedDesignation(designation);
    setShowEditModal(true);
  };

  const handleDelete = (designation) => {
    setSelectedDesignation(designation);
    setShowDeleteModal(true);
  };

  const handleSuccess = () => {
    return fetchDesignations(); // No loading spinner on refresh
  };

  // Get department name by ID
  const getDepartmentName = (departmentId) => {
    const dept = departments.find(d => d.id === departmentId);
    return dept ? dept.name : '-';
  };

  const statusOptions = [
    { value: 'active', label: 'Active' },
    { value: 'inactive', label: 'Inactive' }
  ];

  const departmentOptions = departments.map(dept => ({ value: dept.id.toString(), label: dept.name }));

  return (
    <div className="pr-6 pt-4 pb-6 md:pr-8 md:pt-5 md:pb-8">
      <div className="space-y-3 md:space-y-4">
        {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-neutral-900">
            Designations
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            Manage job titles and employee designations
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#018790] text-white text-sm font-medium rounded-lg hover:bg-[#016970] transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Add Designation</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
        <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-600 font-medium">Total Designations</p>
              <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">
                {totalDesignations}
              </p>
            </div>
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
              <Briefcase className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-600 font-medium">Active</p>
              <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">
                {activeDesignations}
              </p>
            </div>
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
              <CheckCircle className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-600 font-medium">Inactive</p>
              <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">
                {inactiveDesignations}
              </p>
            </div>
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
              <XCircle className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-neutral-200 p-4 md:p-5">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 md:gap-4">
          <div className="md:col-span-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
              <input
                type="text"
                placeholder="Search by name, code, or level..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-sm border border-neutral-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <SearchableSelect
              value={filterDepartment}
              onChange={(e) => setFilterDepartment(e.target.value)}
              options={departmentOptions}
              placeholder="Select Department"
            />
          </div>

          <div>
            <SearchableSelect
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              options={statusOptions}
              placeholder="Select Status"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-neutral-50 border-b border-neutral-200">
              <tr>
                <th className="text-left px-4 md:px-6 py-3 text-xs font-medium text-neutral-500 uppercase tracking-wider">
                  Designation Name
                </th>
                <th className="text-left px-4 md:px-6 py-3 text-xs font-medium text-neutral-500 uppercase tracking-wider">
                  Code
                </th>
                <th className="text-left px-4 md:px-6 py-3 text-xs font-medium text-neutral-500 uppercase tracking-wider">
                  Department
                </th>
                <th className="text-left px-4 md:px-6 py-3 text-xs font-medium text-neutral-500 uppercase tracking-wider">
                  Level/Grade
                </th>
                <th className="text-left px-4 md:px-6 py-3 text-xs font-medium text-neutral-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="text-left px-4 md:px-6 py-3 text-xs font-medium text-neutral-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {loading ? (
                <TableLoadingSpinner colSpan={6} />
              ) : currentDesignations.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-4 md:px-6 py-8 text-center text-sm text-neutral-500">
                    No designations found
                  </td>
                </tr>
              ) : (
                currentDesignations.map((designation) => (
                  <tr key={designation.id} className="hover:bg-neutral-50">
                    <td className="px-4 md:px-6 py-4 text-sm font-medium text-neutral-900">
                      {designation.name}
                    </td>
                    <td className="px-4 md:px-6 py-4 text-sm text-neutral-600">
                      {designation.code || '-'}
                    </td>
                    <td className="px-4 md:px-6 py-4 text-sm text-neutral-600">
                      {getDepartmentName(designation.department_id)}
                    </td>
                    <td className="px-4 md:px-6 py-4 text-sm text-neutral-600">
                      {designation.level || '-'}
                    </td>
                    <td className="px-4 md:px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          designation.status === 'active'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {designation.status === 'active' ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 md:px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleView(designation)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="View"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleEdit(designation)}
                          className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(designation)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 md:px-6 py-3 border-t border-neutral-200 flex items-center justify-between">
            <div className="text-sm text-neutral-500">
              Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredDesignations.length)} of{' '}
              {filteredDesignations.length} designations
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 text-sm border border-neutral-300 rounded-lg hover:bg-neutral-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <span className="text-sm text-neutral-600">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="px-3 py-1 text-sm border border-neutral-300 rounded-lg hover:bg-neutral-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      <AddDesignationModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={handleSuccess}
        departments={departments}
      />

      <EditDesignationModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        onSuccess={handleSuccess}
        designation={selectedDesignation}
        departments={departments}
      />

      <ViewDesignationModal
        isOpen={showViewModal}
        onClose={() => setShowViewModal(false)}
        designation={selectedDesignation}
        departments={departments}
      />

      <DeleteDesignationModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onSuccess={handleSuccess}
        onError={showToast}
        designation={selectedDesignation}
      />

      {/* Toast Notification */}
      <style jsx>{`
        @keyframes toastSlideIn {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .toast-animate {
          animation: toastSlideIn 0.3s ease-out forwards;
        }
      `}</style>
      {toast.show && (
        <div className="fixed top-4 right-4 z-50 toast-animate">
          <div className={`px-4 py-3 rounded-lg shadow-lg flex items-center gap-3 ${
            toast.type === 'error'
              ? 'bg-red-500 text-white'
              : 'bg-green-500 text-white'
          }`}>
            <XCircle className="w-5 h-5" />
            <span className="text-sm font-medium">{toast.message}</span>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
