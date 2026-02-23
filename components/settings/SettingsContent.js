'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Building2,
  Users,
  Clock,
  DollarSign,
  FileText,
  Receipt,
  CreditCard,
  BarChart3,
  Shield,
  ArrowLeft,
  Printer
} from 'lucide-react';

// Import all setting sections
import CompanySettings from './CompanySettings';
import EmployeeHRSettings from './EmployeeHRSettings';
import AttendanceSettings from './AttendanceSettings';
import PayrollSettings from './PayrollSettings';
import IncomeInvoiceSettings from './IncomeInvoiceSettings';
import ExpenseSettings from './ExpenseSettings';
import PaymentMethodSettings from './PaymentMethodSettings';
import ReportSettings from './ReportSettings';
import PDFSettings from './PDFSettingsNew';
import SystemSecuritySettings from './SystemSecuritySettings';

export default function SettingsContent() {
  const [activeSection, setActiveSection] = useState('company');
  const router = useRouter();

  const sections = [
    {
      id: 'company',
      name: 'Company & General',
      icon: Building2,
      component: CompanySettings
    },
    {
      id: 'employee',
      name: 'Employee & HR',
      icon: Users,
      component: EmployeeHRSettings
    },
    {
      id: 'attendance',
      name: 'Attendance Rules',
      icon: Clock,
      component: AttendanceSettings
    },
    {
      id: 'payroll',
      name: 'Payroll Rules',
      icon: DollarSign,
      component: PayrollSettings
    },
    {
      id: 'income',
      name: 'Income & Invoice',
      icon: FileText,
      component: IncomeInvoiceSettings
    },
    {
      id: 'expense',
      name: 'Expense Settings',
      icon: Receipt,
      component: ExpenseSettings
    },
    {
      id: 'payment',
      name: 'Payment Methods',
      icon: CreditCard,
      component: PaymentMethodSettings
    },
    {
      id: 'reports',
      name: 'Reports Settings',
      icon: BarChart3,
      component: ReportSettings
    },
    {
      id: 'pdf',
      name: 'PDF Settings',
      icon: Printer,
      component: PDFSettings
    },
    {
      id: 'security',
      name: 'System & Security',
      icon: Shield,
      component: SystemSecuritySettings
    }
  ];

  const ActiveComponent = sections.find(s => s.id === activeSection)?.component;

  return (
    <>
      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
      <div className="flex w-full h-screen overflow-hidden">
        {/* Settings Sidebar */}
        <aside className="fixed left-0 top-0 h-screen w-64 bg-[#018790] text-white flex flex-col shadow-xl z-50">
        {/* Header with Back Button */}
        <div className="p-4 border-b border-white/20">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-base font-bold">Settings</h1>
              <p className="text-xs text-white/70">System Configuration</p>
            </div>
          </div>
        </div>

        {/* Back to Dashboard Link */}
        <div className="px-0 py-2 border-b border-white/20">
          <button
            onClick={() => router.push('/dashboard')}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-white/90 hover:bg-[#016369] hover:text-white transition-all duration-200"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="text-sm">Back to Dashboard</span>
          </button>
        </div>

        {/* Settings Navigation */}
        <nav className="flex-1 overflow-hidden py-3 px-0">
          <div className="h-full overflow-y-auto scrollbar-hide">
            <ul className="space-y-1">
              {sections.map((section) => {
                const Icon = section.icon;
                const isActive = activeSection === section.id;
                return (
                  <li key={section.id}>
                    <button
                      onClick={() => setActiveSection(section.id)}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-none transition-all duration-200 ${
                        isActive
                          ? 'bg-[#016369] text-white font-medium border-l-4 border-white'
                          : 'text-white/90 hover:bg-[#016369] hover:text-white'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span className="text-sm">{section.name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>
      </aside>

      {/* Content Area */}
      <div className="flex-1 ml-64 bg-neutral-50 h-screen overflow-y-auto scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
        <div className={`mx-auto pb-6 ${activeSection === 'pdf' ? 'max-w-6xl' : 'max-w-4xl'}`}>
          {ActiveComponent && <ActiveComponent />}
        </div>
      </div>
      </div>
    </>
  );
}
