'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Eye, Pencil, Trash2, Search, ShoppingCart, DollarSign, Clock, CheckCircle } from 'lucide-react';
import SearchableSelect from '@/components/SearchableSelect';
import ViewSaleModal from './ViewSaleModal';
import DeleteSaleModal from './DeleteSaleModal';

// Cache keys for sessionStorage
const CACHE_KEYS = {
  SALES: 'cached_sales_history',
  CACHE_TIME: 'sales_cache_time'
};

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export default function SalesHistoryContent() {
  const router = useRouter();
  const [sales, setSales] = useState([]);
  const [filteredSales, setFilteredSales] = useState([]);
  const [customers, setCustomers] = useState([]);

  // Modals
  const [showViewModal, setShowViewModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedSale, setSelectedSale] = useState(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCustomer, setFilterCustomer] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterSubscription, setFilterSubscription] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Status options
  const statusOptions = [
    { value: 'pending', label: 'Pending' },
    { value: 'paid', label: 'Paid' },
    { value: 'partial', label: 'Partial' },
    { value: 'cancelled', label: 'Cancelled' }
  ];

  // Subscription options
  const subscriptionOptions = [
    { value: 'monthly', label: 'Monthly' },
    { value: 'yearly', label: 'Yearly' },
    { value: 'lifetime', label: 'Lifetime' }
  ];

  // Load cached data immediately for faster initial render
  const loadCachedData = () => {
    try {
      const cachedSales = sessionStorage.getItem(CACHE_KEYS.SALES);
      const cacheTime = sessionStorage.getItem(CACHE_KEYS.CACHE_TIME);

      const isCacheValid = cacheTime && (Date.now() - parseInt(cacheTime)) < CACHE_DURATION;

      if (isCacheValid && cachedSales) {
        const data = JSON.parse(cachedSales);
        setSales(data);
        setFilteredSales(data);
        return true;
      }
      return false;
    } catch (e) {
      console.log('Cache load error:', e);
      return false;
    }
  };

  // Fetch customers only
  const fetchCustomers = async () => {
    try {
      const customersRes = await fetch('/api/customers', { priority: 'high', cache: 'no-store' });
      if (customersRes.ok) {
        const data = await customersRes.json();
        setCustomers(data.customers || []);
      }
    } catch (error) {
      console.error('Failed to fetch customers:', error.message);
    }
  };

  // Fetch sales and customers
  const fetchData = async () => {
    try {
      const [salesRes, customersRes] = await Promise.all([
        fetch('/api/sales', { priority: 'high', cache: 'no-store' }),
        fetch('/api/customers', { priority: 'high', cache: 'no-store' })
      ]);

      if (salesRes.ok) {
        const data = await salesRes.json();
        const salesData = data.sales || [];
        setSales(salesData);
        setFilteredSales(salesData);

        // Cache the data
        try {
          sessionStorage.setItem(CACHE_KEYS.SALES, JSON.stringify(salesData));
          sessionStorage.setItem(CACHE_KEYS.CACHE_TIME, Date.now().toString());
        } catch (e) {}
      }

      if (customersRes.ok) {
        const data = await customersRes.json();
        setCustomers(data.customers || []);
      }
    } catch (error) {
      console.error('Failed to fetch data:', error.message);
    }
  };

  useEffect(() => {
    // Always fetch customers first
    fetchCustomers();

    // Check if we need to force refresh (e.g., after an update)
    const needsRefresh = sessionStorage.getItem('sales_needs_refresh');

    if (needsRefresh === 'true') {
      // Force refresh without cache
      sessionStorage.removeItem('sales_needs_refresh');
      fetchData();
    } else {
      // Normal load - try cache first
      const hasCachedData = loadCachedData();
      if (!hasCachedData) {
        fetchData();
      }
    }

    // Refresh data when page becomes visible or gains focus (e.g., after navigating back)
    const handleRefresh = () => {
      const needsRefresh = sessionStorage.getItem('sales_needs_refresh');
      if (needsRefresh === 'true') {
        sessionStorage.removeItem('sales_needs_refresh');
        fetchData();
      }
    };

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        handleRefresh();
      }
    };

    const handleFocus = () => {
      handleRefresh();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  // Apply filters
  useEffect(() => {
    let filtered = [...sales];

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(sale =>
        sale.sale_id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        sale.customer?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        sale.customer?.business_name?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Customer filter
    if (filterCustomer) {
      filtered = filtered.filter(sale => sale.customer_id === parseInt(filterCustomer));
    }

    // Status filter
    if (filterStatus) {
      filtered = filtered.filter(sale => sale.payment_status === filterStatus);
    }

    // Subscription filter
    if (filterSubscription) {
      filtered = filtered.filter(sale => sale.subscription_type === filterSubscription);
    }

    setFilteredSales(filtered);
    setCurrentPage(1);
  }, [searchQuery, filterCustomer, filterStatus, filterSubscription, sales]);

  // Calculate stats with memoization
  const { totalSales, totalRevenue, pendingSales, paidSales } = useMemo(() => {
    return {
      totalSales: sales.length,
      totalRevenue: sales.reduce((sum, s) => sum + (parseFloat(s.total_amount) || 0), 0),
      pendingSales: sales.filter(s => s.payment_status === 'pending').length,
      paidSales: sales.filter(s => s.payment_status === 'paid').length
    };
  }, [sales]);

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount || 0);
  };

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  // Get status badge
  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { bg: 'bg-yellow-100', text: 'text-yellow-800' },
      paid: { bg: 'bg-green-100', text: 'text-green-800' },
      partial: { bg: 'bg-blue-100', text: 'text-blue-800' },
      cancelled: { bg: 'bg-red-100', text: 'text-red-800' }
    };
    const config = statusConfig[status] || statusConfig.pending;
    return (
      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${config.bg} ${config.text} capitalize`}>
        {status}
      </span>
    );
  };

  // Get subscription badge
  const getSubscriptionBadge = (type) => {
    const typeConfig = {
      monthly: { bg: 'bg-purple-100', text: 'text-purple-800' },
      yearly: { bg: 'bg-indigo-100', text: 'text-indigo-800' },
      lifetime: { bg: 'bg-teal-100', text: 'text-teal-800' }
    };
    const config = typeConfig[type] || typeConfig.monthly;
    return (
      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${config.bg} ${config.text} capitalize`}>
        {type}
      </span>
    );
  };

  // Modal handlers
  const handleViewClick = (sale) => {
    setSelectedSale(sale);
    setShowViewModal(true);
  };

  const handleEditClick = (sale) => {
    // Store sale data in sessionStorage for instant loading
    try {
      sessionStorage.setItem(`edit_sale_data_${sale.id}`, JSON.stringify(sale));
      sessionStorage.setItem(`edit_sale_timestamp_${sale.id}`, Date.now().toString());
    } catch (e) {
      console.error('Failed to cache sale data:', e);
    }

    // Navigate to new sale order page with edit mode
    router.push(`/sales/new?edit=${sale.id}`);
  };

  const handleDeleteClick = (sale) => {
    setSelectedSale(sale);
    setShowDeleteModal(true);
  };

  const handleDeleteSuccess = () => {
    // Refresh data instantly
    return fetchData();
  };

  // Pagination with memoization
  const { totalPages, currentSales, startIndex, endIndex } = useMemo(() => {
    const pages = Math.ceil(filteredSales.length / itemsPerPage);
    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const current = filteredSales.slice(start, end);
    return { totalPages: pages, currentSales: current, startIndex: start, endIndex: end };
  }, [filteredSales, currentPage, itemsPerPage]);

  return (
    <div className="space-y-3 md:space-y-4 overflow-x-hidden">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-neutral-900">
              Sales History
            </h1>
            <p className="text-sm text-neutral-500 mt-1">
              View and manage all sale orders
            </p>
          </div>
          <button
            onClick={() => router.push('/sales/new')}
            className="flex items-center gap-2 px-4 py-2 bg-[#018790] text-white rounded-lg hover:bg-[#016970] transition-colors text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            New Sale Order
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-neutral-600 font-medium">Total Sales</p>
                <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">
                  {totalSales}
                </p>
              </div>
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
                <ShoppingCart className="w-4 h-4 md:w-5 md:h-5 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-neutral-600 font-medium">Total Revenue</p>
                <p className="text-lg md:text-xl font-bold text-neutral-900 mt-1">
                  {formatCurrency(totalRevenue)}
                </p>
              </div>
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
                <DollarSign className="w-4 h-4 md:w-5 md:h-5 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-neutral-600 font-medium">Pending</p>
                <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">
                  {pendingSales}
                </p>
              </div>
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
                <Clock className="w-4 h-4 md:w-5 md:h-5 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-neutral-600 font-medium">Paid</p>
                <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">
                  {paidSales}
                </p>
              </div>
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
                <CheckCircle className="w-4 h-4 md:w-5 md:h-5 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-neutral-200 p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
              <input
                type="text"
                placeholder="Search by ID, customer..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-3 py-2 text-sm border border-neutral-200 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
              />
            </div>

            {/* Customer Filter */}
            <SearchableSelect
              name="filterCustomer"
              value={filterCustomer}
              onChange={(e) => setFilterCustomer(e.target.value)}
              options={[
                { value: '', label: 'All Customers' },
                ...customers.map(c => ({
                  value: c.id,
                  label: c.business_name ? `${c.name} (${c.business_name})` : c.name
                }))
              ]}
              placeholder="All Customers"
            />

            {/* Status Filter */}
            <SearchableSelect
              name="filterStatus"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              options={[
                { value: '', label: 'All Status' },
                ...statusOptions
              ]}
              placeholder="All Status"
            />

            {/* Subscription Filter */}
            <SearchableSelect
              name="filterSubscription"
              value={filterSubscription}
              onChange={(e) => setFilterSubscription(e.target.value)}
              options={[
                { value: '', label: 'All Subscriptions' },
                ...subscriptionOptions
              ]}
              placeholder="All Subscriptions"
            />
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden">
          <div className="w-full overflow-x-auto">
            <table className="w-full">
              <thead className="bg-neutral-50 border-b border-neutral-200">
                <tr>
                  <th className="px-2 py-2.5 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Sale ID
                  </th>
                  <th className="px-2 py-2.5 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Customer
                  </th>
                  <th className="px-2 py-2.5 text-center text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Subscription
                  </th>
                  <th className="px-2 py-2.5 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Products
                  </th>
                  <th className="px-2 py-2.5 text-right text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Total
                  </th>
                  <th className="px-2 py-2.5 text-center text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Status
                  </th>
                  <th className="px-2 py-2.5 text-center text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Date
                  </th>
                  <th className="px-2 py-2.5 text-center text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {currentSales.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="px-4 py-8 text-center text-sm text-neutral-500">
                      No sales found
                    </td>
                  </tr>
                ) : (
                  currentSales.map((sale) => (
                    <tr key={sale.id} className="hover:bg-neutral-50 transition-colors">
                      <td className="px-2 py-2.5 text-sm font-medium text-[#018790] whitespace-nowrap">
                        {sale.sale_id}
                      </td>
                      <td className="px-2 py-2.5 whitespace-nowrap">
                        <div className="text-sm font-medium text-neutral-900">{sale.customer?.name || '-'}</div>
                        {sale.customer?.business_name && (
                          <div className="text-xs text-neutral-500">{sale.customer.business_name}</div>
                        )}
                      </td>
                      <td className="px-2 py-2.5 text-center whitespace-nowrap">
                        {getSubscriptionBadge(sale.subscription_type)}
                      </td>
                      <td className="px-2 py-2.5 text-sm text-neutral-600">
                        <div className="flex flex-col">
                          {sale.sale_items && sale.sale_items.length > 0 ? (
                            sale.sale_items.map((item, idx) => (
                              <span key={idx} className="text-xs whitespace-nowrap">
                                {item.product_name || item.hardware_name} {item.quantity > 1 ? `(x${item.quantity})` : ''}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-neutral-400">No items</span>
                          )}
                        </div>
                      </td>
                      <td className="px-2 py-2.5 text-sm font-medium text-neutral-900 text-right whitespace-nowrap">
                        {formatCurrency(sale.total_amount)}
                      </td>
                      <td className="px-2 py-2.5 text-center whitespace-nowrap">
                        {getStatusBadge(sale.payment_status)}
                      </td>
                      <td className="px-2 py-2.5 text-sm text-neutral-600 text-center whitespace-nowrap">
                        {formatDate(sale.created_at)}
                      </td>
                      <td className="px-2 py-2.5 text-sm whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleViewClick(sale)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                            title="View"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleEditClick(sale)}
                            className="p-1.5 text-green-600 hover:bg-green-50 rounded transition-colors"
                            title="Edit"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteClick(sale)}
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
            <div className="px-4 py-3 border-t border-neutral-200 flex items-center justify-between">
              <p className="text-sm text-neutral-600">
                Showing {startIndex + 1} to {Math.min(endIndex, filteredSales.length)} of {filteredSales.length} entries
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
      <ViewSaleModal
        isOpen={showViewModal}
        onClose={() => setShowViewModal(false)}
        sale={selectedSale}
      />

      <DeleteSaleModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onSuccess={handleDeleteSuccess}
        sale={selectedSale}
      />
    </div>
  );
}
