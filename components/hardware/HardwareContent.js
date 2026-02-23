'use client';

import { useState, useEffect, useMemo } from 'react';
import { Plus, Eye, Pencil, Trash2, Search, Package, CheckCircle, XCircle } from 'lucide-react';
import AddHardwareModal from './AddHardwareModal';
import EditHardwareModal from './EditHardwareModal';
import ViewHardwareModal from './ViewHardwareModal';
import DeleteHardwareModal from './DeleteHardwareModal';
import SearchableSelect from '@/components/ui/SearchableSelect';
import { TableLoadingSpinner } from '@/components/ui/LoadingSpinner';

export default function HardwareContent() {
  const [hardware, setHardware] = useState([]);
  const [filteredHardware, setFilteredHardware] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedHardware, setSelectedHardware] = useState(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Status options
  const statusOptions = ['All Status', 'Active', 'Inactive'];

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 7;

  // Fetch hardware data
  const fetchHardware = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      const response = await fetch('/api/hardware', { priority: 'high', cache: 'no-store' });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch hardware');
      }

      const data = await response.json();
      const items = data.hardware || [];
      setHardware(items);
      setFilteredHardware(items);
    } catch (error) {
      console.error('Failed to fetch hardware:', error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHardware();
  }, []);

  // Apply filters
  useEffect(() => {
    let filtered = [...hardware];

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(item =>
        item.hardware_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.remark?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Status filter
    if (filterStatus && filterStatus !== 'All Status') {
      filtered = filtered.filter(item => item.status === filterStatus.toLowerCase());
    }

    setFilteredHardware(filtered);
    setCurrentPage(1);
  }, [searchQuery, filterStatus, hardware]);

  // Calculate stats with memoization
  const { totalHardware, activeHardware, inactiveHardware } = useMemo(() => {
    return {
      totalHardware: hardware.length,
      activeHardware: hardware.filter(item => item.status === 'active').length,
      inactiveHardware: hardware.filter(item => item.status === 'inactive').length
    };
  }, [hardware]);

  // Pagination with memoization
  const { totalPages, currentHardware } = useMemo(() => {
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const current = filteredHardware.slice(indexOfFirstItem, indexOfLastItem);
    const pages = Math.ceil(filteredHardware.length / itemsPerPage);
    return { totalPages: pages, currentHardware: current };
  }, [filteredHardware, currentPage, itemsPerPage]);

  // Format currency
  const formatCurrency = (amount) => {
    if (!amount) return 'Rs. 0';
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount).replace('PKR', 'Rs.');
  };

  // Get status badge
  const getStatusBadge = (status) => {
    const styles = {
      active: 'bg-green-100 text-green-800',
      inactive: 'bg-gray-100 text-gray-800'
    };

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[status] || styles.active}`}>
        {status === 'active' ? 'Active' : 'Inactive'}
      </span>
    );
  };

  // Modal handlers
  const handleView = (item) => {
    setSelectedHardware(item);
    setShowViewModal(true);
  };

  const handleEdit = (item) => {
    setSelectedHardware(item);
    setShowEditModal(true);
  };

  const handleDelete = (item) => {
    setSelectedHardware(item);
    setShowDeleteModal(true);
  };

  const handleSuccess = () => {
    return fetchHardware(false); // Don't show loading spinner when refreshing
  };

  return (
    <div className="pr-6 pt-4 pb-6 md:pr-8 md:pt-5 md:pb-8">
      <div className="space-y-3 md:space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-neutral-900">
              Hardware Management
            </h1>
            <p className="text-sm text-neutral-500 mt-1">
              Manage your hardware inventory
            </p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#018790] text-white text-sm font-medium rounded-lg hover:bg-[#016970] transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Add Hardware</span>
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
          <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-neutral-600 font-medium">Total Hardware</p>
                <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">
                  {totalHardware}
                </p>
              </div>
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
                <Package className="w-4 h-4 md:w-5 md:h-5 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-neutral-600 font-medium">Active</p>
                <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">
                  {activeHardware}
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
                  {inactiveHardware}
                </p>
              </div>
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
                <XCircle className="w-4 h-4 md:w-5 md:h-5 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search by name or code..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border border-neutral-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent outline-none"
            />
          </div>
          <div className="min-w-[150px]">
            <SearchableSelect
              value={filterStatus || 'All Status'}
              onChange={(value) => setFilterStatus(value === 'All Status' ? '' : value)}
              options={statusOptions}
              placeholder="Select Status"
            />
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-neutral-200 shadow-sm overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <TableLoadingSpinner />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-neutral-200">
                  <thead className="bg-neutral-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
                        Hardware Name
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
                        Purchase Price
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
                        Sale Price
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-neutral-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-neutral-200">
                    {currentHardware.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="px-6 py-12 text-center text-neutral-500">
                          <Package className="w-12 h-12 mx-auto mb-2 text-neutral-300" />
                          <p className="font-medium">No hardware found</p>
                          <p className="text-sm text-neutral-400 mt-1">Add your first hardware to get started</p>
                        </td>
                      </tr>
                    ) : (
                      currentHardware.map((item) => (
                        <tr key={item.id} className="hover:bg-neutral-50 transition-colors">
                          <td className="px-6 py-4">
                            <div className="text-sm font-medium text-neutral-900">{item.hardware_name}</div>
                            {item.remark && (
                              <div className="text-xs text-neutral-500 mt-1 truncate max-w-xs">{item.remark}</div>
                            )}
                          </td>
                          <td className="px-6 py-4 text-sm text-neutral-900">
                            {formatCurrency(item.purchase_price)}
                          </td>
                          <td className="px-6 py-4 text-sm text-neutral-900">
                            {formatCurrency(item.sale_price)}
                          </td>
                          <td className="px-6 py-4">
                            {getStatusBadge(item.status)}
                          </td>
                          <td className="px-6 py-4 text-right text-sm font-medium">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => handleView(item)}
                                className="text-blue-600 hover:text-blue-900 p-1 rounded hover:bg-blue-50 transition-colors"
                                title="View"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleEdit(item)}
                                className="text-[#018790] hover:text-[#016970] p-1 rounded hover:bg-[#018790]/10 transition-colors"
                                title="Edit"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDelete(item)}
                                className="text-red-600 hover:text-red-900 p-1 rounded hover:bg-red-50 transition-colors"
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
                <div className="px-6 py-4 border-t border-neutral-200 flex items-center justify-between">
                  <div className="text-sm text-neutral-700">
                    Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredHardware.length)} of {filteredHardware.length} results
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                      className="px-3 py-1 text-sm border border-neutral-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-neutral-50 transition-colors"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                      className="px-3 py-1 text-sm border border-neutral-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-neutral-50 transition-colors"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Modals */}
      {showAddModal && (
        <AddHardwareModal
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            setShowAddModal(false);
            handleSuccess();
          }}
        />
      )}

      {showEditModal && selectedHardware && (
        <EditHardwareModal
          hardware={selectedHardware}
          onClose={() => {
            setShowEditModal(false);
            setSelectedHardware(null);
          }}
          onSuccess={() => {
            setShowEditModal(false);
            setSelectedHardware(null);
            handleSuccess();
          }}
        />
      )}

      {showViewModal && selectedHardware && (
        <ViewHardwareModal
          hardware={selectedHardware}
          onClose={() => {
            setShowViewModal(false);
            setSelectedHardware(null);
          }}
        />
      )}

      {showDeleteModal && selectedHardware && (
        <DeleteHardwareModal
          hardware={selectedHardware}
          onClose={() => {
            setShowDeleteModal(false);
            setSelectedHardware(null);
          }}
          onSuccess={() => {
            setShowDeleteModal(false);
            setSelectedHardware(null);
            handleSuccess();
          }}
        />
      )}
    </div>
  );
}
