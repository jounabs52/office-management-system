'use client';

import { X, DollarSign, User, Calendar, Clock, Building, Briefcase, FileText, CheckCircle, AlertCircle } from 'lucide-react';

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

export default function ViewPayrollModal({ isOpen, payroll, onClose }) {
  if (!isOpen || !payroll) return null;

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 2
    }).format(amount || 0);
  };

  const getMonthName = (monthNum) => {
    const month = MONTHS.find(m => m.value === monthNum);
    return month ? month.label : monthNum;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'paid':
        return 'bg-green-100 text-green-700';
      case 'pending':
        return 'bg-yellow-100 text-yellow-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const employeeName = payroll.employees
    ? `${payroll.employees.first_name} ${payroll.employees.last_name}`
    : 'Unknown Employee';

  const allowances = payroll.allowances && typeof payroll.allowances === 'object'
    ? Object.entries(payroll.allowances)
    : [];

  const deductions = payroll.deductions && typeof payroll.deductions === 'object'
    ? Object.entries(payroll.deductions)
    : [];

  return (
    <>
      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
      <div className="fixed inset-0 z-50 overflow-hidden backdrop-blur-sm bg-white/30">
        <div className="absolute inset-0" onClick={onClose} />

        <div className="absolute inset-y-0 right-0 max-w-2xl w-full bg-white shadow-2xl flex flex-col">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#018790] to-[#016b73] px-6 py-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center">
                <FileText className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">Payroll Details</h2>
                <p className="text-sm text-white/80">{getMonthName(payroll.month)} {payroll.year}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5 text-white" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6 scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
          {/* Status Banner */}
          <div className={`mb-6 p-4 rounded-xl flex items-center gap-3 ${
            payroll.status === 'paid' ? 'bg-green-50 border border-green-200' : 'bg-yellow-50 border border-yellow-200'
          }`}>
            {payroll.status === 'paid' ? (
              <CheckCircle className="w-5 h-5 text-green-600" />
            ) : (
              <AlertCircle className="w-5 h-5 text-yellow-600" />
            )}
            <div>
              <p className={`font-medium ${payroll.status === 'paid' ? 'text-green-900' : 'text-yellow-900'}`}>
                {payroll.status === 'paid' ? 'Payment Completed' : 'Payment Pending'}
              </p>
              {payroll.status === 'paid' && payroll.payment_date && (
                <p className="text-sm text-green-700">
                  Paid on {new Date(payroll.payment_date).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>

          {/* Employee Information */}
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-neutral-900 mb-4 flex items-center gap-2">
              <User className="w-4 h-4 text-[#018790]" />
              Employee Information
            </h3>
            <div className="bg-neutral-50 rounded-xl p-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-neutral-500 mb-1">Employee Name</p>
                  <p className="text-sm font-medium text-neutral-900">{employeeName}</p>
                </div>
                <div>
                  <p className="text-xs text-neutral-500 mb-1">Employee ID</p>
                  <p className="text-sm font-medium text-neutral-900">{payroll.employees?.employee_id || '-'}</p>
                </div>
                <div>
                  <p className="text-xs text-neutral-500 mb-1">Department</p>
                  <p className="text-sm font-medium text-neutral-900">{payroll.employees?.departments?.name || '-'}</p>
                </div>
                <div>
                  <p className="text-xs text-neutral-500 mb-1">Designation</p>
                  <p className="text-sm font-medium text-neutral-900">{payroll.employees?.designations?.name || '-'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Payroll Period */}
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-neutral-900 mb-4 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#018790]" />
              Payroll Period
            </h3>
            <div className="bg-neutral-50 rounded-xl p-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-neutral-500 mb-1">Month</p>
                  <p className="text-sm font-medium text-neutral-900">{getMonthName(payroll.month)}</p>
                </div>
                <div>
                  <p className="text-xs text-neutral-500 mb-1">Year</p>
                  <p className="text-sm font-medium text-neutral-900">{payroll.year}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Attendance Summary */}
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-neutral-900 mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#018790]" />
              Attendance Summary
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-neutral-50 rounded-lg p-3 text-center">
                <p className="text-xs text-neutral-500 mb-1">Working Days</p>
                <p className="text-lg font-bold text-neutral-900">{payroll.working_days || '-'}</p>
              </div>
              <div className="bg-green-50 rounded-lg p-3 text-center">
                <p className="text-xs text-green-600 mb-1">Present Days</p>
                <p className="text-lg font-bold text-green-700">{payroll.present_days || '-'}</p>
              </div>
              <div className="bg-red-50 rounded-lg p-3 text-center">
                <p className="text-xs text-red-600 mb-1">Absent Days</p>
                <p className="text-lg font-bold text-red-700">{payroll.absent_days || '-'}</p>
              </div>
              <div className="bg-yellow-50 rounded-lg p-3 text-center">
                <p className="text-xs text-yellow-600 mb-1">Late Days</p>
                <p className="text-lg font-bold text-yellow-700">{payroll.late_days || '-'}</p>
              </div>
            </div>
          </div>

          {/* Salary Breakdown */}
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-neutral-900 mb-4 flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-[#018790]" />
              Salary Breakdown
            </h3>
            <div className="bg-[#E6F7F7] rounded-xl p-4">
              <div className="space-y-3">
                {/* Base Salary */}
                <div className="flex justify-between items-center py-2 border-b border-neutral-200">
                  <span className="text-sm text-neutral-600">Base Salary</span>
                  <span className="text-sm font-medium text-neutral-900">{formatCurrency(payroll.base_salary)}</span>
                </div>

                {/* Allowances */}
                {allowances.length > 0 && (
                  <div className="py-2 border-b border-neutral-200">
                    <p className="text-xs font-semibold text-neutral-700 mb-2">Allowances</p>
                    {allowances.map(([name, amount]) => (
                      <div key={name} className="flex justify-between items-center py-1">
                        <span className="text-sm text-neutral-600 pl-3">{name}</span>
                        <span className="text-sm font-medium text-green-600">+{formatCurrency(amount)}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Overtime */}
                {(payroll.overtime_hours > 0 || payroll.overtime_amount > 0) && (
                  <div className="flex justify-between items-center py-2 border-b border-neutral-200">
                    <span className="text-sm text-neutral-600">
                      Overtime ({payroll.overtime_hours || 0} hrs)
                    </span>
                    <span className="text-sm font-medium text-green-600">+{formatCurrency(payroll.overtime_amount)}</span>
                  </div>
                )}

                {/* Bonus */}
                {payroll.bonus > 0 && (
                  <div className="flex justify-between items-center py-2 border-b border-neutral-200">
                    <span className="text-sm text-neutral-600">Bonus</span>
                    <span className="text-sm font-medium text-green-600">+{formatCurrency(payroll.bonus)}</span>
                  </div>
                )}

                {/* Deductions */}
                {deductions.length > 0 && (
                  <div className="py-2 border-b border-neutral-200">
                    <p className="text-xs font-semibold text-neutral-700 mb-2">Deductions</p>
                    {deductions.map(([name, amount]) => (
                      <div key={name} className="flex justify-between items-center py-1">
                        <span className="text-sm text-neutral-600 pl-3">{name}</span>
                        <span className="text-sm font-medium text-red-600">-{formatCurrency(amount)}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Gross Salary */}
                <div className="flex justify-between items-center py-2 border-b border-neutral-200">
                  <span className="text-sm font-medium text-neutral-700">Gross Salary</span>
                  <span className="text-sm font-bold text-neutral-900">{formatCurrency(payroll.gross_salary)}</span>
                </div>

                {/* Total Deductions */}
                <div className="flex justify-between items-center py-2 border-b border-neutral-200">
                  <span className="text-sm font-medium text-neutral-700">Total Deductions</span>
                  <span className="text-sm font-bold text-red-600">-{formatCurrency(payroll.total_deductions)}</span>
                </div>

                {/* Net Salary */}
                <div className="flex justify-between items-center pt-3 mt-2">
                  <span className="text-base font-bold text-neutral-900">Net Salary</span>
                  <span className="text-xl font-bold text-[#018790]">{formatCurrency(payroll.net_salary)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Payment Information */}
          {payroll.status === 'paid' && (
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-neutral-900 mb-4 flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[#018790]" />
                Payment Information
              </h3>
              <div className="bg-neutral-50 rounded-xl p-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-neutral-500 mb-1">Payment Method</p>
                    <p className="text-sm font-medium text-neutral-900 capitalize">
                      {payroll.payment_method?.replace('_', ' ') || '-'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-neutral-500 mb-1">Payment Date</p>
                    <p className="text-sm font-medium text-neutral-900">
                      {payroll.payment_date ? new Date(payroll.payment_date).toLocaleDateString() : '-'}
                    </p>
                  </div>
                  {payroll.transaction_id && (
                    <div className="col-span-2">
                      <p className="text-xs text-neutral-500 mb-1">Transaction ID</p>
                      <p className="text-sm font-medium text-neutral-900">{payroll.transaction_id}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Remarks */}
          {payroll.remarks && (
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-neutral-900 mb-4 flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#018790]" />
                Remarks
              </h3>
              <div className="bg-neutral-50 rounded-xl p-4">
                <p className="text-sm text-neutral-700">{payroll.remarks}</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-neutral-200 px-6 py-4 bg-neutral-50 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 text-sm font-medium text-neutral-700 bg-white border border-neutral-300 rounded-lg hover:bg-neutral-50 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
      </div>
    </>
  );
}
