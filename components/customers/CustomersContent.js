'use client';

import { useState, useEffect, useMemo } from 'react';
import { Plus, Search, Users, Eye, Edit2, Trash2 } from 'lucide-react';
import AddCustomerModal from './AddCustomerModal';
import EditCustomerModal from './EditCustomerModal';
import DeleteCustomerModal from './DeleteCustomerModal';
import ViewCustomerModal from './ViewCustomerModal';

// Cache keys for sessionStorage
const CACHE_KEYS = {
  CUSTOMERS: 'customers_cache',
  CACHE_TIME: 'customers_cache_time'
};

// Cache duration in milliseconds (5 minutes)
const CACHE_DURATION = 5 * 60 * 1000;

export default function CustomersContent() {
  const [customers, setCustomers] = useState([]);
  const [filteredCustomers, setFilteredCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 7;

  // Load cached data immediately for faster initial render
  const loadCachedData = () => {
    try {
      const cached = sessionStorage.getItem(CACHE_KEYS.CUSTOMERS);
      const cacheTime = sessionStorage.getItem(CACHE_KEYS.CACHE_TIME);

      const isCacheValid = cacheTime && (Date.now() - parseInt(cacheTime)) < CACHE_DURATION;

      if (isCacheValid && cached) {
        const customersData = JSON.parse(cached);
        setCustomers(customersData);
        setFilteredCustomers(customersData);
        setLoading(false);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  // Fetch customers with optimized caching
  const fetchCustomers = async (forceRefresh = false) => {
    try {
      // Check cache first if not forcing refresh
      if (!forceRefresh && loadCachedData()) {
        // Data loaded from cache, no loading state needed
        return;
      }

      setLoading(true);
      const response = await fetch('/api/customers', {
        cache: 'no-store',
        priority: 'high'
      });

      if (response.ok) {
        const data = await response.json();
        const customersData = data.customers || [];
        setCustomers(customersData);
        setFilteredCustomers(customersData);
        sessionStorage.setItem(CACHE_KEYS.CUSTOMERS, JSON.stringify(customersData));
        sessionStorage.setItem(CACHE_KEYS.CACHE_TIME, Date.now().toString());
      }
    } catch (error) {
      console.error('Failed to fetch customers:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  // Apply filters with memoization
  useEffect(() => {
    let filtered = [...customers];

    // Filter by customer type tab
    if (activeTab === 'premium') {
      filtered = filtered.filter(customer => customer.customer_type === 'premium');
    } else if (activeTab === 'vip') {
      filtered = filtered.filter(customer => customer.customer_type === 'vip');
    } else if (activeTab === 'overdue') {
      filtered = filtered.filter(customer => customer.payment_status === 'overdue');
    }

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(customer =>
        customer.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        customer.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        customer.phone?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        customer.business_name?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredCustomers(filtered);
    setCurrentPage(1);
  }, [searchQuery, activeTab, customers]);


  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-PK', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount || 0);
  };

  const handleViewClick = (customer) => {
    setSelectedCustomer(customer);
    setShowViewModal(true);
  };

  const handleEditClick = (customer) => {
    setSelectedCustomer(customer);
    setShowEditModal(true);
  };

  const handleDeleteClick = (customer) => {
    setSelectedCustomer(customer);
    setShowDeleteModal(true);
  };

  const handleCloseModals = () => {
    setShowAddModal(false);
    setShowEditModal(false);
    setShowViewModal(false);
    setShowDeleteModal(false);
    // Clear selection immediately
    setTimeout(() => setSelectedCustomer(null), 100);
  };

  const handleSuccess = () => {
    // Instant background refresh without loading spinner for better UX
    fetch('/api/customers', { cache: 'no-store' })
      .then(res => res.json())
      .then(data => {
        const customersData = data.customers || [];
        setCustomers(customersData);
        setFilteredCustomers(customersData);
        sessionStorage.setItem(CACHE_KEYS.CUSTOMERS, JSON.stringify(customersData));
        sessionStorage.setItem(CACHE_KEYS.CACHE_TIME, Date.now().toString());
      })
      .catch(err => console.error('Failed to refresh customers:', err));
  };

  const handleDeleteSuccess = () => {
    // Optimistically remove from UI immediately for instant feedback
    if (selectedCustomer) {
      const newCustomers = customers.filter(c => c.id !== selectedCustomer.id);
      setCustomers(newCustomers);
      setFilteredCustomers(newCustomers);
      // Update cache immediately
      sessionStorage.setItem(CACHE_KEYS.CUSTOMERS, JSON.stringify(newCustomers));
      sessionStorage.setItem(CACHE_KEYS.CACHE_TIME, Date.now().toString());
    }
  };

  const getCustomerTypeBadge = (type) => {
    const types = {
      regular: { bg: 'bg-gray-100', text: 'text-gray-700', label: 'Regular' },
      premium: { bg: 'bg-blue-100', text: 'text-blue-700', label: 'Premium' },
      vip: { bg: 'bg-purple-100', text: 'text-purple-700', label: 'Vip' }
    };
    const config = types[type] || types.regular;
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
        {config.label}
      </span>
    );
  };

  const getPaymentStatusBadge = (status) => {
    const statuses = {
      good_standing: { bg: 'bg-green-100', text: 'text-green-700', label: 'Good' },
      payment_due: { bg: 'bg-yellow-100', text: 'text-yellow-700', label: 'Due' },
      overdue: { bg: 'bg-red-100', text: 'text-red-700', label: 'Overdue' }
    };
    const config = statuses[status] || statuses.good_standing;
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
        {config.label}
      </span>
    );
  };

  // Pagination with memoization
  const { totalPages, currentCustomers, startIndex, endIndex } = useMemo(() => {
    const pages = Math.ceil(filteredCustomers.length / itemsPerPage);
    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const current = filteredCustomers.slice(start, end);
    return { totalPages: pages, currentCustomers: current, startIndex: start, endIndex: end };
  }, [filteredCustomers, currentPage, itemsPerPage]);

  return (
    <div className="pr-8 pt-6 pb-6 md:pr-10 md:pt-8 md:pb-8 space-y-3 md:space-y-4 overflow-x-hidden w-full">
      {/* Header */}
      <div className="flex justify-between items-start mb-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-neutral-900">
            Customers
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            Manage customer relationships and transactions
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-[#018790] text-white rounded-lg hover:bg-[#016970] transition-colors text-sm font-medium shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Add Customer
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-neutral-200 p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Search */}
          <div className="relative md:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <input
              type="text"
              placeholder="Search by name, email, phone, or business..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-3 py-2 text-sm border border-neutral-200 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
            />
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 mt-3">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
              activeTab === 'all'
                ? 'bg-[#018790] text-white'
                : 'text-neutral-600 hover:bg-neutral-100 border border-neutral-200'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setActiveTab('premium')}
            className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
              activeTab === 'premium'
                ? 'bg-[#018790] text-white'
                : 'text-neutral-600 hover:bg-neutral-100 border border-neutral-200'
            }`}
          >
            Premium
          </button>
          <button
            onClick={() => setActiveTab('vip')}
            className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
              activeTab === 'vip'
                ? 'bg-[#018790] text-white'
                : 'text-neutral-600 hover:bg-neutral-100 border border-neutral-200'
            }`}
          >
            VIP
          </button>
          <button
            onClick={() => setActiveTab('overdue')}
            className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
              activeTab === 'overdue'
                ? 'bg-[#018790] text-white'
                : 'text-neutral-600 hover:bg-neutral-100 border border-neutral-200'
            }`}
          >
            Overdue
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden shadow-sm w-full">
        <style jsx>{`
          .scrollbar-hide::-webkit-scrollbar {
            display: none;
          }
          .scrollbar-hide {
            -ms-overflow-style: none;
            scrollbar-width: none;
          }
          .table-scroll-container {
            width: 100%;
            overflow-x: auto;
            overflow-y: visible;
          }
        `}</style>
        <div className="table-scroll-container scrollbar-hide">
          <table className="w-full" style={{ minWidth: 'max-content' }}>
            <thead className="bg-neutral-50 border-b border-neutral-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                  Customer
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                  Email
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                  Phone
                </th>
                <th className="px-6 py-3 text-right text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                  Total Spend
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                  Created
                </th>
                <th className="px-6 py-3 text-center text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {loading ? (
                <tr>
                  <td colSpan="8" className="px-6 py-8 text-center">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#018790]"></div>
                      <p className="text-sm text-neutral-500">Loading customers...</p>
                    </div>
                  </td>
                </tr>
              ) : currentCustomers.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <div className="w-12 h-12 bg-neutral-100 rounded-full flex items-center justify-center">
                        <Users className="w-6 h-6 text-neutral-400" />
                      </div>
                      <p className="text-sm font-medium text-neutral-900">No customers found</p>
                      <p className="text-xs text-neutral-500">Try adjusting your filters</p>
                    </div>
                  </td>
                </tr>
              ) : (
                currentCustomers.map((customer) => (
                  <tr key={customer.id} className="hover:bg-neutral-50 transition-colors">
                    <td className="px-6 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-[#018790] flex items-center justify-center text-white text-sm font-medium">
                          {customer.name?.charAt(0)?.toUpperCase() || 'C'}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-neutral-900">{customer.name || '-'}</p>
                          {customer.business_name && (
                            <p className="text-xs text-neutral-500">{customer.business_name}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-3 whitespace-nowrap">
                      {getCustomerTypeBadge(customer.customer_type)}
                    </td>
                    <td className="px-6 py-3 text-sm text-neutral-600 whitespace-nowrap">
                      {customer.email || '-'}
                    </td>
                    <td className="px-6 py-3 text-sm text-neutral-600 whitespace-nowrap">
                      {customer.phone || '-'}
                    </td>
                    <td className="px-6 py-3 text-sm font-medium text-[#018790] text-right whitespace-nowrap">
                      {formatCurrency(customer.total_spend)}
                    </td>
                    <td className="px-6 py-3 whitespace-nowrap">
                      {getPaymentStatusBadge(customer.payment_status)}
                    </td>
                    <td className="px-6 py-3 text-sm text-neutral-600 whitespace-nowrap">
                      {formatDate(customer.created_at)}
                    </td>
                    <td className="px-6 py-3 whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleViewClick(customer)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleEditClick(customer)}
                          className="p-1.5 text-green-600 hover:bg-green-50 rounded transition-colors"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteClick(customer)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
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
          <div className="px-6 py-3 border-t border-neutral-200 flex items-center justify-between">
            <p className="text-sm text-neutral-600">
              Showing {startIndex + 1} to {Math.min(endIndex, filteredCustomers.length)} of {filteredCustomers.length} entries
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 text-sm border border-neutral-200 rounded hover:bg-neutral-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1 text-sm border border-neutral-200 rounded hover:bg-neutral-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      <AddCustomerModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={handleSuccess}
      />

      <EditCustomerModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        onSuccess={handleSuccess}
        customer={selectedCustomer}
      />

      <ViewCustomerModal
        isOpen={showViewModal}
        onClose={() => setShowViewModal(false)}
        customer={selectedCustomer}
      />

      <DeleteCustomerModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onSuccess={handleDeleteSuccess}
        customer={selectedCustomer}
      />
    </div>
  );
}
