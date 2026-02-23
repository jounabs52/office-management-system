/**
 * AttendanceContent.jsx
 * 
 * Main component for the Attendance management page
 * Handles attendance tracking, filtering, and exports
 * 
 * Features:
 * - View all attendance records with pagination
 * - Filter by date (single day or date range)
 * - Search by employee name or ID
 * - Filter by department and status
 * - Statistics cards (Total, Present, Absent, Late, On Leave)
 * - Bulk PDF export and individual record PDF export
 * - CRUD operations (Add, Edit, View, Delete)
 */

'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Eye,
  Pencil,
  Trash2,
  Search,
  Calendar,
  Clock,
  UserCheck,
  UserX,
  Coffee,
  ChevronLeft,
  ChevronRight,
  AlertCircle
} from 'lucide-react';
import AddAttendanceModal from './AddAttendanceModal';
import EditAttendanceModal from './EditAttendanceModal';
import ViewAttendanceModal from './ViewAttendanceModal';
import DeleteAttendanceModal from './DeleteAttendanceModal';
import ExportAttendancePdfButton from './ExportAttendancePdfButton';
import ExportSingleAttendancePdfButton from './ExportSingleAttendancePdfButton';
import SearchableSelect from '@/components/SearchableSelect';
import { TableLoadingSpinner } from '@/components/ui/LoadingSpinner';

