'use client';

import { X, Calendar, DollarSign, Tag, User, FileText, MessageSquare, Clock } from 'lucide-react';

export default function ViewExpenseModal({
  isOpen,
  onClose,
  expense,
  onEdit,
  formatCurrency,
  formatDate,
  getStatusBadge
}) {
  if (!isOpen || !expense) return null;

  return (
    <div
      className="fixed inset-0 backdrop-blur-sm bg-black/30 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#018790] to-[#016970] text-white px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold">Expense Details</h2>
              <p className="text-xs text-white/80 mt-0.5">View complete expense information</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/20 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content - Scrollable */}
        <style jsx>{`
          .scrollbar-hide::-webkit-scrollbar {
            display: none;
          }
          .scrollbar-hide {
            -ms-overflow-style: none;
            scrollbar-width: none;
          }
        `}</style>
        <div className="flex-1 overflow-y-auto scrollbar-hide p-6 space-y-6">
          {/* Amount & Date Card */}
          <div className="bg-gradient-to-br from-[#E6F7F7] to-white rounded-xl p-5 border border-neutral-200">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="flex items-center gap-2 text-xs font-semibold text-neutral-600 mb-2 uppercase tracking-wide">
                  <Calendar className="w-4 h-4 text-[#018790]" />
                  Expense Date
                </label>
                <p className="text-base font-semibold text-neutral-900">
                  {formatDate(expense.expense_date)}
                </p>
              </div>
              <div className="text-right">
                <label className="flex items-center justify-end gap-2 text-xs font-semibold text-neutral-600 mb-2 uppercase tracking-wide">
                  <DollarSign className="w-4 h-4 text-red-600" />
                  Amount
                </label>
                <p className="text-2xl font-bold text-red-600">
                  {formatCurrency(expense.amount)}
                </p>
              </div>
            </div>
          </div>

          {/* Title */}
          <div className="bg-white rounded-xl p-5 border border-neutral-200">
            <label className="flex items-center gap-2 text-xs font-semibold text-neutral-600 mb-2 uppercase tracking-wide">
              <FileText className="w-4 h-4 text-[#018790]" />
              Title
            </label>
            <p className="text-lg font-semibold text-neutral-900">
              {expense.title}
            </p>
          </div>

          {/* Category & Payment Status */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white rounded-xl p-5 border border-neutral-200">
              <label className="flex items-center gap-2 text-xs font-semibold text-neutral-600 mb-3 uppercase tracking-wide">
                <Tag className="w-4 h-4 text-[#018790]" />
                Category
              </label>
              <span className="inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-medium bg-blue-100 text-blue-700 border border-blue-200">
                {expense.expense_categories?.name || '-'}
              </span>
            </div>
            <div className="bg-white rounded-xl p-5 border border-neutral-200">
              <label className="flex items-center gap-2 text-xs font-semibold text-neutral-600 mb-3 uppercase tracking-wide">
                <DollarSign className="w-4 h-4 text-[#018790]" />
                Payment Status
              </label>
              <div>{getStatusBadge(expense.payment_status || 'pending')}</div>
            </div>
          </div>

          {/* Transaction Details (if available) */}
          {(expense.transaction_id || expense.bank_name) && (
            <div className="bg-gradient-to-br from-blue-50 to-white rounded-xl p-5 border border-blue-200">
              <h3 className="text-sm font-semibold text-neutral-900 mb-3">Transaction Details</h3>
              <div className="space-y-2">
                {expense.transaction_id && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-neutral-600">Transaction ID:</span>
                    <span className="text-sm font-semibold text-[#018790]">
                      {expense.transaction_id}
                    </span>
                  </div>
                )}
                {expense.bank_name && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-neutral-600">Bank Name:</span>
                    <span className="text-sm font-medium text-neutral-900">
                      {expense.bank_name}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Employee */}
          {expense.employees && (
            <div className="bg-white rounded-xl p-5 border border-neutral-200">
              <label className="flex items-center gap-2 text-xs font-semibold text-neutral-600 mb-3 uppercase tracking-wide">
                <User className="w-4 h-4 text-[#018790]" />
                Employee
              </label>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#018790] to-[#016970] flex items-center justify-center text-white font-semibold text-sm">
                  {expense.employees.first_name[0]}{expense.employees.last_name[0]}
                </div>
                <div>
                  <p className="text-sm font-semibold text-neutral-900">
                    {expense.employees.first_name} {expense.employees.last_name}
                  </p>
                  {expense.employees.employee_id && (
                    <p className="text-xs text-neutral-500">
                      ID: {expense.employees.employee_id}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Description */}
          {expense.description && (
            <div className="bg-white rounded-xl p-5 border border-neutral-200">
              <label className="flex items-center gap-2 text-xs font-semibold text-neutral-600 mb-3 uppercase tracking-wide">
                <FileText className="w-4 h-4 text-[#018790]" />
                Description
              </label>
              <p className="text-sm text-neutral-700 leading-relaxed whitespace-pre-wrap">
                {expense.description}
              </p>
            </div>
          )}

          {/* Remarks */}
          {expense.remarks && (
            <div className="bg-amber-50 rounded-xl p-5 border border-amber-200">
              <label className="flex items-center gap-2 text-xs font-semibold text-amber-900 mb-3 uppercase tracking-wide">
                <MessageSquare className="w-4 h-4 text-amber-600" />
                Remarks
              </label>
              <p className="text-sm text-amber-900 leading-relaxed whitespace-pre-wrap">
                {expense.remarks}
              </p>
            </div>
          )}

          {/* Meta Information */}
          <div className="bg-neutral-50 rounded-xl p-5 border border-neutral-200">
            <div className="flex items-center gap-4 text-xs text-neutral-600">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-neutral-400" />
                <span>Created: {formatDate(expense.created_at)}</span>
              </div>
              {expense.id && (
                <>
                  <span className="text-neutral-300">•</span>
                  <span>ID: #{expense.id}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Footer - Fixed */}
        <div className="bg-neutral-50 px-6 py-4 border-t border-neutral-200 flex gap-3">
          <button
            onClick={() => {
              onClose();
              onEdit(expense);
            }}
            className="flex-1 px-6 py-3 bg-gradient-to-r from-[#018790] to-[#016970] text-white rounded-lg hover:shadow-lg font-semibold transition-all transform hover:scale-[1.02]"
          >
            Edit Expense
          </button>
          <button
            onClick={onClose}
            className="flex-1 px-6 py-3 border-2 border-neutral-300 text-neutral-700 rounded-lg hover:bg-neutral-100 font-semibold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
