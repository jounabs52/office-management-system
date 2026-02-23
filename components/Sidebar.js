'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronDown, ChevronUp } from 'lucide-react';

function LogoutButton() {
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
      });
      router.push('/login');
      router.refresh();
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  return (
    <button
      onClick={handleLogout}
      suppressHydrationWarning
      className="w-full flex items-center gap-2 px-3 py-2 rounded-none text-red-400 hover:bg-[#016369] hover:text-red-300 transition-all duration-200"
    >
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
        />
      </svg>
      <span className="text-sm">Logout</span>
    </button>
  );
}

export default function Sidebar() {
  const pathname = usePathname();
  const [salesOpen, setSalesOpen] = useState(pathname.startsWith('/sales'));
  const [paymentsOpen, setPaymentsOpen] = useState(pathname.startsWith('/payments'));
  const [ledgerOpen, setLedgerOpen] = useState(pathname.startsWith('/ledger'));
  const [invoicesOpen, setInvoicesOpen] = useState(pathname.startsWith('/invoices'));

  const navigationItems = [
    {
      name: 'Dashboard',
      href: '/dashboard',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
        </svg>
      ),
    },
    {
      name: 'Employees',
      href: '/employees',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M17 20v-2a4 4 0 00-3-3.87M7 20v-2a4 4 0 013-3.87m3-2.13a4 4 0 10-6 0m6 0a4 4 0 11-6 0"
          />
        </svg>
      ),
    },
    {
      name: 'Departments',
      href: '/departments',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M3 7h18M3 12h18M3 17h18"
          />
        </svg>
      ),
    },
    {
      name: 'Designations',
      href: '/designations',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 17l4.9 3-1.9-5.7L19 9h-5.8L12 3 10.8 9H5l3.9 5.3L7 20z"
          />
        </svg>
      ),
    },
    {
      name: 'Attendance',
      href: '/attendance',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
    },
    {
      name: 'Payroll',
      href: '/payroll',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
    },
    {
      name: 'Products',
      href: '/projects',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
        </svg>
      ),
    },
    {
      name: 'Hardware',
      href: '/hardware',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        </svg>
      ),
    },
    {
      name: 'Services',
      href: '/services',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      ),
    },
  ];

  // Sales submenu items
  const salesSubItems = [
    {
      name: 'New Sale Order',
      href: '/sales/new',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
        </svg>
      ),
    },
    {
      name: 'Sales Order History',
      href: '/sales',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
      ),
    },
  ];

  // Payments submenu items
  const paymentsSubItems = [
    {
      name: 'Payment History',
      href: '/payments/history',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
    },
    {
      name: 'Payment In',
      href: '/payments/payment-in',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
        </svg>
      ),
    },
    {
      name: 'Payment Out',
      href: '/payments/payment-out',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
        </svg>
      ),
    },
  ];

  // Ledger submenu items
  const ledgerSubItems = [
    {
      name: 'Customer Ledger',
      href: '/ledger/customer',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
    },
    {
      name: 'Supplier Ledger',
      href: '/ledger/supplier',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        </svg>
      ),
    },
  ];

  // Invoice submenu items
  const invoiceSubItems = [
    {
      name: 'Sales Invoices',
      href: '/invoices/sales',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
    },
    {
      name: 'Purchase Invoices',
      href: '/invoices/purchase',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
        </svg>
      ),
    },
  ];

  const navigationItemsAfterSales = [
    {
      name: 'Customers',
      href: '/customers',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
    },
    {
      name: 'Reports',
      href: '/reports',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
    },
    {
      name: 'Settings',
      href: '/settings',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
    },
  ];

  const isSalesActive = pathname.startsWith('/sales');
  const isPaymentsActive = pathname.startsWith('/payments');
  const isLedgerActive = pathname.startsWith('/ledger');
  const isInvoicesActive = pathname.startsWith('/invoices');

  return (
    <aside className="fixed left-0 top-0 h-screen w-54 bg-[#018790] text-white flex flex-col shadow-xl z-50">
      {/* Logo Section */}
      <div className="p-3 border-b border-white/20">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center">
            <svg
              className="w-5 h-5 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
              />
            </svg>
          </div>
          <div>
            <h1 className="text-base font-bold">FinDash</h1>
            <p className="text-xs text-white/70">Management System</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-hidden py-2 px-0">
        <div className="h-full overflow-y-auto scrollbar-hide">
          <ul className="space-y-0.5">
            {/* Regular navigation items before Sales */}
            {navigationItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <li key={item.name}>
                  <Link
                    href={item.href}
                    className={`flex items-center gap-2 px-3 py-2 rounded-none transition-all duration-200 ${
                      isActive
                        ? 'bg-[#016369] text-white font-medium border-l-4 border-white'
                        : 'text-white/90 hover:bg-[#016369] hover:text-white'
                    }`}
                  >
                    <span>{item.icon}</span>
                    <span className="text-sm">{item.name}</span>
                  </Link>
                </li>
              );
            })}

            {/* Sales Dropdown Menu */}
            <li>
              <button
                onClick={() => setSalesOpen(!salesOpen)}
                suppressHydrationWarning
                className={`w-full flex items-center justify-between px-3 py-2 rounded-none transition-all duration-200 ${
                  isSalesActive
                    ? 'bg-[#016369] text-white font-medium border-l-4 border-white'
                    : 'text-white/90 hover:bg-[#016369] hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  <span className="text-sm">Sales</span>
                </div>
                {salesOpen ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>

              {/* Sales Submenu */}
              {salesOpen && (
                <ul className="bg-[#016369]/50 py-0.5">
                  {salesSubItems.map((subItem) => {
                    const isSubActive = pathname === subItem.href;
                    return (
                      <li key={subItem.name}>
                        <Link
                          href={subItem.href}
                          className={`flex items-center gap-2 pl-10 pr-3 py-1.5 transition-all duration-200 ${
                            isSubActive
                              ? 'bg-[#016369] text-white font-medium'
                              : 'text-white/80 hover:bg-[#016369] hover:text-white'
                          }`}
                        >
                          <span>{subItem.icon}</span>
                          <span className="text-sm">{subItem.name}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>

            {/* Expenses Menu */}
            <li>
              <Link
                href="/expenses"
                className={`flex items-center gap-2 px-3 py-2 rounded-none transition-all duration-200 ${
                  pathname === '/expenses'
                    ? 'bg-[#016369] text-white font-medium border-l-4 border-white'
                    : 'text-white/90 hover:bg-[#016369] hover:text-white'
                }`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <span className="text-sm">Expenses</span>
              </Link>
            </li>

            {/* Payments Dropdown Menu */}
            <li>
              <button
                onClick={() => setPaymentsOpen(!paymentsOpen)}
                suppressHydrationWarning
                className={`w-full flex items-center justify-between px-3 py-2 rounded-none transition-all duration-200 ${
                  isPaymentsActive
                    ? 'bg-[#016369] text-white font-medium border-l-4 border-white'
                    : 'text-white/90 hover:bg-[#016369] hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="text-sm">Payments</span>
                </div>
                {paymentsOpen ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>

              {/* Payments Submenu */}
              {paymentsOpen && (
                <ul className="bg-[#016369]/50 py-0.5">
                  {paymentsSubItems.map((subItem) => {
                    const isSubActive = pathname === subItem.href;
                    return (
                      <li key={subItem.name}>
                        <Link
                          href={subItem.href}
                          className={`flex items-center gap-2 pl-10 pr-3 py-1.5 transition-all duration-200 ${
                            isSubActive
                              ? 'bg-[#016369] text-white font-medium'
                              : 'text-white/80 hover:bg-[#016369] hover:text-white'
                          }`}
                        >
                          <span>{subItem.icon}</span>
                          <span className="text-sm">{subItem.name}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>

            {/* Ledger Dropdown Menu */}
            <li>
              <button
                onClick={() => setLedgerOpen(!ledgerOpen)}
                suppressHydrationWarning
                className={`w-full flex items-center justify-between px-3 py-2 rounded-none transition-all duration-200 ${
                  isLedgerActive
                    ? 'bg-[#016369] text-white font-medium border-l-4 border-white'
                    : 'text-white/90 hover:bg-[#016369] hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <span className="text-sm">Ledger</span>
                </div>
                {ledgerOpen ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>

              {/* Ledger Submenu */}
              {ledgerOpen && (
                <ul className="bg-[#016369]/50 py-0.5">
                  {ledgerSubItems.map((subItem) => {
                    const isSubActive = pathname === subItem.href;
                    return (
                      <li key={subItem.name}>
                        <Link
                          href={subItem.href}
                          className={`flex items-center gap-2 pl-10 pr-3 py-1.5 transition-all duration-200 ${
                            isSubActive
                              ? 'bg-[#016369] text-white font-medium'
                              : 'text-white/80 hover:bg-[#016369] hover:text-white'
                          }`}
                        >
                          <span>{subItem.icon}</span>
                          <span className="text-sm">{subItem.name}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>

            {/* Invoices Dropdown Menu */}
            <li>
              <button
                onClick={() => setInvoicesOpen(!invoicesOpen)}
                suppressHydrationWarning
                className={`w-full flex items-center justify-between px-3 py-2 rounded-none transition-all duration-200 ${
                  isInvoicesActive
                    ? 'bg-[#016369] text-white font-medium border-l-4 border-white'
                    : 'text-white/90 hover:bg-[#016369] hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <span className="text-sm">Invoices</span>
                </div>
                {invoicesOpen ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>

              {/* Invoices Submenu */}
              {invoicesOpen && (
                <ul className="bg-[#016369]/50 py-0.5">
                  {invoiceSubItems.map((subItem) => {
                    const isSubActive = pathname === subItem.href;
                    return (
                      <li key={subItem.name}>
                        <Link
                          href={subItem.href}
                          className={`flex items-center gap-2 pl-10 pr-3 py-1.5 transition-all duration-200 ${
                            isSubActive
                              ? 'bg-[#016369] text-white font-medium'
                              : 'text-white/80 hover:bg-[#016369] hover:text-white'
                          }`}
                        >
                          <span>{subItem.icon}</span>
                          <span className="text-sm">{subItem.name}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>

            {/* Regular navigation items after Sales */}
            {navigationItemsAfterSales.map((item) => {
              const isActive = pathname === item.href;
              return (
                <li key={item.name}>
                  <Link
                    href={item.href}
                    className={`flex items-center gap-2 px-3 py-2 rounded-none transition-all duration-200 ${
                      isActive
                        ? 'bg-[#016369] text-white font-medium border-l-4 border-white'
                        : 'text-white/90 hover:bg-[#016369] hover:text-white'
                    }`}
                  >
                    <span>{item.icon}</span>
                    <span className="text-sm">{item.name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      {/* Logout Button */}
      <div className="border-t border-white/20">
        <LogoutButton />
      </div>
    </aside>
  );
}
