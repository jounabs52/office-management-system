'use client';

import { useState, useEffect } from 'react';
import { X, DollarSign, User, Calendar, Plus, Minus } from 'lucide-react';
import SearchableSelect from '@/components/SearchableSelect';

const PAYMENT_METHODS = [
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'cash', label: 'Cash' },
  { value: 'easypaisa', label: 'EasyPaisa' },
  { value: 'jazzcash', label: 'JazzCash' },
  { value: 'cheque', label: 'Cheque' }
];

const MONTHS = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' }
];

export default function AddPayrollModal({ isOpen, onClose, onPayrollAdded, employees }) {
  const currentDate = new Date();
  const [formData, setFormData] = useState({
    employee_id: '',
    month: currentDate.getMonth() + 1,
    year: currentDate.getFullYear(),
    base_salary: '',
    overtime_hours: '',
    overtime_amount: '',
    bonus: '',
    working_days: '',
    present_days: '',
    absent_days: '',
    late_days: '',
    payment_method: '',
    remarks: ''
  });

  const [allowances, setAllowances] = useState([]);
  const [deductions, setDeductions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Generate year options
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setFormData({
        employee_id: '',
        month: currentDate.getMonth() + 1,
        year: currentDate.getFullYear(),
        base_salary: '',
        overtime_hours: '',
        overtime_amount: '',
        bonus: '',
        working_days: '',
        present_days: '',
        absent_days: '',
        late_days: '',
        payment_method: '',
        remarks: ''
      });
      setAllowances([]);
      setDeductions([]);
      setError('');
    }
  }, [isOpen]);

  // Auto-fill base salary when employee is selected
  useEffect(() => {
    if (formData.employee_id) {
      const employee = employees.find(e => e.id === parseInt(formData.employee_id));
      if (employee) {
        setFormData(prev => ({
          ...prev,
          base_salary: employee.base_salary || ''
        }));

        // Auto-fill allowances from employee record
        if (employee.allowances && typeof employee.allowances === 'object') {
          const empAllowances = Object.entries(employee.allowances).map(([name, amount]) => ({
            name,
            amount: amount.toString()
          }));
          setAllowances(empAllowances);
        }

        // Auto-fill deductions from employee record
        if (employee.deductions && typeof employee.deductions === 'object') {
          const empDeductions = Object.entries(employee.deductions).map(([name, amount]) => ({
            name,
            amount: amount.toString()
          }));
          setDeductions(empDeductions);
        }
      }
    }
  }, [formData.employee_id, employees]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const addAllowance = () => {
    setAllowances(prev => [...prev, { name: '', amount: '' }]);
  };

  const removeAllowance = (index) => {
    setAllowances(prev => prev.filter((_, i) => i !== index));
  };

  const updateAllowance = (index, field, value) => {
    setAllowances(prev => prev.map((item, i) =>
      i === index ? { ...item, [field]: value } : item
    ));
  };

  const addDeduction = () => {
    setDeductions(prev => [...prev, { name: '', amount: '' }]);
  };

  const removeDeduction = (index) => {
    setDeductions(prev => prev.filter((_, i) => i !== index));
  };

  const updateDeduction = (index, field, value) => {
    setDeductions(prev => prev.map((item, i) =>
      i === index ? { ...item, [field]: value } : item
    ));
  };

  // Calculate totals
  const calculateTotals = () => {
    const baseSalary = parseFloat(formData.base_salary) || 0;
    const overtimeAmount = parseFloat(formData.overtime_amount) || 0;
    const bonus = parseFloat(formData.bonus) || 0;

    const totalAllowances = allowances.reduce((sum, a) => sum + (parseFloat(a.amount) || 0), 0);
    const totalDeductions = deductions.reduce((sum, d) => sum + (parseFloat(d.amount) || 0), 0);

    const grossSalary = baseSalary + totalAllowances + overtimeAmount + bonus;
    const netSalary = grossSalary - totalDeductions;

    return { totalAllowances, totalDeductions, overtimeAmount, grossSalary, netSalary };
  };

  const { totalAllowances, totalDeductions, overtimeAmount, grossSalary, netSalary } = calculateTotals();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.employee_id) {
      setError('Please select an employee');
      return;
    }

    if (!formData.base_salary || parseFloat(formData.base_salary) <= 0) {
      setError('Please enter a valid base salary');
      return;
    }

    setLoading(true);

    try {
      // Convert allowances and deductions arrays to objects
      const allowancesObj = {};
      allowances.forEach(a => {
        if (a.name && a.amount) {
          allowancesObj[a.name] = parseFloat(a.amount);
        }
      });

      const deductionsObj = {};
      deductions.forEach(d => {
        if (d.name && d.amount) {
          deductionsObj[d.name] = parseFloat(d.amount);
        }
      });

      const response = await fetch('/api/payroll', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          allowances: allowancesObj,
          deductions: deductionsObj
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create payroll');
      }

      onPayrollAdded();
    } catch (error) {
      console.error('Error creating payroll:', error);
      setError(error.message || 'Failed to create payroll. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(Math.round(amount || 0));
  };

  // Convert data to options format for SearchableSelect
  const employeeOptions = employees
    .filter(e => e.status === 'active')
    .map(emp => ({
      value: emp.id,
      label: `${emp.first_name} ${emp.last_name} (${emp.employee_id})`
    }));

  const monthOptions = MONTHS.map(m => ({ value: m.value, label: m.label }));

  const yearOptions = years.map(y => ({ value: y, label: y.toString() }));

  const paymentMethodOptions = PAYMENT_METHODS.map(pm => ({ value: pm.value, label: pm.label }));

  if (!isOpen) return null;

  return (
    <>
      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
      <div className="fixed inset-0 z-50 overflow-hidden backdrop-blur-sm bg-white/30">
        <div className="absolute inset-0" onClick={onClose} />

        <div className="absolute inset-y-0 right-0 max-w-3xl w-full bg-white shadow-2xl flex flex-col">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#018790] to-[#016b73] px-6 py-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">Add Payroll</h2>
                <p className="text-sm text-white/80">Create a new payroll record</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5 text-white" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {/* Employee Selection */}
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-neutral-900 mb-4 flex items-center gap-2">
              <User className="w-4 h-4 text-[#018790]" />
              Employee & Period
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">
                  Employee <span className="text-red-500">*</span>
                </label>
                <SearchableSelect
                  name="employee_id"
                  value={formData.employee_id}
                  onChange={handleInputChange}
                  options={employeeOptions}
                  placeholder="Select employee"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">
                  Month <span className="text-red-500">*</span>
                </label>
                <SearchableSelect
                  name="month"
                  value={formData.month}
                  onChange={handleInputChange}
                  options={monthOptions}
                  placeholder="Select month"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">
                  Year <span className="text-red-500">*</span>
                </label>
                <SearchableSelect
                  name="year"
                  value={formData.year}
                  onChange={handleInputChange}
                  options={yearOptions}
                  placeholder="Select year"
                  required
                />
              </div>
            </div>
          </div>

          {/* Salary Details */}
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-neutral-900 mb-4 flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-[#018790]" />
              Salary Details
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">
                  Base Salary <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  name="base_salary"
                  value={formData.base_salary}
                  onChange={handleInputChange}
                  step="1"
                  min="0"
                  placeholder="0"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent transition-all"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">
                  Bonus
                </label>
                <input
                  type="number"
                  name="bonus"
                  value={formData.bonus}
                  onChange={handleInputChange}
                  step="1"
                  min="0"
                  placeholder="0"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent transition-all"
                />
              </div>
            </div>
          </div>

          {/* Overtime */}
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-neutral-900 mb-4">Overtime</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">
                  Overtime Hours
                </label>
                <input
                  type="number"
                  name="overtime_hours"
                  value={formData.overtime_hours}
                  onChange={handleInputChange}
                  step="0.5"
                  min="0"
                  placeholder="0"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">
                  Overtime Amount
                </label>
                <input
                  type="number"
                  name="overtime_amount"
                  value={formData.overtime_amount}
                  onChange={handleInputChange}
                  step="1"
                  min="0"
                  placeholder="0"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent transition-all"
                />
              </div>
            </div>
          </div>

          {/* Allowances */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-neutral-900">Allowances</h3>
              <button
                type="button"
                onClick={addAllowance}
                className="flex items-center gap-1 text-xs text-[#018790] hover:text-[#016b73] transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Allowance
              </button>
            </div>
            {allowances.length > 0 ? (
              <div className="space-y-2">
                {allowances.map((allowance, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={allowance.name}
                      onChange={(e) => updateAllowance(index, 'name', e.target.value)}
                      placeholder="Allowance name"
                      className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                    />
                    <input
                      type="number"
                      value={allowance.amount}
                      onChange={(e) => updateAllowance(index, 'amount', e.target.value)}
                      placeholder="0"
                      step="1"
                      min="0"
                      className="w-32 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                    />
                    <button
                      type="button"
                      onClick={() => removeAllowance(index)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-neutral-500">No allowances added</p>
            )}
          </div>

          {/* Deductions */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-neutral-900">Deductions</h3>
              <button
                type="button"
                onClick={addDeduction}
                className="flex items-center gap-1 text-xs text-[#018790] hover:text-[#016b73] transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Deduction
              </button>
            </div>
            {deductions.length > 0 ? (
              <div className="space-y-2">
                {deductions.map((deduction, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={deduction.name}
                      onChange={(e) => updateDeduction(index, 'name', e.target.value)}
                      placeholder="Deduction name"
                      className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                    />
                    <input
                      type="number"
                      value={deduction.amount}
                      onChange={(e) => updateDeduction(index, 'amount', e.target.value)}
                      placeholder="0"
                      step="1"
                      min="0"
                      className="w-32 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                    />
                    <button
                      type="button"
                      onClick={() => removeDeduction(index)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-neutral-500">No deductions added</p>
            )}
          </div>

          {/* Attendance Summary */}
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-neutral-900 mb-4 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#018790]" />
              Attendance Summary
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">
                  Working Days
                </label>
                <input
                  type="number"
                  name="working_days"
                  value={formData.working_days}
                  onChange={handleInputChange}
                  min="0"
                  placeholder="0"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">
                  Present Days
                </label>
                <input
                  type="number"
                  name="present_days"
                  value={formData.present_days}
                  onChange={handleInputChange}
                  min="0"
                  placeholder="0"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">
                  Absent Days
                </label>
                <input
                  type="number"
                  name="absent_days"
                  value={formData.absent_days}
                  onChange={handleInputChange}
                  min="0"
                  placeholder="0"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">
                  Late Days
                </label>
                <input
                  type="number"
                  name="late_days"
                  value={formData.late_days}
                  onChange={handleInputChange}
                  min="0"
                  placeholder="0"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent transition-all"
                />
              </div>
            </div>
          </div>

          {/* Remarks */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-neutral-700 mb-2">
              Remarks
            </label>
            <textarea
              name="remarks"
              value={formData.remarks}
              onChange={handleInputChange}
              rows={3}
              placeholder="Any additional notes..."
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent transition-all resize-none"
            />
          </div>

          {/* Salary Summary */}
          <div className="bg-[#E6F7F7] rounded-xl p-4 mb-6">
            <h3 className="text-sm font-semibold text-neutral-900 mb-3">Salary Summary</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-neutral-600">Base Salary</span>
                <span className="font-medium">{formatCurrency(parseFloat(formData.base_salary) || 0)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-600">Total Allowances</span>
                <span className="font-medium text-green-600">+{formatCurrency(totalAllowances)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-600">Overtime</span>
                <span className="font-medium text-green-600">+{formatCurrency(overtimeAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-600">Bonus</span>
                <span className="font-medium text-green-600">+{formatCurrency(parseFloat(formData.bonus) || 0)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-600">Total Deductions</span>
                <span className="font-medium text-red-600">-{formatCurrency(totalDeductions)}</span>
              </div>
              <div className="border-t border-neutral-300 pt-2 mt-2">
                <div className="flex justify-between">
                  <span className="text-neutral-600">Gross Salary</span>
                  <span className="font-medium">{formatCurrency(grossSalary)}</span>
                </div>
              </div>
              <div className="flex justify-between text-lg font-bold">
                <span className="text-neutral-900">Net Salary</span>
                <span className="text-[#018790]">{formatCurrency(netSalary)}</span>
              </div>
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="border-t border-neutral-200 px-6 py-4 bg-neutral-50 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-sm font-medium text-neutral-700 bg-white border border-neutral-300 rounded-lg hover:bg-neutral-50 transition-colors"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="px-6 py-2.5 text-sm font-medium text-white bg-[#018790] rounded-lg hover:bg-[#016b73] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Creating...
              </>
            ) : (
              'Create Payroll'
            )}
          </button>
        </div>
      </div>
      </div>
    </>
  );
}
