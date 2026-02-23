'use client';

import { useState, useEffect, useMemo } from 'react';
import { Plus, Eye, Pencil, Trash2, Search, Package, CheckCircle, XCircle } from 'lucide-react';
import AddProjectModal from './AddProjectModal';
import EditProjectModal from './EditProjectModal';
import ViewProjectModal from './ViewProjectModal';
import DeleteProjectModal from './DeleteProjectModal';
import SearchableSelect from '@/components/SearchableSelect';
import { TableLoadingSpinner } from '@/components/ui/LoadingSpinner';

// Cache keys for sessionStorage
const CACHE_KEYS = {
  PRODUCTS: 'cached_products_page',
  CACHE_TIME: 'products_cache_time'
};

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export default function ProjectsContent() {
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 7;

  // Category options
  const categoryOptions = [
    { value: 'SaaS', label: 'SaaS' },
    { value: 'Mobile App', label: 'Mobile App' },
    { value: 'AI Tool', label: 'AI Tool' },
    { value: 'Custom Software', label: 'Custom Software' }
  ];

  // Status options
  const statusOptions = [
    { value: 'true', label: 'Active' },
    { value: 'false', label: 'Inactive' }
  ];

  // Load cached data immediately for faster initial render
  const loadCachedData = () => {
    try {
      const cachedProducts = sessionStorage.getItem(CACHE_KEYS.PRODUCTS);
      const cacheTime = sessionStorage.getItem(CACHE_KEYS.CACHE_TIME);

      const isCacheValid = cacheTime && (Date.now() - parseInt(cacheTime)) < CACHE_DURATION;

      if (isCacheValid && cachedProducts) {
        const prods = JSON.parse(cachedProducts);
        setProducts(prods);
        setFilteredProducts(prods);
        setLoading(false);
        return true;
      }
      return false;
    } catch (e) {
      console.log('Cache load error:', e);
      return false;
    }
  };

  // Fetch products
  const fetchProducts = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      const response = await fetch('/api/products', { priority: 'high', cache: 'no-store' });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch products');
      }

      const data = await response.json();
      const prods = data.products || [];
      setProducts(prods);
      setFilteredProducts(prods);

      // Cache the data
      try {
        sessionStorage.setItem(CACHE_KEYS.PRODUCTS, JSON.stringify(prods));
        sessionStorage.setItem(CACHE_KEYS.CACHE_TIME, Date.now().toString());
      } catch (e) {}
    } catch (error) {
      console.error('Failed to fetch products:', error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const hasCachedData = loadCachedData();
    fetchProducts(!hasCachedData);
  }, []);

  // Apply filters
  useEffect(() => {
    let filtered = [...products];

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(product =>
        product.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.category?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Category filter
    if (filterCategory) {
      filtered = filtered.filter(product => product.category === filterCategory);
    }

    // Status filter
    if (filterStatus !== '') {
      const isActive = filterStatus === 'true';
      filtered = filtered.filter(product => product.is_active === isActive);
    }

    setFilteredProducts(filtered);
    setCurrentPage(1);
  }, [searchQuery, filterCategory, filterStatus, products]);

  // Calculate stats - memoized for performance
  const { totalProducts, activeProducts, inactiveProducts } = useMemo(() => {
    return {
      totalProducts: products.length,
      activeProducts: products.filter(p => p.is_active === true).length,
      inactiveProducts: products.filter(p => p.is_active === false).length
    };
  }, [products]);

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount || 0);
  };

  // Modal handlers
  const handleAddClick = () => {
    setShowAddModal(true);
  };

  const handleViewClick = (product) => {
    setSelectedProduct(product);
    setShowViewModal(true);
  };

  const handleEditClick = (product) => {
    setSelectedProduct(product);
    setShowEditModal(true);
  };

  const handleDeleteClick = (product) => {
    setSelectedProduct(product);
    setShowDeleteModal(true);
  };

  const handleSuccess = () => {
    return fetchProducts(false); // Don't show loading spinner
  };

  // Pagination - memoized for performance
  const { totalPages, currentProducts, startIndex, endIndex } = useMemo(() => {
    const pages = Math.ceil(filteredProducts.length / itemsPerPage);
    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const current = filteredProducts.slice(start, end);
    return { totalPages: pages, currentProducts: current, startIndex: start, endIndex: end };
  }, [filteredProducts, currentPage, itemsPerPage]);

  return (
    <div className="space-y-3 md:space-y-4 overflow-x-hidden">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-neutral-900">
              Products
            </h1>
            <p className="text-sm text-neutral-500 mt-1">
              Manage software products and pricing
            </p>
          </div>
          <button
            onClick={handleAddClick}
            className="flex items-center gap-2 px-4 py-2 bg-[#018790] text-white rounded-lg hover:bg-[#016970] transition-colors text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            Add Product
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
          <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-neutral-600 font-medium">Total Products</p>
                <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">
                  {totalProducts}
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
                  {activeProducts}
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
                  {inactiveProducts}
                </p>
              </div>
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
                <XCircle className="w-4 h-4 md:w-5 md:h-5 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-neutral-200 p-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
              <input
                type="text"
                placeholder="Search by name, description..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-3 py-2 text-sm border border-neutral-200 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
              />
            </div>

            {/* Category Filter */}
            <SearchableSelect
              name="filterCategory"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              options={[
                { value: '', label: 'All Categories' },
                ...categoryOptions
              ]}
              placeholder="All Categories"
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
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden">
          <style jsx>{`
            .scrollbar-hide::-webkit-scrollbar {
              display: none;
            }
            .scrollbar-hide {
              -ms-overflow-style: none;
              scrollbar-width: none;
            }
          `}</style>
          <div className="overflow-x-auto scrollbar-hide" style={{ maxWidth: '100%' }}>
            <table className="min-w-full" style={{ width: 'max-content' }}>
              <thead className="bg-neutral-50 border-b border-neutral-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Product Name
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Category
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Monthly Price
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Yearly Price
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Lifetime Price
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Status
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {loading ? (
                  <TableLoadingSpinner colSpan={7} />
                ) : currentProducts.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-4 py-8 text-center text-sm text-neutral-500">
                      No products found
                    </td>
                  </tr>
                ) : (
                  currentProducts.map((product) => (
                    <tr key={product.id} className="hover:bg-neutral-50 transition-colors">
                      <td className="px-4 py-3 text-sm font-medium text-neutral-900 whitespace-nowrap">
                        {product.name}
                      </td>
                      <td className="px-4 py-3 text-sm text-neutral-600 whitespace-nowrap">
                        {product.category || '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-neutral-600 text-right whitespace-nowrap">
                        {product.monthly_price > 0 ? formatCurrency(product.monthly_price) : '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-neutral-600 text-right whitespace-nowrap">
                        {product.yearly_price > 0 ? formatCurrency(product.yearly_price) : '-'}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-[#018790] text-right whitespace-nowrap">
                        {product.lifetime_price > 0 ? formatCurrency(product.lifetime_price) : '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            product.is_active
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {product.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm whitespace-nowrap">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleViewClick(product)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                            title="View"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleEditClick(product)}
                            className="p-1.5 text-green-600 hover:bg-green-50 rounded transition-colors"
                            title="Edit"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteClick(product)}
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
                Showing {startIndex + 1} to {Math.min(endIndex, filteredProducts.length)} of {filteredProducts.length} entries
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
      <AddProjectModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={handleSuccess}
      />

      <EditProjectModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        onSuccess={handleSuccess}
        product={selectedProduct}
      />

      <ViewProjectModal
        isOpen={showViewModal}
        onClose={() => setShowViewModal(false)}
        product={selectedProduct}
      />

      <DeleteProjectModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onSuccess={handleSuccess}
        product={selectedProduct}
      />
    </div>
  );
}
