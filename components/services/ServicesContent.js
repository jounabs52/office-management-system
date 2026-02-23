'use client';

import { useState, useEffect, useMemo } from 'react';
import { Plus, Eye, Pencil, Trash2, Search, Briefcase, CheckCircle, XCircle } from 'lucide-react';
import AddServiceModal from './AddServiceModal';
import EditServiceModal from './EditServiceModal';
import ViewServiceModal from './ViewServiceModal';
import DeleteServiceModal from './DeleteServiceModal';
import SearchableSelect from '@/components/ui/SearchableSelect';
import { TableLoadingSpinner } from '@/components/ui/LoadingSpinner';

export default function ServicesContent() {
  const [services, setServices] = useState([]);
  const [filteredServices, setFilteredServices] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedService, setSelectedService] = useState(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterCategory, setFilterCategory] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 7;

  // Fetch services data
  const fetchServices = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      const response = await fetch('/api/services', { priority: 'high', cache: 'no-store' });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch services');
      }

      const data = await response.json();
      const items = data.services || [];
      setServices(items);
      setFilteredServices(items);
    } catch (error) {
      console.error('Failed to fetch services:', error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  // Get unique categories with "All Categories" option
  const categories = useMemo(() => {
    const uniqueCategories = [...new Set(services.map(s => s.category).filter(Boolean))];
    return ['All Categories', ...uniqueCategories.sort()];
  }, [services]);

  // Status options
  const statusOptions = ['All Status', 'Active', 'Inactive'];

  // Apply filters
  useEffect(() => {
    let filtered = [...services];

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(item =>
        item.service_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Status filter
    if (filterStatus && filterStatus !== 'All Status') {
      filtered = filtered.filter(item => item.status === filterStatus.toLowerCase());
    }

    // Category filter
    if (filterCategory && filterCategory !== 'All Categories') {
      filtered = filtered.filter(item => item.category === filterCategory);
    }

    setFilteredServices(filtered);
    setCurrentPage(1);
  }, [searchQuery, filterStatus, filterCategory, services]);

  // Calculate stats with memoization
  const { totalServices, activeServices, inactiveServices } = useMemo(() => {
    return {
      totalServices: services.length,
      activeServices: services.filter(item => item.status === 'active').length,
      inactiveServices: services.filter(item => item.status === 'inactive').length
    };
  }, [services]);

  // Pagination with memoization
  const { totalPages, currentServices } = useMemo(() => {
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const current = filteredServices.slice(indexOfFirstItem, indexOfLastItem);
    const pages = Math.ceil(filteredServices.length / itemsPerPage);
    return { totalPages: pages, currentServices: current };
  }, [filteredServices, currentPage, itemsPerPage]);

  // Format currency
  const formatCurrency = (amount) => {
    if (!amount || amount === 0) return '-';
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount).replace('PKR', 'Rs');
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
    setSelectedService(item);
    setShowViewModal(true);
  };

  const handleEdit = (item) => {
    setSelectedService(item);
    setShowEditModal(true);
  };

  const handleDelete = (item) => {
    setSelectedService(item);
    setShowDeleteModal(true);
  };

  const handleSuccess = () => {
    return fetchServices(false); // Don't show loading spinner when refreshing
  };

  return (
    <div className="pr-6 pt-4 pb-6 md:pr-8 md:pt-5 md:pb-8">
      <div className="space-y-3 md:space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-neutral-900">
              Services
            </h1>
            <p className="text-sm text-neutral-500 mt-1">
              Manage service offerings and pricing
            </p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#018790] text-white text-sm font-medium rounded-lg hover:bg-[#016970] transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Add Service</span>
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
          <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-neutral-600 font-medium">Total Services</p>
                <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">
                  {totalServices}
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
                  {activeServices}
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
                  {inactiveServices}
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
          <div className="relative sm:flex-1 sm:max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search by name, category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border border-neutral-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent outline-none"
            />
          </div>
          <div className="w-full sm:w-48">
            <SearchableSelect
              value={filterCategory || 'All Categories'}
              onChange={(value) => setFilterCategory(value === 'All Categories' ? '' : value)}
              options={categories}
              placeholder="All Categories"
            />
          </div>
          <div className="w-full sm:w-40">
            <SearchableSelect
              value={filterStatus || 'All Status'}
              onChange={(value) => setFilterStatus(value === 'All Status' ? '' : value)}
              options={statusOptions}
              placeholder="All Status"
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
                        Service Name
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
                        Category
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
                        Monthly Price
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
                        Yearly Price
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
                        Lifetime Price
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
                    {currentServices.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="px-6 py-12 text-center text-neutral-500">
                          <Briefcase className="w-12 h-12 mx-auto mb-2 text-neutral-300" />
                          <p className="font-medium">No services found</p>
                          <p className="text-sm text-neutral-400 mt-1">Add your first service to get started</p>
                        </td>
                      </tr>
                    ) : (
                      currentServices.map((item) => (
                        <tr key={item.id} className="hover:bg-neutral-50 transition-colors">
                          <td className="px-6 py-4">
                            <div className="text-sm font-medium text-neutral-900">{item.service_name}</div>
                            {item.description && (
                              <div className="text-xs text-neutral-500 mt-1 truncate max-w-xs">{item.description}</div>
                            )}
                          </td>
                          <td className="px-6 py-4 text-sm text-neutral-900">
                            {item.category || '-'}
                          </td>
                          <td className="px-6 py-4 text-sm text-neutral-900">
                            {formatCurrency(item.monthly_price)}
                          </td>
                          <td className="px-6 py-4 text-sm text-neutral-900">
                            {formatCurrency(item.yearly_price)}
                          </td>
                          <td className="px-6 py-4 text-sm text-neutral-900">
                            {formatCurrency(item.lifetime_price)}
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
                    Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredServices.length)} of {filteredServices.length} results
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
        <AddServiceModal
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            setShowAddModal(false);
            handleSuccess();
          }}
        />
      )}

      {showEditModal && selectedService && (
        <EditServiceModal
          service={selectedService}
          onClose={() => {
            setShowEditModal(false);
            setSelectedService(null);
          }}
          onSuccess={() => {
            setShowEditModal(false);
            setSelectedService(null);
            handleSuccess();
          }}
        />
      )}

      {showViewModal && selectedService && (
        <ViewServiceModal
          service={selectedService}
          onClose={() => {
            setShowViewModal(false);
            setSelectedService(null);
          }}
        />
      )}

      {showDeleteModal && selectedService && (
        <DeleteServiceModal
          service={selectedService}
          onClose={() => {
            setShowDeleteModal(false);
            setSelectedService(null);
          }}
          onSuccess={() => {
            setShowDeleteModal(false);
            setSelectedService(null);
            handleSuccess();
          }}
        />
      )}
    </div>
  );
}
