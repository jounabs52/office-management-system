'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Plus, Trash2, Save } from 'lucide-react';
import SearchableSelect from '@/components/SearchableSelect';
import AddCustomerQuickModal from './AddCustomerQuickModal';
import AddProductQuickModal from './AddProductQuickModal';
import AddHardwareQuickModal from './AddHardwareQuickModal';
import AddServiceQuickModal from './AddServiceQuickModal';

export default function NewSaleOrderContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get('edit');
  const isEditMode = !!editId;

  const [loading, setLoading] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [services, setServices] = useState([]);
  const [hardwareProducts, setHardwareProducts] = useState([]);
  const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [showAddServiceModal, setShowAddServiceModal] = useState(false);
  const [showAddHardwareModal, setShowAddHardwareModal] = useState(false);

  const [formData, setFormData] = useState({
    customer_id: '',
    discount: '',
    notes: ''
  });

  const [selectedProducts, setSelectedProducts] = useState([
    { id: Date.now(), product_id: '', product_name: '', quantity: 1, subscription_type: 'Monthly', unit_price: 0, total_price: 0 }
  ]);

  const [selectedServices, setSelectedServices] = useState([
    { id: Date.now(), service_id: '', service_name: '', quantity: 1, subscription_type: 'Monthly', unit_price: 0, total_price: 0 }
  ]);

  const [selectedHardware, setSelectedHardware] = useState([
    { id: Date.now(), hardware_id: '', hardware_name: '', quantity: 1, unit_price: 0, total_price: 0 }
  ]);

  // Subscription options for products (3 types: monthly, yearly, lifetime)
  const productSubscriptionOptions = ['Monthly', 'Yearly', 'Lifetime'];

  // Subscription options for services (5 types)
  const serviceSubscriptionOptions = ['Monthly', 'Semi-annually', 'Yearly', '2 Years', 'Lifetime'];

  // Helper function to convert subscription label to database field name
  const getSubscriptionFieldName = (subscriptionLabel) => {
    const mapping = {
      'Monthly': 'monthly',
      'Semi-annually': 'semiannually',
      'Yearly': 'yearly',
      '2 Years': 'two_years',
      'Lifetime': 'lifetime'
    };
    return mapping[subscriptionLabel] || 'monthly';
  };

  // Fetch customers, products, services, and hardware
  useEffect(() => {
    fetchAllData();
  }, []);

  // Fetch sale data when in edit mode
  useEffect(() => {
    const loadSaleData = (sale) => {
      // Pre-fill form data
      setFormData({
        customer_id: sale.customer_id || '',
        discount: sale.discount || '',
        notes: sale.notes || ''
      });

      // Load products
      if (sale.items && sale.items.length > 0) {
        setSelectedProducts(sale.items.map((item, index) => ({
          id: Date.now() + index,
          product_id: item.product_id || '',
          product_name: item.product_name || '',
          quantity: item.quantity || 1,
          subscription_type: item.subscription_type || 'Monthly',
          unit_price: item.unit_price || 0,
          total_price: item.total_price || 0
        })));
      }

      // Load services
      if (sale.service_items && sale.service_items.length > 0) {
        setSelectedServices(sale.service_items.map((item, index) => ({
          id: Date.now() + index + 1000,
          service_id: item.service_id || '',
          service_name: item.service_name || '',
          quantity: item.quantity || 1,
          subscription_type: item.subscription_type || 'Monthly',
          unit_price: item.unit_price || 0,
          total_price: item.total_price || 0
        })));
      }

      // Load hardware
      if (sale.hardware_items && sale.hardware_items.length > 0) {
        setSelectedHardware(sale.hardware_items.map((item, index) => ({
          id: Date.now() + index + 2000,
          hardware_id: item.hardware_id || '',
          hardware_name: item.hardware_name || '',
          quantity: item.quantity || 1,
          unit_price: item.unit_price || 0,
          total_price: item.total_price || 0
        })));
      }
    };

    if (!isEditMode || !editId) return;

    const fetchSaleData = async () => {
      try {
        const cachedData = sessionStorage.getItem(`edit_sale_data_${editId}`);
        const cacheTimestamp = sessionStorage.getItem(`edit_sale_timestamp_${editId}`);

        if (cachedData && cacheTimestamp) {
          const cacheAge = Date.now() - parseInt(cacheTimestamp);
          if (cacheAge < 5 * 60 * 1000) {
            const sale = JSON.parse(cachedData);
            loadSaleData(sale);

            sessionStorage.removeItem(`edit_sale_data_${editId}`);
            sessionStorage.removeItem(`edit_sale_timestamp_${editId}`);

            fetch(`/api/sales/${editId}`, { cache: 'no-store' })
              .then(res => res.json())
              .then(data => {
                if (data.sale) {
                  loadSaleData(data.sale);
                }
              })
              .catch(err => console.error('Background fetch error:', err));

            return;
          }
        }
      } catch (e) {
        console.error('Cache read error:', e);
      }

      try {
        const response = await fetch(`/api/sales/${editId}`, { cache: 'no-store' });
        if (response.ok) {
          const data = await response.json();
          loadSaleData(data.sale);
        } else {
          alert('Failed to load sale data');
          router.push('/sales');
        }
      } catch (error) {
        console.error('Error fetching sale:', error);
        alert('Failed to load sale data');
        router.push('/sales');
      }
    };

    fetchSaleData();
  }, [isEditMode, editId, router]);

  const fetchAllData = async () => {
    try {
      const [customersRes, productsRes, servicesRes, hardwareRes] = await Promise.all([
        fetch('/api/customers', { cache: 'no-store' }),
        fetch('/api/products?is_active=true', { cache: 'no-store' }),
        fetch('/api/services?status=active', { cache: 'no-store' }),
        fetch('/api/hardware?status=active', { cache: 'no-store' })
      ]);

      if (customersRes.ok) {
        const data = await customersRes.json();
        setCustomers(data.customers || []);
      }

      if (productsRes.ok) {
        const data = await productsRes.json();
        setProducts(data.products || []);
      }

      if (servicesRes.ok) {
        const data = await servicesRes.json();
        setServices(data.services || []);
      }

      if (hardwareRes.ok) {
        const data = await hardwareRes.json();
        setHardwareProducts(data.hardware || []);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  // Calculate totals
  const productsSubtotal = selectedProducts.reduce((sum, item) => sum + (parseFloat(item.total_price) || 0), 0);
  const servicesSubtotal = selectedServices.reduce((sum, item) => sum + (parseFloat(item.total_price) || 0), 0);
  const hardwareSubtotal = selectedHardware.reduce((sum, item) => sum + (parseFloat(item.total_price) || 0), 0);
  const subtotal = productsSubtotal + servicesSubtotal + hardwareSubtotal;
  const discountAmount = parseFloat(formData.discount) || 0;
  const totalAmount = subtotal - discountAmount;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleProductChange = (index, field, value) => {
    setSelectedProducts(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };

      if (field === 'product_id' && value) {
        const product = products.find(p => p.id === parseInt(value));
        if (product) {
          const subscriptionType = updated[index].subscription_type || 'Monthly';
          const fieldName = getSubscriptionFieldName(subscriptionType);
          const priceField = `${fieldName}_price`;
          const unitPrice = parseFloat(product[priceField]) || 0;
          updated[index].product_name = product.name;
          updated[index].unit_price = unitPrice;
          updated[index].total_price = unitPrice * (updated[index].quantity || 1);
        }
      }

      if (field === 'subscription_type' && updated[index].product_id) {
        const product = products.find(p => p.id === parseInt(updated[index].product_id));
        if (product) {
          const fieldName = getSubscriptionFieldName(value);
          const priceField = `${fieldName}_price`;
          const unitPrice = parseFloat(product[priceField]) || 0;
          updated[index].unit_price = unitPrice;
          updated[index].total_price = unitPrice * (updated[index].quantity || 1);
        }
      }

      if (field === 'quantity') {
        updated[index].total_price = (parseFloat(updated[index].unit_price) || 0) * (parseInt(value) || 1);
      }

      return updated;
    });
  };

  const addProductRow = () => {
    setSelectedProducts(prev => [
      ...prev,
      { id: Date.now(), product_id: '', product_name: '', quantity: 1, subscription_type: 'Monthly', unit_price: 0, total_price: 0 }
    ]);
  };

  const removeProductRow = (index) => {
    setSelectedProducts(prev => prev.filter((_, i) => i !== index));
  };

  const handleServiceChange = (index, field, value) => {
    setSelectedServices(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };

      if (field === 'service_id' && value) {
        const service = services.find(s => s.id === parseInt(value));
        if (service) {
          const subscriptionType = updated[index].subscription_type || 'Monthly';
          const fieldName = getSubscriptionFieldName(subscriptionType);
          const priceField = `${fieldName}_price`;
          const unitPrice = parseFloat(service[priceField]) || 0;
          updated[index].service_name = service.service_name;
          updated[index].unit_price = unitPrice;
          updated[index].total_price = unitPrice * (updated[index].quantity || 1);
        }
      }

      if (field === 'subscription_type' && updated[index].service_id) {
        const service = services.find(s => s.id === parseInt(updated[index].service_id));
        if (service) {
          const fieldName = getSubscriptionFieldName(value);
          const priceField = `${fieldName}_price`;
          const unitPrice = parseFloat(service[priceField]) || 0;
          updated[index].unit_price = unitPrice;
          updated[index].total_price = unitPrice * (updated[index].quantity || 1);
        }
      }

      if (field === 'quantity') {
        updated[index].total_price = (parseFloat(updated[index].unit_price) || 0) * (parseInt(value) || 1);
      }

      return updated;
    });
  };

  const addServiceRow = () => {
    setSelectedServices(prev => [
      ...prev,
      { id: Date.now(), service_id: '', service_name: '', quantity: 1, subscription_type: 'Monthly', unit_price: 0, total_price: 0 }
    ]);
  };

  const removeServiceRow = (index) => {
    setSelectedServices(prev => prev.filter((_, i) => i !== index));
  };

  const handleHardwareChange = (index, field, value) => {
    setSelectedHardware(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };

      if (field === 'hardware_id' && value) {
        const hardware = hardwareProducts.find(h => h.id === parseInt(value));
        if (hardware) {
          updated[index].hardware_name = hardware.hardware_name;
          if (!updated[index].unit_price) {
            updated[index].unit_price = 0;
          }
          updated[index].total_price = (parseFloat(updated[index].unit_price) || 0) * (updated[index].quantity || 1);
        }
      }

      if (field === 'quantity') {
        updated[index].total_price = (parseFloat(updated[index].unit_price) || 0) * (parseInt(value) || 1);
      }

      if (field === 'unit_price') {
        const unitPrice = parseFloat(value) || 0;
        updated[index].total_price = unitPrice * (updated[index].quantity || 1);
      }

      return updated;
    });
  };

  const addHardwareRow = () => {
    setSelectedHardware(prev => [
      ...prev,
      { id: Date.now(), hardware_id: '', hardware_name: '', quantity: 1, unit_price: 0, total_price: 0 }
    ]);
  };

  const removeHardwareRow = (index) => {
    setSelectedHardware(prev => prev.filter((_, i) => i !== index));
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount || 0);
  };

  const handleCustomerAdded = (newCustomer) => {
    setCustomers(prev => [newCustomer, ...prev]);
    setFormData(prev => ({ ...prev, customer_id: newCustomer.id }));
  };

  const handleProductAdded = (newProduct) => {
    setProducts(prev => [newProduct, ...prev]);

    // Find the first empty product row
    const emptyRowIndex = selectedProducts.findIndex(p => !p.product_id);

    if (emptyRowIndex !== -1) {
      // If there's an empty row, select the product in that row
      handleProductChange(emptyRowIndex, 'product_id', newProduct.id);
    } else {
      // If no empty row exists, add a new row with the new product selected
      const subscriptionType = 'Monthly';
      const fieldName = getSubscriptionFieldName(subscriptionType);
      const priceField = `${fieldName}_price`;
      const unitPrice = parseFloat(newProduct[priceField]) || 0;

      setSelectedProducts(prev => [
        ...prev,
        {
          id: Date.now(),
          product_id: newProduct.id,
          product_name: newProduct.name,
          quantity: 1,
          subscription_type: subscriptionType,
          unit_price: unitPrice,
          total_price: unitPrice
        }
      ]);
    }
  };

  const handleServiceAdded = (newService) => {
    setServices(prev => [newService, ...prev]);

    // Find the first empty service row
    const emptyRowIndex = selectedServices.findIndex(s => !s.service_id);

    if (emptyRowIndex !== -1) {
      // If there's an empty row, select the service in that row
      handleServiceChange(emptyRowIndex, 'service_id', newService.id);
    } else {
      // If no empty row exists, add a new row with the new service selected
      const subscriptionType = 'Monthly';
      const fieldName = getSubscriptionFieldName(subscriptionType);
      const priceField = `${fieldName}_price`;
      const unitPrice = parseFloat(newService[priceField]) || 0;

      setSelectedServices(prev => [
        ...prev,
        {
          id: Date.now(),
          service_id: newService.id,
          service_name: newService.service_name,
          quantity: 1,
          subscription_type: subscriptionType,
          unit_price: unitPrice,
          total_price: unitPrice
        }
      ]);
    }
  };

  const handleHardwareAdded = (newHardware) => {
    setHardwareProducts(prev => [newHardware, ...prev]);

    // Find the first empty hardware row
    const emptyRowIndex = selectedHardware.findIndex(h => !h.hardware_id);

    if (emptyRowIndex !== -1) {
      // If there's an empty row, select the hardware in that row
      handleHardwareChange(emptyRowIndex, 'hardware_id', newHardware.id);
    } else {
      // If no empty row exists, add a new row with the new hardware selected
      setSelectedHardware(prev => [
        ...prev,
        {
          id: Date.now(),
          hardware_id: newHardware.id,
          hardware_name: newHardware.hardware_name,
          quantity: 1,
          unit_price: 0,
          total_price: 0
        }
      ]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.customer_id) {
      alert('Please select a customer');
      return;
    }

    const validProductItems = selectedProducts.filter(p => p.product_id);
    const validServiceItems = selectedServices.filter(s => s.service_id);
    const validHardwareItems = selectedHardware.filter(h => h.hardware_id);

    if (validProductItems.length === 0 && validServiceItems.length === 0 && validHardwareItems.length === 0) {
      alert('Please add at least one product, service, or hardware item');
      return;
    }

    // Determine the subscription type for the sale (use first product or service subscription type)
    let saleSubscriptionType = 'monthly'; // default
    if (validProductItems.length > 0) {
      saleSubscriptionType = getSubscriptionFieldName(validProductItems[0].subscription_type);
    } else if (validServiceItems.length > 0) {
      saleSubscriptionType = getSubscriptionFieldName(validServiceItems[0].subscription_type);
    }

    setLoading(true);
    try {
      const url = isEditMode ? `/api/sales/${editId}` : '/api/sales';
      const method = isEditMode ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_id: formData.customer_id,
          subscription_type: saleSubscriptionType,
          items: validProductItems.map(item => ({
            ...item,
            subscription_type: getSubscriptionFieldName(item.subscription_type)
          })),
          service_items: validServiceItems.map(item => ({
            ...item,
            subscription_type: getSubscriptionFieldName(item.subscription_type)
          })),
          hardware_items: validHardwareItems,
          discount: formData.discount,
          notes: formData.notes
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || `Failed to ${isEditMode ? 'update' : 'create'} sale`);
      }

      try {
        sessionStorage.removeItem('cached_sales_history');
        sessionStorage.removeItem('sales_cache_time');
        sessionStorage.setItem('sales_needs_refresh', 'true');
      } catch (e) {
        console.error('Failed to clear cache:', e);
      }

      router.push('/sales');
    } catch (error) {
      console.error(`Error ${isEditMode ? 'updating' : 'creating'} sale:`, error);
      alert(error.message || `Failed to ${isEditMode ? 'update' : 'create'} sale`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pr-4 pt-4 pb-4 h-[calc(100vh-0px)] overflow-hidden">
      <div className="h-full flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push('/sales')}
              className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-4 h-4 text-gray-600" />
            </button>
            <div>
              <h1 className="text-lg font-bold text-neutral-900">
                {isEditMode ? 'Edit Sale Order' : 'New Sale Order'}
              </h1>
              <p className="text-xs text-neutral-500">
                {isEditMode ? 'Update sale order details' : 'Create a new sale order'}
              </p>
            </div>
          </div>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#018790] text-white rounded-lg hover:bg-[#016970] text-sm font-medium disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            {loading ? 'Saving...' : isEditMode ? 'Update Order' : 'Save Order'}
          </button>
        </div>

        {/* Form Content */}
        <form onSubmit={handleSubmit} className="flex-1 grid grid-cols-3 gap-3 min-h-0">
          {/* Left Column - Order Details & Items */}
          <div className="col-span-2 flex flex-col gap-3 min-h-0 overflow-visible">
            {/* Order Details */}
            <div className="bg-white rounded-lg border border-neutral-200 p-3">
              <h2 className="text-sm font-semibold text-gray-800 mb-2 pb-1.5 border-b border-[#018790]">
                Order Details
              </h2>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Customer <span className="text-red-500">*</span>
                </label>
                <SearchableSelect
                  name="customer_id"
                  value={formData.customer_id}
                  onChange={handleInputChange}
                  options={[
                    { value: '', label: 'Select Customer' },
                    ...customers.filter(c => c && c.id).map(c => ({
                      value: c.id,
                      label: c.business_name ? `${c.name} (${c.business_name})` : c.name
                    }))
                  ]}
                  placeholder="Search customers..."
                  showAddButton={true}
                  addButtonLabel="Add Customer"
                  onAddClick={() => setShowAddCustomerModal(true)}
                />
              </div>
            </div>

            {/* Products */}
            <div className="bg-white rounded-lg border border-neutral-200 p-3 flex-1 flex flex-col min-h-0 overflow-visible">
              <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-[#018790]">
                <h2 className="text-sm font-semibold text-gray-800">Products</h2>
                <button
                  type="button"
                  onClick={addProductRow}
                  className="flex items-center gap-1 px-2 py-1 bg-[#018790] text-white rounded text-xs font-medium hover:bg-[#016970]"
                >
                  <Plus className="w-3 h-3" />
                  Add
                </button>
              </div>

              <div className="flex-1 overflow-y-auto overflow-x-visible space-y-2 pr-1" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                <style jsx>{`.overflow-y-auto::-webkit-scrollbar { display: none; }`}</style>
                {selectedProducts.map((item, index) => (
                  <div key={item.id} className="grid grid-cols-12 gap-2 items-center p-2 bg-gray-50 rounded">
                    <div className="col-span-4">
                      <SearchableSelect
                        name={`product_${index}`}
                        value={item.product_id}
                        onChange={(e) => handleProductChange(index, 'product_id', e.target.value)}
                        options={[
                          { value: '', label: 'Select Product' },
                          ...products.filter(p => p && p.id).map(p => ({ value: p.id, label: p.name }))
                        ]}
                        placeholder="Product..."
                        showAddButton={true}
                        addButtonLabel="Add Product"
                        onAddClick={() => setShowAddProductModal(true)}
                      />
                    </div>
                    <div className="col-span-1">
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => handleProductChange(index, 'quantity', e.target.value)}
                        className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-[#018790]"
                        placeholder="Qty"
                      />
                    </div>
                    <div className="col-span-2">
                      <select
                        value={item.subscription_type}
                        onChange={(e) => handleProductChange(index, 'subscription_type', e.target.value)}
                        className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-[#018790]"
                      >
                        {productSubscriptionOptions.map(option => (
                          <option key={option} value={option}>{option}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-2">
                      <input
                        type="text"
                        value={formatCurrency(item.unit_price)}
                        readOnly
                        className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded bg-gray-100"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="text"
                        value={formatCurrency(item.total_price)}
                        readOnly
                        className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded bg-gray-100 font-medium text-[#018790]"
                      />
                    </div>
                    <div className="col-span-1 flex justify-center">
                      <button
                        type="button"
                        onClick={() => removeProductRow(index)}
                        className="p-1 text-red-500 hover:bg-red-50 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Services */}
            <div className="bg-white rounded-lg border border-neutral-200 p-3 flex-1 flex flex-col min-h-0 overflow-visible">
              <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-[#018790]">
                <h2 className="text-sm font-semibold text-gray-800">Services</h2>
                <button
                  type="button"
                  onClick={addServiceRow}
                  className="flex items-center gap-1 px-2 py-1 bg-[#018790] text-white rounded text-xs font-medium hover:bg-[#016970]"
                >
                  <Plus className="w-3 h-3" />
                  Add
                </button>
              </div>

              <div className="flex-1 overflow-y-auto overflow-x-visible space-y-2 pr-1" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                <style jsx>{`.overflow-y-auto::-webkit-scrollbar { display: none; }`}</style>
                {selectedServices.map((item, index) => (
                  <div key={item.id} className="grid grid-cols-12 gap-2 items-center p-2 bg-gray-50 rounded">
                    <div className="col-span-4">
                      <SearchableSelect
                        name={`service_${index}`}
                        value={item.service_id}
                        onChange={(e) => handleServiceChange(index, 'service_id', e.target.value)}
                        options={[
                          { value: '', label: 'Select Service' },
                          ...services.filter(s => s && s.id).map(s => ({ value: s.id, label: s.service_name }))
                        ]}
                        placeholder="Service..."
                        showAddButton={true}
                        addButtonLabel="Add Service"
                        onAddClick={() => setShowAddServiceModal(true)}
                      />
                    </div>
                    <div className="col-span-1">
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => handleServiceChange(index, 'quantity', e.target.value)}
                        className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-[#018790]"
                        placeholder="Qty"
                      />
                    </div>
                    <div className="col-span-2">
                      <select
                        value={item.subscription_type}
                        onChange={(e) => handleServiceChange(index, 'subscription_type', e.target.value)}
                        className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-[#018790]"
                      >
                        {serviceSubscriptionOptions.map(option => (
                          <option key={option} value={option}>{option}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-2">
                      <input
                        type="text"
                        value={formatCurrency(item.unit_price)}
                        readOnly
                        className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded bg-gray-100"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="text"
                        value={formatCurrency(item.total_price)}
                        readOnly
                        className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded bg-gray-100 font-medium text-[#018790]"
                      />
                    </div>
                    <div className="col-span-1 flex justify-center">
                      <button
                        type="button"
                        onClick={() => removeServiceRow(index)}
                        className="p-1 text-red-500 hover:bg-red-50 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Hardware */}
            <div className="bg-white rounded-lg border border-neutral-200 p-3 flex-1 flex flex-col min-h-0 overflow-visible">
              <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-[#018790]">
                <h2 className="text-sm font-semibold text-gray-800">Hardware</h2>
                <button
                  type="button"
                  onClick={addHardwareRow}
                  className="flex items-center gap-1 px-2 py-1 bg-[#018790] text-white rounded text-xs font-medium hover:bg-[#016970]"
                >
                  <Plus className="w-3 h-3" />
                  Add
                </button>
              </div>

              <div className="flex-1 overflow-y-auto overflow-x-visible space-y-2 pr-1" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                <style jsx>{`.overflow-y-auto::-webkit-scrollbar { display: none; }`}</style>
                {selectedHardware.map((item, index) => (
                  <div key={item.id} className="grid grid-cols-12 gap-2 items-center p-2 bg-gray-50 rounded">
                    <div className="col-span-5">
                      <SearchableSelect
                        name={`hardware_${index}`}
                        value={item.hardware_id}
                        onChange={(e) => handleHardwareChange(index, 'hardware_id', e.target.value)}
                        options={[
                          { value: '', label: 'Select Hardware' },
                          ...hardwareProducts.filter(h => h && h.id).map(h => ({ value: h.id, label: h.hardware_name }))
                        ]}
                        placeholder="Hardware..."
                        showAddButton={true}
                        addButtonLabel="Add Hardware"
                        onAddClick={() => setShowAddHardwareModal(true)}
                        dropDirection="up"
                      />
                    </div>
                    <div className="col-span-1">
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => handleHardwareChange(index, 'quantity', e.target.value)}
                        className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-[#018790]"
                        placeholder="Qty"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.unit_price}
                        onChange={(e) => handleHardwareChange(index, 'unit_price', e.target.value)}
                        className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-[#018790]"
                        placeholder="Price"
                      />
                    </div>
                    <div className="col-span-3">
                      <input
                        type="text"
                        value={formatCurrency(item.total_price)}
                        readOnly
                        className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded bg-gray-100 font-medium text-[#018790]"
                      />
                    </div>
                    <div className="col-span-1 flex justify-center">
                      <button
                        type="button"
                        onClick={() => removeHardwareRow(index)}
                        className="p-1 text-red-500 hover:bg-red-50 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column - Summary */}
          <div className="flex flex-col gap-3">
            {/* Order Summary */}
            <div className="bg-white rounded-lg border border-neutral-200 p-3">
              <h2 className="text-sm font-semibold text-gray-800 mb-2 pb-1.5 border-b border-[#018790]">
                Order Summary
              </h2>

              <div className="space-y-2">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Discount</label>
                  <input
                    type="number"
                    name="discount"
                    value={formData.discount}
                    onChange={handleInputChange}
                    min="0"
                    placeholder="0"
                    className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-1 focus:ring-[#018790]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Notes</label>
                  <input
                    type="text"
                    name="notes"
                    value={formData.notes}
                    onChange={handleInputChange}
                    placeholder="Optional notes..."
                    className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-1 focus:ring-[#018790]"
                  />
                </div>
              </div>

              {/* Totals */}
              <div className="mt-3 pt-3 border-t border-gray-200 space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-600">Products:</span>
                  <span className="font-medium">{formatCurrency(productsSubtotal)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-600">Services:</span>
                  <span className="font-medium">{formatCurrency(servicesSubtotal)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-600">Hardware:</span>
                  <span className="font-medium">{formatCurrency(hardwareSubtotal)}</span>
                </div>
                <div className="flex justify-between text-xs pt-1.5 border-t border-gray-200">
                  <span className="text-gray-600">Subtotal:</span>
                  <span className="font-medium">{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-600">Discount:</span>
                  <span className="font-medium text-red-600">-{formatCurrency(discountAmount)}</span>
                </div>
                <div className="flex justify-between text-sm pt-2 border-t border-gray-200">
                  <span className="font-semibold">Total:</span>
                  <span className="font-bold text-[#018790]">{formatCurrency(totalAmount)}</span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => router.push('/sales')}
                className="flex-1 px-3 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 px-3 py-2 bg-[#018790] text-white rounded-lg hover:bg-[#016970] text-sm font-medium disabled:opacity-50"
              >
                {loading ? 'Saving...' : 'Create'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Modals */}
      <AddProductQuickModal
        isOpen={showAddProductModal}
        onClose={() => setShowAddProductModal(false)}
        onSuccess={handleProductAdded}
      />

      <AddServiceQuickModal
        isOpen={showAddServiceModal}
        onClose={() => setShowAddServiceModal(false)}
        onSuccess={handleServiceAdded}
      />

      <AddHardwareQuickModal
        isOpen={showAddHardwareModal}
        onClose={() => setShowAddHardwareModal(false)}
        onSuccess={handleHardwareAdded}
      />

      <AddCustomerQuickModal
        isOpen={showAddCustomerModal}
        onClose={() => setShowAddCustomerModal(false)}
        onSuccess={handleCustomerAdded}
      />
    </div>
  );
}