// Cache keys for sessionStorage
const CACHE_KEYS = {
  EMPLOYEES: 'cached_attendance_employees',
  DEPARTMENTS: 'cached_attendance_departments',
  CACHE_TIME: 'attendance_cache_time'
};

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export default function AttendanceContent() {
  // State management
  const [attendance, setAttendance] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [filteredAttendance, setFilteredAttendance] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedAttendance, setSelectedAttendance] = useState(null);

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [filterArrival, setFilterArrival] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDate, setFilterDate] = useState(new Date().toISOString().split('T')[0]);
  const [dateRangeMode, setDateRangeMode] = useState('single'); // 'single' or 'range'
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  /**
   * Fetch attendance records from API
   * Supports single date or date range filtering
   */
  const fetchAttendance = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      let url = '/api/attendance?';

      if (dateRangeMode === 'single' && filterDate) {
        url += `date=${filterDate}`;
      } else if (dateRangeMode === 'range') {
        if (filterDateFrom) url += `date_from=${filterDateFrom}&`;
        if (filterDateTo) url += `date_to=${filterDateTo}`;
      }

      const response = await fetch(url, { priority: 'high', cache: 'no-store' });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch attendance');
      }

      const data = await response.json();
      setAttendance(data.attendance || []);
      setFilteredAttendance(data.attendance || []);
    } catch (error) {
      console.error('Failed to fetch attendance:', error.message);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Load cached data immediately for faster initial render
   */
  const loadCachedData = () => {
    try {
      const cachedEmployees = sessionStorage.getItem(CACHE_KEYS.EMPLOYEES);
      const cachedDepartments = sessionStorage.getItem(CACHE_KEYS.DEPARTMENTS);
      const cacheTime = sessionStorage.getItem(CACHE_KEYS.CACHE_TIME);

      const isCacheValid = cacheTime && (Date.now() - parseInt(cacheTime)) < CACHE_DURATION;

      if (isCacheValid) {
        if (cachedEmployees) setEmployees(JSON.parse(cachedEmployees));
        if (cachedDepartments) setDepartments(JSON.parse(cachedDepartments));
        return true; // Cache was valid and loaded
      }
      return false; // No valid cache
    } catch (e) {
      console.log('Cache load error:', e);
      return false;
    }
  };

  /**
   * Fetch all employees
   */
  const fetchEmployees = async () => {
    try {
      const response = await fetch('/api/employees');
      if (response.ok) {
        const data = await response.json();
        const emps = data.employees || [];
        setEmployees(emps);
        try {
          sessionStorage.setItem(CACHE_KEYS.EMPLOYEES, JSON.stringify(emps));
          sessionStorage.setItem(CACHE_KEYS.CACHE_TIME, Date.now().toString());
        } catch (e) {}
      }
    } catch (error) {
      console.error('Failed to fetch employees:', error);
    }
  };

  /**
   * Fetch all departments
   */
  const fetchDepartments = async () => {
    try {
      const response = await fetch('/api/departments');
      if (response.ok) {
        const data = await response.json();
        const depts = data.departments || [];
        setDepartments(depts);
        try {
          sessionStorage.setItem(CACHE_KEYS.DEPARTMENTS, JSON.stringify(depts));
        } catch (e) {}
      }
    } catch (error) {
      console.error('Failed to fetch departments:', error);
    }
  };

  // Fetch data on mount and when date filters change
  useEffect(() => {
    const hasCachedData = loadCachedData(); // Load cached data immediately for faster initial render
    fetchAttendance(!hasCachedData); // Fetch fresh data - show loading only if no cache
    fetchEmployees();
    fetchDepartments();
  }, [filterDate, filterDateFrom, filterDateTo, dateRangeMode]);

  /**
   * Apply search and filter logic
   */
  useEffect(() => {
    let filtered = [...attendance];

    // Search filter (by employee name or ID)
    if (searchQuery) {
      filtered = filtered.filter(record =>
        record.employees?.first_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        record.employees?.last_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        record.employees?.employee_id?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Arrival filter
    if (filterArrival) {
      filtered = filtered.filter(record => record.arrival_status === filterArrival);
    }

    // Status filter
    if (filterStatus) {
      filtered = filtered.filter(record => record.status === filterStatus);
    }

    setFilteredAttendance(filtered);
    setCurrentPage(1);
  }, [searchQuery, filterArrival, filterStatus, attendance]);

  /**
   * Calculate statistics from filtered attendance - memoized for performance
   */
  const { totalRecords, presentCount, absentCount, lateCount, onLeaveCount } = useMemo(() => {
    return {
      totalRecords: filteredAttendance.length,
      presentCount: filteredAttendance.filter(r => r.status === 'present').length,
      absentCount: filteredAttendance.filter(r => r.status === 'absent').length,
      lateCount: filteredAttendance.filter(r => r.arrival_status === 'late').length,
      onLeaveCount: filteredAttendance.filter(r => r.status === 'leave').length
    };
  }, [filteredAttendance]);

  /**
   * Format time in Pakistan timezone
   */
  const formatTime = (dateTimeString) => {
    if (!dateTimeString) return '-';
    const date = new Date(dateTimeString);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Karachi'
    });
  };

  /**
   * Format hours as hours and minutes (e.g., "2h 22m" instead of "2.37 hrs")
   */
  const formatHours = (hours) => {
    if (hours === null || hours === undefined) return '-';
    const wholeHours = Math.floor(hours);
    const minutes = Math.round((hours - wholeHours) * 60);
    if (wholeHours === 0) return `${minutes}m`;
    if (minutes === 0) return `${wholeHours}h`;
    return `${wholeHours}h ${minutes}m`;
  };

  /**
   * Get status badge component
   */
  const getStatusBadge = (status) => {
    const statusConfig = {
      present: { bg: 'bg-green-100', text: 'text-green-800', label: 'Present' },
      absent: { bg: 'bg-red-100', text: 'text-red-800', label: 'Absent' },
      leave: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: 'Leave' },
      half_day: { bg: 'bg-orange-100', text: 'text-orange-800', label: 'Half Day' },
    };

    const config = statusConfig[status] || statusConfig.present;
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
        {config.label}
      </span>
    );
  };

  /**
   * Get arrival status badge component
   */
  const getArrivalBadge = (arrivalStatus) => {
    if (!arrivalStatus) return null;
    const config = arrivalStatus === 'on_time'
      ? { bg: 'bg-green-100', text: 'text-green-800', label: 'On Time' }
      : { bg: 'bg-red-100', text: 'text-red-800', label: 'Late' };

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
        {config.label}
      </span>
    );
  };

  /**
   * Navigate date forward or backward
   */
  const navigateDate = (direction) => {
    const currentDate = new Date(filterDate);
    currentDate.setDate(currentDate.getDate() + direction);
    setFilterDate(currentDate.toISOString().split('T')[0]);
  };

  /**
   * Modal handlers
   */
  const handleAddClick = () => setShowAddModal(true);
  const handleViewClick = (record) => {
    setSelectedAttendance(record);
    setShowViewModal(true);
  };
  const handleEditClick = (record) => {
    setSelectedAttendance(record);
    setShowEditModal(true);
  };
  const handleDeleteClick = (record) => {
    setSelectedAttendance(record);
    setShowDeleteModal(true);
  };
  const handleSuccess = () => { return fetchAttendance(false); }; // Don't show loading spinner when refreshing after add/edit/delete

  /**
   * Pagination calculations - memoized for performance
   */
  const { totalPages, currentRecords } = useMemo(() => {
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const current = filteredAttendance.slice(indexOfFirstItem, indexOfLastItem);
    const pages = Math.ceil(filteredAttendance.length / itemsPerPage);
    return { totalPages: pages, currentRecords: current };
  }, [filteredAttendance, currentPage, itemsPerPage]);

  return (
    <div className="space-y-3 md:space-y-4">
      {/* ========================================
          HEADER SECTION
          ======================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-neutral-900">
            Attendance
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            Track employee attendance and working hours
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* Bulk PDF Export Button */}
          <ExportAttendancePdfButton
            attendance={filteredAttendance}
            filterDate={filterDate}
            filterDateFrom={filterDateFrom}
            filterDateTo={filterDateTo}
            dateRangeMode={dateRangeMode}
          />
          
          {/* Add Attendance Button */}
          <button
            onClick={handleAddClick}
            className="flex items-center gap-2 px-4 py-2 bg-[#018790] text-white rounded-lg hover:bg-[#016b73] transition-colors text-sm font-medium shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Mark Attendance
          </button>
        </div>
      </div>

      {/* ========================================
          STATISTICS CARDS
          ======================================== */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 md:gap-4">
        {/* Total Records */}
        <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-600 font-medium">Total Records</p>
              <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">
                {totalRecords}
              </p>
            </div>
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
              <Calendar className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </div>
          </div>
        </div>

        {/* Present */}
        <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-600 font-medium">Present</p>
              <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">
                {presentCount}
              </p>
            </div>
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
              <UserCheck className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </div>
          </div>
        </div>

        {/* Absent */}
        <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-600 font-medium">Absent</p>
              <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">
                {absentCount}
              </p>
            </div>
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
              <UserX className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </div>
          </div>
        </div>

        {/* Late */}
        <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-600 font-medium">Late</p>
              <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">
                {lateCount}
              </p>
            </div>
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
              <Clock className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </div>
          </div>
        </div>

        {/* On Leave */}
        <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-600 font-medium">On Leave</p>
              <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">
                {onLeaveCount}
              </p>
            </div>
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
              <Coffee className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* ========================================
          DATE NAVIGATION AND FILTERS
          ======================================== */}
      <div className="bg-white rounded-xl border border-neutral-200 p-4">
        {/* Date Mode Toggle */}
        <div className="flex items-center gap-4 mb-4">
          <div className="flex bg-neutral-100 rounded-lg p-1">
            <button
              onClick={() => setDateRangeMode('single')}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                dateRangeMode === 'single'
                  ? 'bg-white text-neutral-900 shadow-sm'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Single Day
            </button>
            <button
              onClick={() => setDateRangeMode('range')}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                dateRangeMode === 'range'
                  ? 'bg-white text-neutral-900 shadow-sm'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Date Range
            </button>
          </div>

          {/* Single Day Date Picker */}
          {dateRangeMode === 'single' && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigateDate(-1)}
                className="p-2 hover:bg-neutral-100 rounded-lg transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="px-3 py-2 text-sm border border-neutral-200 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
              />
              <button
                onClick={() => navigateDate(1)}
                className="p-2 hover:bg-neutral-100 rounded-lg transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => setFilterDate(new Date().toISOString().split('T')[0])}
                className="px-3 py-1.5 text-sm font-medium text-[#018790] hover:bg-[#E6F7F7] rounded-lg transition-colors"
              >
                Today
              </button>
            </div>
          )}

          {/* Date Range Picker */}
          {dateRangeMode === 'range' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={filterDateFrom}
                onChange={(e) => setFilterDateFrom(e.target.value)}
                className="px-3 py-2 text-sm border border-neutral-200 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                placeholder="From"
              />
              <span className="text-neutral-400">to</span>
              <input
                type="date"
                value={filterDateTo}
                onChange={(e) => setFilterDateTo(e.target.value)}
                className="px-3 py-2 text-sm border border-neutral-200 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                placeholder="To"
              />
            </div>
          )}
        </div>

        {/* Search and Filter Controls */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {/* Search Input */}
          <div className="relative md:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <input
              type="text"
              placeholder="Search by employee name or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-3 py-2 text-sm border border-neutral-200 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
            />
          </div>

          {/* Arrival Filter */}
          <SearchableSelect
            name="filterArrival"
            value={filterArrival}
            onChange={(e) => setFilterArrival(e.target.value)}
            options={[
              { value: 'on_time', label: 'On Time' },
              { value: 'late', label: 'Late' }
            ]}
            placeholder="Select Arrival"
          />

          {/* Status Filter */}
          <SearchableSelect
            name="filterStatus"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            options={[
              { value: 'present', label: 'Present' },
              { value: 'absent', label: 'Absent' },
              { value: 'leave', label: 'Leave' },
              { value: 'half_day', label: 'Half Day' }
            ]}
            placeholder="Select Status"
          />
        </div>
      </div>

      {/* ========================================
          ATTENDANCE TABLE
          ======================================== */}
      <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-neutral-50 border-b border-neutral-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700">
                  Employee
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700">
                  Check In
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700">
                  Break
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700">
                  Check Out
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700">
                  Hours
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700">
                  Overtime
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700">
                  Arrival
                </th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-neutral-700">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                <TableLoadingSpinner colSpan={9} />
              ) : currentRecords.length === 0 ? (
                <tr>
                  <td colSpan="9" className="px-4 py-8 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <AlertCircle className="w-12 h-12 text-neutral-300" />
                      <p className="text-neutral-500 text-sm">No attendance records found</p>
                      <button
                        onClick={handleAddClick}
                        className="text-[#018790] hover:underline text-sm font-medium"
                      >
                        Mark attendance for today
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                currentRecords.map((record) => (
                  <tr key={record.id} className="hover:bg-neutral-50 transition-colors group">
                    <td className="px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-neutral-900 whitespace-nowrap">
                          {record.employees?.first_name} {record.employees?.last_name}
                        </p>
                        <p className="text-xs text-neutral-500">
                          {record.employees?.employee_id || '-'}
                        </p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-neutral-600 whitespace-nowrap">
                      {formatTime(record.check_in_time)}
                    </td>
                    <td className="px-4 py-3 text-sm text-neutral-600 whitespace-nowrap">
                      {record.break_start_time && record.break_end_time ? (
                        <div className="flex flex-col">
                          <span className="text-xs">{formatTime(record.break_start_time)} -</span>
                          <span className="text-xs">{formatTime(record.break_end_time)}</span>
                        </div>
                      ) : '-'}
                    </td>
                    <td className="px-4 py-3 text-sm text-neutral-600 whitespace-nowrap">
                      {formatTime(record.check_out_time)}
                    </td>
                    <td className="px-4 py-3 text-sm text-neutral-600 whitespace-nowrap">
                      {formatHours(record.total_hours)}
                    </td>
                    <td className="px-4 py-3 text-sm whitespace-nowrap">
                      {record.extra_hours > 0 ? (
                        <span className="text-green-600 font-medium">+{formatHours(record.extra_hours)}</span>
                      ) : '-'}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {getStatusBadge(record.status)}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {getArrivalBadge(record.arrival_status)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        {/* View Button */}
                        <button
                          onClick={() => handleViewClick(record)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="View"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {/* Individual PDF Export Button */}
                        <ExportSingleAttendancePdfButton attendance={record} />
                        {/* Edit Button */}
                        <button
                          onClick={() => handleEditClick(record)}
                          className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        
                        {/* Delete Button */}
                        <button
                          onClick={() => handleDeleteClick(record)}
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

        {/* ========================================
            PAGINATION
            ======================================== */}
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-neutral-200 flex items-center justify-between">
            <p className="text-sm text-neutral-600">
              Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredAttendance.length)} of {filteredAttendance.length} entries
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

      {/* ========================================
          MODALS
          ======================================== */}
      <AddAttendanceModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={handleSuccess}
        employees={employees}
        defaultDate={filterDate}
      />

      <EditAttendanceModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        onSuccess={handleSuccess}
        attendance={selectedAttendance}
        employees={employees}
      />

      <ViewAttendanceModal
        isOpen={showViewModal}
        onClose={() => setShowViewModal(false)}
        attendance={selectedAttendance}
      />

      <DeleteAttendanceModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onSuccess={handleSuccess}
        attendance={selectedAttendance}
      />
    </div>
  );
}