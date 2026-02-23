'use client';

import { useState, useEffect, useMemo } from 'react';
import { Plus, Eye, Pencil, Trash2, Search, Building2, CheckCircle, XCircle } from 'lucide-react';
import AddDepartmentModal from './AddDepartmentModal';
import EditDepartmentModal from './EditDepartmentModal';
import ViewDepartmentModal from './ViewDepartmentModal';
import DeleteDepartmentModal from './DeleteDepartmentModal';
import SearchableSelect from '@/components/SearchableSelect';
import { TableLoadingSpinner } from '@/components/ui/LoadingSpinner';

// Cache keys for sessionStorage
const CACHE_KEYS = {
  DEPARTMENTS: 'cached_departments_page',
  CACHE_TIME: 'departments_cache_time'
};

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export default function DepartmentsContent() {
  const [departments, setDepartments] = useState([]);
  const [filteredDepartments, setFilteredDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 7;

  // Load cached data immediately for faster initial render
  const loadCachedData = () => {
    try {
      const cachedDepartments = sessionStorage.getItem(CACHE_KEYS.DEPARTMENTS);
      const cacheTime = sessionStorage.getItem(CACHE_KEYS.CACHE_TIME);

      const isCacheValid = cacheTime && (Date.now() - parseInt(cacheTime)) < CACHE_DURATION;

      if (isCacheValid && cachedDepartments) {
        const depts = JSON.parse(cachedDepartments);
        setDepartments(depts);
        setFilteredDepartments(depts);
        setLoading(false);
        return true; // Cache was valid and loaded
      }
      return false; // No valid cache
    } catch (e) {
      console.log('Cache load error:', e);
      return false;
    }
  };

  // Fetch departments
  const fetchDepartments = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      const response = await fetch('/api/departments', { priority: 'high', cache: 'no-store' });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch departments');
      }

      const data = await response.json();
      const depts = data.departments || [];
      setDepartments(depts);
      setFilteredDepartments(depts);

      // Cache the data
      try {
        sessionStorage.setItem(CACHE_KEYS.DEPARTMENTS, JSON.stringify(depts));
        sessionStorage.setItem(CACHE_KEYS.CACHE_TIME, Date.now().toString());
      } catch (e) {}
    } catch (error) {
      console.error('Failed to fetch departments:', error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const hasCachedData = loadCachedData(); // Load cached data immediately for faster initial render
    fetchDepartments(!hasCachedData); // Fetch fresh data - show loading only if no cache
  }, []);

  // Apply filters
  useEffect(() => {
    let filtered = [...departments];

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(department =>
        department.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        department.code?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Status filter
    if (filterStatus) {
      filtered = filtered.filter(department => department.status === filterStatus);
    }

    setFilteredDepartments(filtered);
    setCurrentPage(1);
  }, [searchQuery, filterStatus, departments]);

  // Calculate stats with memoization for better performance
  const { totalDepartments, activeDepartments, inactiveDepartments } = useMemo(() => {
    return {
      totalDepartments: departments.length,
      activeDepartments: departments.filter(d => d.status === 'active').length,
      inactiveDepartments: departments.filter(d => d.status === 'inactive').length
    };
  }, [departments]);

  // Pagination with memoization for better performance
  const { totalPages, currentDepartments } = useMemo(() => {
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const current = filteredDepartments.slice(indexOfFirstItem, indexOfLastItem);
    const pages = Math.ceil(filteredDepartments.length / itemsPerPage);
    return { totalPages: pages, currentDepartments: current };
  }, [filteredDepartments, currentPage, itemsPerPage]);

  // Modal handlers
  const handleView = (department) => {
    setSelectedDepartment(department);
    setShowViewModal(true);
  };

  const handleEdit = (department) => {
    setSelectedDepartment(department);
    setShowEditModal(true);
  };

  const handleDelete = (department) => {
    setSelectedDepartment(department);
    setShowDeleteModal(true);
  };

  const handleSuccess = () => {
    return fetchDepartments(false); // Don't show loading spinner when refreshing after add/edit/delete
  };

  const statusOptions = [
    { value: 'active', label: 'Active' },
    { value: 'inactive', label: 'Inactive' }
  ];

  return (
    <div className="pr-6 pt-4 pb-6 md:pr-8 md:pt-5 md:pb-8">
      <div className="space-y-3 md:space-y-4">
        {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-neutral-900">
            Departments
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            Manage company departments and organizational structure
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#018790] text-white text-sm font-medium rounded-lg hover:bg-[#016970] transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Add Department</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
        <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-600 font-medium">Total Departments</p>
              <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">
                {totalDepartments}
              </p>
            </div>
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
              <Building2 className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-600 font-medium">Active</p>
              <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">
                {activeDepartments}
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
                {inactiveDepartments}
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
                placeholder="Search by name or code..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-sm border border-neutral-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
              />
            </div>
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
                  Department Name
                </th>
                <th className="text-left px-4 md:px-6 py-3 text-xs font-medium text-neutral-500 uppercase tracking-wider">
                  Code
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
                <TableLoadingSpinner colSpan={4} />
              ) : currentDepartments.length === 0 ? (
                <tr>
                  <td colSpan="4" className="px-4 md:px-6 py-8 text-center text-sm text-neutral-500">
                    No departments found
                  </td>
                </tr>
              ) : (
                currentDepartments.map((department) => (
                  <tr key={department.id} className="hover:bg-neutral-50">
                    <td className="px-4 md:px-6 py-4 text-sm font-medium text-neutral-900">
                      {department.name}
                    </td>
                    <td className="px-4 md:px-6 py-4 text-sm text-neutral-600">
                      {department.code || '-'}
                    </td>
                    <td className="px-4 md:px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          department.status === 'active'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {department.status === 'active' ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 md:px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleView(department)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="View"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleEdit(department)}
                          className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(department)}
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
              Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, filteredDepartments.length)} of{' '}
              {filteredDepartments.length} departments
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
      <AddDepartmentModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={handleSuccess}
      />

      <EditDepartmentModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        onSuccess={handleSuccess}
        department={selectedDepartment}
      />

      <ViewDepartmentModal
        isOpen={showViewModal}
        onClose={() => setShowViewModal(false)}
        department={selectedDepartment}
      />

      <DeleteDepartmentModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onSuccess={handleSuccess}
        department={selectedDepartment}
      />
      </div>
    </div>
  );
}
