'use client';

import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Search, Plus } from 'lucide-react';

export default function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = 'Select...',
  name,
  required = false,
  className = '',
  showAddButton = false,
  addButtonLabel = 'Add Item',
  onAddClick,
  dropDirection = 'down' // 'down' or 'up'
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, bottom: 0, left: 0, width: 0 });
  const dropdownRef = useRef(null);
  const buttonRef = useRef(null);
  const optionsListRef = useRef(null);

  // Normalize options to handle both string arrays and object arrays
  const normalizedOptions = options.map(option => {
    // If option is a string, convert to {value, label} format
    if (typeof option === 'string') {
      return { value: option, label: option };
    }
    // If option is already an object, use as-is
    return option;
  });

  // Filter options based on search query and hide placeholder/default empty values
  const filteredOptions = normalizedOptions.filter(option => {
    const matchesSearch = option.label.toLowerCase().includes(searchQuery.toLowerCase());
    // Hide empty value options (placeholder options like "All Status", "All Payment Types")
    const isNotEmptyValue = option.value !== '';
    return matchesSearch && isNotEmptyValue;
  });

  // Get selected option label
  const selectedOption = normalizedOptions.find(opt => opt.value === value);
  const selectedLabel = selectedOption ? selectedOption.label : placeholder;

  // Calculate dropdown position when opened and on scroll
  useEffect(() => {
    const updatePosition = () => {
      if (isOpen && buttonRef.current) {
        const rect = buttonRef.current.getBoundingClientRect();
        const windowHeight = window.innerHeight;
        setDropdownPosition({
          top: rect.bottom,
          bottom: windowHeight - rect.top,
          left: rect.left,
          width: rect.width
        });
      }
    };

    if (isOpen) {
      updatePosition();
      window.addEventListener('scroll', updatePosition, true);
      window.addEventListener('resize', updatePosition);

      return () => {
        window.removeEventListener('scroll', updatePosition, true);
        window.removeEventListener('resize', updatePosition);
      };
    }
  }, [isOpen]);

  // Auto-scroll to selected value when dropdown opens
  useEffect(() => {
    if (isOpen && value && optionsListRef.current) {
      const selectedElement = optionsListRef.current?.querySelector(`[data-value="${value}"]`);
      if (selectedElement) {
        selectedElement.scrollIntoView({ block: 'nearest', behavior: 'auto' });
      }
    }
  }, [isOpen, value]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
        setSearchQuery('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (optionValue) => {
    onChange({ target: { name, value: optionValue } });
    setIsOpen(false);
    setSearchQuery('');
  };

  const handleAddClick = () => {
    setIsOpen(false);
    setSearchQuery('');
    if (onAddClick) {
      onAddClick();
    }
  };

  return (
    <div ref={dropdownRef} className={`relative ${className}`}>
      {/* Selected Value Display */}
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        suppressHydrationWarning
        className={`w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none bg-white text-left flex items-center justify-between ${
          !value ? 'text-gray-400' : 'text-gray-900'
        }`}
      >
        <span className="truncate">{selectedLabel}</span>
        <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown - Fixed positioning to appear above everything */}
      {isOpen && (
        <div
          className="bg-white border-2 border-gray-300 rounded-lg shadow-2xl overflow-hidden"
          style={{
            position: 'fixed',
            ...(dropDirection === 'up'
              ? { bottom: `${dropdownPosition.bottom + 2}px` }
              : { top: `${dropdownPosition.top + 2}px` }
            ),
            left: `${dropdownPosition.left}px`,
            width: `${dropdownPosition.width}px`,
            boxShadow: '0 10px 40px rgba(0, 0, 0, 0.15)',
            zIndex: 99999
          }}
        >
          {/* Search Input */}
          <div className="bg-white border-b border-gray-200 p-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-sky-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search..."
                className="w-full pl-9 pr-3 py-2 text-sm text-gray-900 placeholder-gray-400 border-2 border-sky-400 bg-white rounded-lg focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          {/* Options List - Shows only 2 items, rest scrollable */}
          <div
            ref={optionsListRef}
            className="overflow-y-auto"
            style={{
              maxHeight: '90px', // Height for exactly 2 options
              scrollbarWidth: 'thin',
              scrollbarColor: '#018790 #f1f1f1'
            }}
          >
            <style jsx>{`
              div::-webkit-scrollbar {
                width: 6px;
              }
              div::-webkit-scrollbar-track {
                background: #f1f1f1;
                border-radius: 4px;
              }
              div::-webkit-scrollbar-thumb {
                background: #018790;
                border-radius: 4px;
              }
              div::-webkit-scrollbar-thumb:hover {
                background: #016970;
              }
            `}</style>
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => (
                <button
                  key={option.value}
                  data-value={option.value}
                  type="button"
                  onClick={() => handleSelect(option.value)}
                  className="w-full px-4 py-2.5 text-left text-sm text-gray-900 hover:bg-gray-50 transition-colors"
                >
                  {option.label}
                </button>
              ))
            ) : (
              <div className="px-4 py-3 text-sm text-gray-500 text-center">
                No options found
              </div>
            )}
          </div>

          {/* Add Button */}
          {showAddButton && (
            <div className="bg-white border-t border-gray-200 p-2">
              <button
                type="button"
                onClick={handleAddClick}
                className="w-full px-4 py-2 text-sm font-medium text-[#018790] bg-[#018790]/10 rounded-lg flex items-center justify-center gap-2 hover:bg-[#018790]/20 transition-colors"
              >
                <Plus className="w-4 h-4" />
                {addButtonLabel}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
