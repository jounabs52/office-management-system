'use client';

import { useState, useEffect, useMemo } from 'react';
import { Plus, Eye, Pencil, Trash2, Search, Users, UserCheck, Clock, UserX, FileDown } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import AddEmployeeModal from './AddEmployeeModal';
import EditEmployeeModal from './EditEmployeeModal';
import ViewEmployeeModal from './ViewEmployeeModal';
import DeleteEmployeeModal from './DeleteEmployeeModal';
import SearchableSelect from '@/components/SearchableSelect';
import ExportEmployeePdfButton from './ExportEmployeePdfButton';
import { TableLoadingSpinner } from '@/components/ui/LoadingSpinner';

// Cache keys for sessionStorage
const CACHE_KEYS = {
  EMPLOYEES: 'cached_employees',
  DEPARTMENTS: 'cached_departments',
  DESIGNATIONS: 'cached_designations',
  CACHE_TIME: 'employees_cache_time'
};

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export default function EmployeesContent() {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [filteredEmployees, setFilteredEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDepartment, setFilterDepartment] = useState('');
  const [filterDesignation, setFilterDesignation] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 7;

  // Load cached data immediately for faster initial render
  const loadCachedData = () => {
    try {
      const cachedEmployees = sessionStorage.getItem(CACHE_KEYS.EMPLOYEES);
      const cachedDepartments = sessionStorage.getItem(CACHE_KEYS.DEPARTMENTS);
      const cachedDesignations = sessionStorage.getItem(CACHE_KEYS.DESIGNATIONS);
      const cacheTime = sessionStorage.getItem(CACHE_KEYS.CACHE_TIME);

      const isCacheValid = cacheTime && (Date.now() - parseInt(cacheTime)) < CACHE_DURATION;

      if (isCacheValid && cachedEmployees) {
        const emps = JSON.parse(cachedEmployees);
        setEmployees(emps);
        setFilteredEmployees(emps);
        setLoading(false); // Show content immediately from cache
        if (cachedDepartments) setDepartments(JSON.parse(cachedDepartments));
        if (cachedDesignations) setDesignations(JSON.parse(cachedDesignations));
        return true; // Cache was valid and loaded
      }
      if (cachedDepartments) setDepartments(JSON.parse(cachedDepartments));
      if (cachedDesignations) setDesignations(JSON.parse(cachedDesignations));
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
      const [employeesRes, departmentsRes, designationsRes] = await Promise.all([
        fetch('/api/employees', { priority: 'high', cache: 'no-store' }),
        fetch('/api/departments', { priority: 'high', cache: 'no-store' }),
        fetch('/api/designations', { priority: 'high', cache: 'no-store' })
      ]);

      const [employeesData, departmentsData, designationsData] = await Promise.all([
        employeesRes.ok ? employeesRes.json() : { employees: [] },
        departmentsRes.ok ? departmentsRes.json() : { departments: [] },
        designationsRes.ok ? designationsRes.json() : { designations: [] }
      ]);

      const emps = employeesData.employees || [];
      const depts = departmentsData.departments || [];
      const desigs = designationsData.designations || [];

      setEmployees(emps);
      setFilteredEmployees(emps);
      setDepartments(depts);
      setDesignations(desigs);

      // Cache the data
      try {
        sessionStorage.setItem(CACHE_KEYS.EMPLOYEES, JSON.stringify(emps));
        sessionStorage.setItem(CACHE_KEYS.DEPARTMENTS, JSON.stringify(depts));
        sessionStorage.setItem(CACHE_KEYS.DESIGNATIONS, JSON.stringify(desigs));
        sessionStorage.setItem(CACHE_KEYS.CACHE_TIME, Date.now().toString());
      } catch (e) {
        console.log('Cache save error:', e);
      }
    } catch (error) {
      console.error('Failed to fetch data:', error.message);
    } finally {
      setLoading(false);
    }
  };

  // Fetch employees only (for refresh after CRUD operations)
  const fetchEmployees = async () => {
    try {
      const response = await fetch('/api/employees', { priority: 'high', cache: 'no-store' });
      if (response.ok) {
        const data = await response.json();
        const emps = data.employees || [];
        setEmployees(emps);
        setFilteredEmployees(emps);
        // Update cache
        try {
          sessionStorage.setItem(CACHE_KEYS.EMPLOYEES, JSON.stringify(emps));
          sessionStorage.setItem(CACHE_KEYS.CACHE_TIME, Date.now().toString());
        } catch (e) {
          console.log('Cache update error:', e);
        }
      }
    } catch (error) {
      console.error('Failed to fetch employees:', error.message);
    }
  };

  useEffect(() => {
    const hasCachedData = loadCachedData(); // Load cached data immediately for faster initial render
    fetchAllData(!hasCachedData); // Fetch fresh data - show loading only if no cache
  }, []);

  // Apply filters
  useEffect(() => {
    let filtered = [...employees];

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(employee =>
        employee.first_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        employee.last_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        employee.employee_id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        employee.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        employee.phone?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Department filter
    if (filterDepartment) {
      filtered = filtered.filter(employee => employee.department_id === parseInt(filterDepartment));
    }

    // Designation filter
    if (filterDesignation) {
      filtered = filtered.filter(employee => employee.designation_id === parseInt(filterDesignation));
    }

    // Status filter
    if (filterStatus) {
      filtered = filtered.filter(employee => employee.status === filterStatus);
    }

    setFilteredEmployees(filtered);
    setCurrentPage(1);
  }, [searchQuery, filterDepartment, filterDesignation, filterStatus, employees]);

  // Calculate stats with memoization for better performance
  const { totalEmployees, activeEmployees, inactiveEmployees, onLeaveEmployees } = useMemo(() => {
    return {
      totalEmployees: filteredEmployees.length,
      activeEmployees: filteredEmployees.filter(e => e.status === 'active').length,
      inactiveEmployees: filteredEmployees.filter(e => e.status === 'inactive').length,
      onLeaveEmployees: filteredEmployees.filter(e => e.status === 'on_leave').length
    };
  }, [filteredEmployees]);

  // Format currency
  const formatCurrency = (amount) => {
    if (!amount) return '-';
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  // Get status badge
  const getStatusBadge = (status) => {
    const statusConfig = {
      active: { bg: 'bg-green-100', text: 'text-green-800', label: 'Active' },
      inactive: { bg: 'bg-gray-100', text: 'text-gray-800', label: 'Inactive' },
      on_leave: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: 'On Leave' },
      terminated: { bg: 'bg-red-100', text: 'text-red-800', label: 'Terminated' },
      probation: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'Probation' },
    };

    const config = statusConfig[status] || statusConfig.active;
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
        {config.label}
      </span>
    );
  };

  // Modal handlers
  const handleAddClick = () => {
    setShowAddModal(true);
  };

  const handleViewClick = (employee) => {
    setSelectedEmployee(employee);
    setShowViewModal(true);
  };

  const handleEditClick = (employee) => {
    setSelectedEmployee(employee);
    setShowEditModal(true);
  };

  const handleDeleteClick = (employee) => {
    setSelectedEmployee(employee);
    setShowDeleteModal(true);
  };

  const handleSuccess = () => {
    return fetchEmployees();
  };

  // Helper function to convert hex color to RGB array
  const hexToRgb = (hex) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? [
      parseInt(result[1], 16),
      parseInt(result[2], 16),
      parseInt(result[3], 16)
    ] : [30, 58, 138]; // Default to dark blue
  };

  // Export all employees to PDF
  const handleExportPdf = async () => {
    try {
      // Default PDF settings - Green theme
      const defaultPdfSettings = {
        page_size: 'A4',
        orientation: 'portrait',
        margin: 'normal',
        font_family: 'Helvetica',
        font_size: '10',
        content_scale: '100',
        header_background_color: '#4CAF50',
        section_header_color: '#4CAF50',
        table_header_color: '#4CAF50',
        primary_color: '#4CAF50',
        secondary_color: '#1f2937',
        text_color: '#000000',
        alternate_row_color: '#F8FAFC',
        include_logo: true,
        logo_size: '80',
        logo_style: 'rounded',
        logo_position: 'left',
        logo_background_color: '#ffffff',
        logo_has_background: true,
        table_style: 'striped',
        cell_padding: 'medium',
        include_footer: true,
        include_generated_date: true,
        footer_company_name: true,
        footer_company_email: true,
        footer_company_phone: true,
        footer_company_address: true
      };

      // Fetch company details and PDF settings in parallel
      const [companyResponse, settingsResponse] = await Promise.all([
        fetch('/api/company'),
        fetch('/api/settings?category=pdf_settings')
      ]);

      let company = {
        name: 'Company Name',
        email: 'info@company.com',
        phone: '+1 234 567 890',
        address: '123 Business Street, City, Country'
      };

      if (companyResponse.ok) {
        const companyData = await companyResponse.json();
        company = companyData.company || company;
      }

      // Get PDF settings with defaults
      let pdfSettings = { ...defaultPdfSettings };
      if (settingsResponse.ok) {
        const settingsData = await settingsResponse.json();
        if (settingsData.settings && Object.keys(settingsData.settings).length > 0) {
          pdfSettings = { ...defaultPdfSettings, ...settingsData.settings };
        }
      }

      // Handle boolean values that may be stored as strings
      const includeLogo = pdfSettings.include_logo === true || pdfSettings.include_logo === 'true';
      const includeFooter = pdfSettings.include_footer === true || pdfSettings.include_footer === 'true';
      const includeGeneratedDate = pdfSettings.include_generated_date === true || pdfSettings.include_generated_date === 'true';
      const footerCompanyName = pdfSettings.footer_company_name === true || pdfSettings.footer_company_name === 'true';
      const footerCompanyEmail = pdfSettings.footer_company_email === true || pdfSettings.footer_company_email === 'true';
      const footerCompanyPhone = pdfSettings.footer_company_phone === true || pdfSettings.footer_company_phone === 'true';
      const footerCompanyAddress = pdfSettings.footer_company_address === true || pdfSettings.footer_company_address === 'true';

      // Convert colors to RGB
      const sectionHeaderColor = hexToRgb(pdfSettings.section_header_color || pdfSettings.table_header_color || pdfSettings.primary_color);
      const tableHeaderColor = hexToRgb(pdfSettings.table_header_color);
      const alternateRowColor = hexToRgb(pdfSettings.alternate_row_color);
      const textColor = hexToRgb(pdfSettings.text_color);

      // Get settings values
      const fontSize = parseInt(pdfSettings.font_size) || 10;
      const contentScale = parseInt(pdfSettings.content_scale) || 100;
      const scaledFontSize = Math.round(fontSize * contentScale / 100);
      const logoPosition = pdfSettings.logo_position || 'left';

      // Get cell padding value
      const cellPaddingMap = { small: 1, medium: 1.5, large: 2.5 };
      const cellPadding = cellPaddingMap[pdfSettings.cell_padding] || 1.5;

      // Get table theme based on style
      const tableThemeMap = {
        grid: 'grid',
        striped: 'striped',
        bordered: 'plain',
        minimal: 'plain'
      };
      const tableTheme = tableThemeMap[pdfSettings.table_style] || 'striped';

      // Create PDF with orientation setting
      const orientation = pdfSettings.orientation === 'landscape' ? 'landscape' : 'portrait';
      const doc = new jsPDF({ orientation, unit: 'mm', format: pdfSettings.page_size || 'A4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      // Get margin based on setting
      const marginMap = { narrow: 10, normal: 20, wide: 25 };
      const margin = marginMap[pdfSettings.margin] || 20;

      let currentY = 15;

      // Logo and Generated Date Header
      if (includeLogo) {
        const logoWidth = 60;
        const logoHeight = 25;
        const logoX = logoPosition === 'right' ? pageWidth - margin - logoWidth : margin;

        // Logo background
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(logoX, currentY, logoWidth, logoHeight, 3, 3, 'F');

        // Logo border
        doc.setDrawColor(...sectionHeaderColor);
        doc.setLineWidth(1);
        doc.roundedRect(logoX, currentY, logoWidth, logoHeight, 3, 3, 'S');

        // Logo text - airoxlab
        doc.setFontSize(18);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(0, 0, 0);
        doc.text('airo', logoX + 8, currentY + 16);
        doc.setTextColor(0, 174, 239); // Cyan X
        doc.text('x', logoX + 26, currentY + 16);
        doc.setTextColor(0, 0, 0);
        doc.text('lab', logoX + 32, currentY + 16);

        // Software text below
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 100, 100);
        doc.text('software', logoX + 8, currentY + 21);
      }

      // Generated Date - opposite corner of logo
      if (includeGeneratedDate) {
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 100, 100);
        const dateText = `Generated: ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`;
        if (logoPosition === 'left') {
          doc.text(dateText, pageWidth - margin, currentY + 15, { align: 'right' });
        } else {
          doc.text(dateText, margin, currentY + 15);
        }
      }

      currentY += 35;

      // Green divider line
      doc.setDrawColor(...sectionHeaderColor);
      doc.setLineWidth(1.5);
      doc.line(margin, currentY, pageWidth - margin, currentY);

      currentY += 20;

      // EMPLOYEE RECORDS - Title
      doc.setFontSize(24);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...sectionHeaderColor);
      doc.text('EMPLOYEE RECORDS', pageWidth / 2, currentY, { align: 'center' });

      currentY += 15;

      // Summary info
      const activeCount = filteredEmployees.filter(e => e.status === 'active').length;
      const inactiveCount = filteredEmployees.filter(e => e.status === 'inactive').length;
      const onLeaveCount = filteredEmployees.filter(e => e.status === 'on_leave').length;

      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(60, 60, 60);
      doc.text(`Total Employees: ${filteredEmployees.length}`, margin, currentY);

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 100, 100);
      doc.text(`Active: ${activeCount}  |  Inactive: ${inactiveCount}  |  On Leave: ${onLeaveCount}`, margin, currentY + 7);

      currentY += 18;

      // Reset for content
      doc.setTextColor(...textColor);

      // Prepare table data
      const tableData = filteredEmployees.map(emp => [
        emp.employee_id || '-',
        `${emp.first_name} ${emp.last_name}`,
        emp.departments?.name || '-',
        emp.designations?.name || '-',
        emp.email || '-',
        emp.phone || '-',
        formatCurrency(emp.base_salary),
        emp.status ? emp.status.charAt(0).toUpperCase() + emp.status.slice(1).replace('_', ' ') : '-'
      ]);

      // Employee Details Table
      autoTable(doc, {
        startY: currentY,
        head: [['ID', 'Name', 'Department', 'Designation', 'Email', 'Phone', 'Salary', 'Status']],
        body: tableData,
        theme: tableTheme,
        headStyles: {
          fillColor: tableHeaderColor,
          textColor: [255, 255, 255],
          fontSize: scaledFontSize,
          fontStyle: 'bold',
          halign: 'center'
        },
        bodyStyles: {
          fontSize: scaledFontSize - 1,
          cellPadding: cellPadding,
          textColor: textColor
        },
        columnStyles: {
          0: { cellWidth: 18, halign: 'left' },
          1: { cellWidth: 28, halign: 'left' },
          2: { cellWidth: 22, halign: 'left' },
          3: { cellWidth: 22, halign: 'left' },
          4: { cellWidth: 32, halign: 'left' },
          5: { cellWidth: 22, halign: 'center' },
          6: { cellWidth: 23, halign: 'right' },
          7: { cellWidth: 18, halign: 'center' }
        },
        alternateRowStyles: {
          fillColor: alternateRowColor
        },
        margin: { left: margin, right: margin },
        tableLineColor: pdfSettings.table_style === 'bordered' ? [200, 200, 200] : undefined,
        tableLineWidth: pdfSettings.table_style === 'bordered' ? 0.5 : 0
      });

      // Footer with company information
      if (includeFooter) {
        const footerY = pageHeight - 25;

        // Footer divider line
        doc.setDrawColor(...sectionHeaderColor);
        doc.setLineWidth(0.5);
        doc.line(margin, footerY, pageWidth - margin, footerY);

        doc.setTextColor(100, 100, 100);
        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');

        let footerText = [];
        if (footerCompanyName && company.name) footerText.push(company.name);
        if (footerCompanyEmail && company.email) footerText.push(`Email: ${company.email}`);
        if (footerCompanyPhone && company.phone) footerText.push(`Phone: ${company.phone}`);

        // First line - company name, email, phone
        if (footerText.length > 0) {
          doc.text(footerText.join('  |  '), pageWidth / 2, footerY + 6, { align: 'center' });
        }

        // Second line - address
        if (footerCompanyAddress && company.address) {
          const addressParts = [];
          if (company.address) addressParts.push(company.address);
          if (company.city) addressParts.push(company.city);
          if (company.country) addressParts.push(company.country);
          if (addressParts.length > 0) {
            doc.text(addressParts.join(', '), pageWidth / 2, footerY + 12, { align: 'center' });
          }
        }

        // Page number
        doc.setFontSize(8);
        doc.text('Page 1 of 1', pageWidth / 2, footerY + 18, { align: 'center' });
      }

      // Save PDF
      const fileName = `Employees_${new Date().toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);

    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Failed to generate PDF. Please try again.');
    }
  };

  // Pagination with memoization for better performance
  const { totalPages, currentEmployees } = useMemo(() => {
    const pages = Math.ceil(filteredEmployees.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const current = filteredEmployees.slice(startIndex, endIndex);
    return { totalPages: pages, currentEmployees: current };
  }, [filteredEmployees, currentPage, itemsPerPage]);

  return (
    <div className="pr-6 pt-4 pb-6 md:pr-8 md:pt-5 md:pb-8">
      <div className="space-y-3 md:space-y-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-neutral-900">
              Employees
            </h1>
            <p className="text-sm text-neutral-500 mt-1">
              Manage your organization's employees
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportPdf}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-[#018790] text-[#018790] rounded-lg hover:bg-[#E6F7F7] transition-colors text-sm font-medium"
            >
              <FileDown className="w-4 h-4" />
              Export PDF
            </button>
            <button
              onClick={handleAddClick}
              className="flex items-center gap-2 px-4 py-2 bg-[#018790] text-white rounded-lg hover:bg-[#016b73] transition-colors text-sm font-medium shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Add Employee
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-neutral-600 font-medium">Total Employees</p>
                <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">
                  {totalEmployees}
                </p>
              </div>
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
                <Users className="w-4 h-4 md:w-5 md:h-5 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-neutral-600 font-medium">Active</p>
                <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">
                  {activeEmployees}
                </p>
              </div>
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
                <UserCheck className="w-4 h-4 md:w-5 md:h-5 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-neutral-600 font-medium">On Leave</p>
                <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">
                  {onLeaveEmployees}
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
                <p className="text-xs text-neutral-600 font-medium">Inactive</p>
                <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">
                  {inactiveEmployees}
                </p>
              </div>
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
                <UserX className="w-4 h-4 md:w-5 md:h-5 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-neutral-200 p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            {/* Search */}
            <div className="relative md:col-span-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
              <input
                type="text"
                placeholder="Search by name, employee ID, email, or phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-3 py-2 text-sm border border-neutral-200 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
              />
            </div>

            {/* Department Filter */}
            <SearchableSelect
              name="filterDepartment"
              value={filterDepartment}
              onChange={(e) => setFilterDepartment(e.target.value)}
              options={departments.map(dept => ({ value: dept.id.toString(), label: dept.name }))}
              placeholder="Select Department"
            />

            {/* Designation Filter */}
            <SearchableSelect
              name="filterDesignation"
              value={filterDesignation}
              onChange={(e) => setFilterDesignation(e.target.value)}
              options={designations.map(desig => ({ value: desig.id.toString(), label: desig.name }))}
              placeholder="Select Designation"
            />

            {/* Status Filter */}
            <SearchableSelect
              name="filterStatus"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              options={[
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
                { value: 'on_leave', label: 'On Leave' },
                { value: 'probation', label: 'Probation' },
                { value: 'terminated', label: 'Terminated' }
              ]}
              placeholder="Select Status"
            />
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-neutral-50 border-b border-neutral-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700">
                    Employee ID
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700">
                    Name
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700">
                    Base Salary
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700">
                    Designation
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700">
                    Email
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700">
                    Status
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-neutral-700">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {loading ? (
                  <TableLoadingSpinner colSpan={7} />
                ) : currentEmployees.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-4 py-8 text-center text-sm text-neutral-500">
                      No employee records found
                    </td>
                  </tr>
                ) : (
                  currentEmployees.map((employee) => (
                    <tr key={employee.id} className="hover:bg-neutral-50 transition-colors group">
                      <td className="px-4 py-3 text-sm font-medium text-neutral-900">
                        {employee.employee_id || '-'}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-neutral-900">
                        {employee.first_name} {employee.last_name}
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-neutral-900">
                        {formatCurrency(employee.base_salary)}
                      </td>
                      <td className="px-4 py-3 text-sm text-neutral-600">
                        {employee.designations?.name || '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-neutral-600">
                        {employee.email || '-'}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {getStatusBadge(employee.status)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handleViewClick(employee)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="View"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleEditClick(employee)}
                            className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <ExportEmployeePdfButton employee={employee} />
                          <button
                            onClick={() => handleDeleteClick(employee)}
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
            <div className="px-4 py-3 border-t border-neutral-200 flex items-center justify-between">
              <p className="text-sm text-neutral-600">
                Showing {startIndex + 1} to {Math.min(endIndex, filteredEmployees.length)} of {filteredEmployees.length} entries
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
      </div>

      {/* Modals */}
      <AddEmployeeModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={handleSuccess}
        departments={departments}
        designations={designations}
      />

      <EditEmployeeModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        onSuccess={handleSuccess}
        employee={selectedEmployee}
        departments={departments}
        designations={designations}
      />

      <ViewEmployeeModal
        isOpen={showViewModal}
        onClose={() => setShowViewModal(false)}
        employee={selectedEmployee}
      />

      <DeleteEmployeeModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onSuccess={handleSuccess}
        employee={selectedEmployee}
      />
    </div>
  );
}