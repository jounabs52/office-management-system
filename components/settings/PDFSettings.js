'use client';

import { useState, useEffect, useRef } from 'react';
import { Printer, Save, X, RotateCcw, ChevronDown, Search } from 'lucide-react';

// Custom Dropdown Component
function CustomDropdown({ label, name, value, options, onChange, placeholder = 'Select option' }) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredOptions = options.filter(opt =>
    opt.label.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const selectedOption = options.find(opt => opt.value === value);

  return (
    <div className="relative" ref={dropdownRef}>
      <label className="block text-sm font-medium text-neutral-700 mb-2">{label}</label>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent bg-white text-left flex items-center justify-between"
      >
        <span className={selectedOption ? 'text-neutral-900' : 'text-neutral-400'}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown className={`w-4 h-4 text-neutral-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-neutral-200 rounded-lg shadow-lg z-50 max-h-60 overflow-hidden">
          {options.length > 5 && (
            <div className="p-2 border-b border-neutral-100">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                <input
                  type="text"
                  placeholder="Search..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-[#018790] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] text-sm"
                  onClick={(e) => e.stopPropagation()}
                />
              </div>
            </div>
          )}
          <div className="overflow-y-auto max-h-48">
            {filteredOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  onChange({ target: { name, value: option.value } });
                  setIsOpen(false);
                  setSearchTerm('');
                }}
                className={`w-full px-4 py-2.5 text-left hover:bg-neutral-50 transition-colors text-sm ${
                  value === option.value ? 'bg-[#E6F7F7] text-[#018790] font-medium' : 'text-neutral-700'
                }`}
              >
                {option.label}
              </button>
            ))}
            {filteredOptions.length === 0 && (
              <div className="px-4 py-3 text-sm text-neutral-500 text-center">No options found</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Color Input Component - Shows color picker directly
function ColorInput({ label, name, value, onChange }) {
  const handleColorPickerChange = (e) => {
    onChange({ target: { name, value: e.target.value } });
  };

  return (
    <div>
      <label className="block text-sm font-medium text-neutral-700 mb-2">{label}</label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          name={name}
          value={value || '#000000'}
          onChange={handleColorPickerChange}
          className="w-12 h-10 rounded-lg border border-neutral-300 cursor-pointer p-1"
        />
        <span className="text-sm text-neutral-600 uppercase font-mono">{value}</span>
      </div>
    </div>
  );
}

export default function PDFSettings() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  // Default PDF settings - Green theme like the screenshot
  const defaultSettings = {
    // Page Settings
    page_size: 'A4',
    orientation: 'portrait',
    margin: 'normal',

    // Font Settings
    font_family: 'Helvetica',
    font_size: '10',
    content_scale: '100', // Zoom percentage

    // Color Settings - Green theme
    primary_color: '#4CAF50',
    secondary_color: '#1f2937',
    text_color: '#000000',
    background_color: '#ffffff',
    header_background_color: '#4CAF50',
    section_header_color: '#4CAF50',
    table_header_color: '#4CAF50',
    alternate_row_color: '#F8FAFC',

    // Logo Settings
    include_logo: true,
    logo_position: 'left',
    logo_size: '80', // in pixels
    logo_style: 'rounded',
    logo_background_color: '#ffffff',
    logo_has_background: true,

    // Layout Settings
    layout_format: 'key_value', // 'key_value' or 'table'
    field_order: 'field_first', // 'field_first' or 'value_first'

    // Header & Footer
    include_header: true,
    header_text: '',
    include_footer: true,
    footer_text: '',
    include_page_numbers: true,
    include_print_date: true,
    include_generated_date: true,
    include_section_text: false,

    // Footer Company Info Settings
    footer_company_name: true,
    footer_company_email: true,
    footer_company_phone: true,
    footer_company_address: true,

    // Table & Border Settings
    table_style: 'grid',
    border_style: 'thin',
    cell_padding: 'medium',
    line_width: 'thin'
  };

  const [formData, setFormData] = useState(defaultSettings);

  const pageSizes = [
    { value: 'A4', label: 'A4' },
    { value: 'A3', label: 'A3' },
    { value: 'Letter', label: 'Letter' },
    { value: 'Legal', label: 'Legal' }
  ];

  const orientations = [
    { value: 'portrait', label: 'Portrait' },
    { value: 'landscape', label: 'Landscape' }
  ];

  const margins = [
    { value: 'narrow', label: 'Narrow' },
    { value: 'normal', label: 'Normal' },
    { value: 'wide', label: 'Wide' }
  ];

  const fontFamilies = [
    { value: 'Helvetica', label: 'Helvetica' },
    { value: 'Times-Roman', label: 'Times New Roman' },
    { value: 'Courier', label: 'Courier' },
    { value: 'Arial', label: 'Arial' }
  ];

  const fontSizes = [
    { value: '6', label: '6 pt' },
    { value: '7', label: '7 pt' },
    { value: '8', label: '8 pt' },
    { value: '9', label: '9 pt' },
    { value: '10', label: '10 pt' },
    { value: '11', label: '11 pt' },
    { value: '12', label: '12 pt' },
    { value: '14', label: '14 pt' }
  ];

  const contentScales = [
    { value: '80', label: '80%' },
    { value: '90', label: '90%' },
    { value: '100', label: '100% (Default)' },
    { value: '110', label: '110%' },
    { value: '120', label: '120%' },
    { value: '130', label: '130%' },
    { value: '150', label: '150%' }
  ];

  const logoPositions = [
    { value: 'left', label: 'Left' },
    { value: 'center', label: 'Center' },
    { value: 'right', label: 'Right' }
  ];

  const logoSizeOptions = [
    { value: '30', label: '30px (Extra Small)' },
    { value: '40', label: '40px (Small)' },
    { value: '50', label: '50px (Medium Small)' },
    { value: '60', label: '60px (Medium)' },
    { value: '70', label: '70px (Medium Large)' },
    { value: '80', label: '80px (Large)' },
    { value: '100', label: '100px (Extra Large)' },
    { value: '120', label: '120px (Huge)' }
  ];

  const logoStyles = [
    { value: 'none', label: 'None (Original)' },
    { value: 'square', label: 'Square' },
    { value: 'rounded', label: 'Rounded' },
    { value: 'circle', label: 'Circle' }
  ];

  const layoutFormats = [
    { value: 'key_value', label: 'Key-Value Pairs' },
    { value: 'table', label: 'Table Format' }
  ];

  const fieldOrders = [
    { value: 'field_first', label: 'Field First, Then Value' },
    { value: 'value_first', label: 'Value First, Then Field' }
  ];

  const tableStyles = [
    { value: 'grid', label: 'Grid' },
    { value: 'striped', label: 'Striped' },
    { value: 'bordered', label: 'Bordered' },
    { value: 'minimal', label: 'Minimal' }
  ];

  const borderStyles = [
    { value: 'thin', label: 'Thin' },
    { value: 'medium', label: 'Medium' },
    { value: 'thick', label: 'Thick' }
  ];

  const cellPaddings = [
    { value: 'small', label: 'Small' },
    { value: 'medium', label: 'Medium' },
    { value: 'large', label: 'Large' }
  ];

  const lineWidths = [
    { value: 'thin', label: 'Thin' },
    { value: 'medium', label: 'Medium' },
    { value: 'thick', label: 'Thick' }
  ];

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await fetch('/api/settings?category=pdf_settings');
      if (response.ok) {
        const data = await response.json();
        if (data.settings && Object.keys(data.settings).length > 0) {
          setFormData(prev => ({
            ...prev,
            ...data.settings
          }));
        }
      }
    } catch (err) {
      console.error('Error fetching PDF settings:', err);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleReset = () => {
    setFormData(defaultSettings);
    setSuccess('Settings reset to defaults. Click Save to apply.');
    setTimeout(() => setSuccess(''), 3000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          category: 'pdf_settings',
          settings: formData
        })
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess('PDF settings updated successfully!');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(data.error || 'Failed to update settings');
      }
    } catch (err) {
      setError('Failed to update settings');
      console.error('Error updating PDF settings:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-3 pt-2">
      <div className="bg-white rounded-xl border border-neutral-200 p-4">
        {/* Header */}
        <div className="flex items-center gap-3 mb-4 pb-4 border-b border-neutral-200">
          <div className="w-10 h-10 bg-[#E6F7F7] rounded-lg flex items-center justify-center">
            <Printer className="w-5 h-5 text-[#018790]" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-neutral-900">PDF Settings</h2>
            <p className="text-sm text-neutral-500">Configure PDF export styles and formatting</p>
          </div>
        </div>

        {/* Content */}
        <div>
          {success && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg flex items-center justify-between">
              <span className="text-sm">{success}</span>
              <button onClick={() => setSuccess('')}><X className="w-4 h-4" /></button>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center justify-between">
              <span className="text-sm">{error}</span>
              <button onClick={() => setError('')}><X className="w-4 h-4" /></button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* PDF Settings */}
            <div className="space-y-6">
              {/* PAGE SETTINGS */}
              <div>
                <h3 className="text-sm font-semibold text-neutral-900 mb-4 uppercase tracking-wide">Page Settings</h3>
                <div className="grid grid-cols-3 gap-4">
                  <CustomDropdown
                    label="Page Size"
                    name="page_size"
                    value={formData.page_size}
                    options={pageSizes}
                    onChange={handleChange}
                  />
                  <CustomDropdown
                    label="Orientation"
                    name="orientation"
                    value={formData.orientation}
                    options={orientations}
                    onChange={handleChange}
                  />
                  <CustomDropdown
                    label="Margin"
                    name="margin"
                    value={formData.margin}
                    options={margins}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* FONT SETTINGS */}
              <div className="pt-6 border-t border-neutral-200">
                <h3 className="text-sm font-semibold text-neutral-900 mb-4 uppercase tracking-wide">Font Settings</h3>
                <div className="grid grid-cols-3 gap-4">
                  <CustomDropdown
                    label="Font Family"
                    name="font_family"
                    value={formData.font_family}
                    options={fontFamilies}
                    onChange={handleChange}
                  />
                  <CustomDropdown
                    label="Font Size (pt)"
                    name="font_size"
                    value={formData.font_size}
                    options={fontSizes}
                    onChange={handleChange}
                  />
                  <CustomDropdown
                    label="Content Scale (Zoom)"
                    name="content_scale"
                    value={formData.content_scale}
                    options={contentScales}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* LAYOUT SETTINGS */}
              <div className="pt-6 border-t border-neutral-200">
                <h3 className="text-sm font-semibold text-neutral-900 mb-4 uppercase tracking-wide">Layout Settings</h3>
                <div className="grid grid-cols-2 gap-4">
                  <CustomDropdown
                    label="Layout Format"
                    name="layout_format"
                    value={formData.layout_format}
                    options={layoutFormats}
                    onChange={handleChange}
                  />
                  <CustomDropdown
                    label="Field Order"
                    name="field_order"
                    value={formData.field_order}
                    options={fieldOrders}
                    onChange={handleChange}
                  />
                </div>
                <p className="mt-2 text-xs text-neutral-500">
                  Choose how data is displayed: Key-Value pairs show field names and values side by side,
                  Table format shows data in a traditional table layout.
                </p>
              </div>

              {/* COLOR SETTINGS */}
              <div className="pt-6 border-t border-neutral-200">
                <h3 className="text-sm font-semibold text-neutral-900 mb-4 uppercase tracking-wide">Color Settings</h3>
                <div className="grid grid-cols-2 gap-4">
                  <ColorInput
                    label="Primary Color (Headers, Borders)"
                    name="primary_color"
                    value={formData.primary_color}
                    onChange={handleChange}
                  />
                  <ColorInput
                    label="Secondary Color (Accents)"
                    name="secondary_color"
                    value={formData.secondary_color}
                    onChange={handleChange}
                  />
                  <ColorInput
                    label="Text Color"
                    name="text_color"
                    value={formData.text_color}
                    onChange={handleChange}
                  />
                  <ColorInput
                    label="Background Color"
                    name="background_color"
                    value={formData.background_color}
                    onChange={handleChange}
                  />
                  <ColorInput
                    label="Header Background Color"
                    name="header_background_color"
                    value={formData.header_background_color}
                    onChange={handleChange}
                  />
                  <ColorInput
                    label="Table Header Color"
                    name="table_header_color"
                    value={formData.table_header_color}
                    onChange={handleChange}
                  />
                  <ColorInput
                    label="Section Header Color"
                    name="section_header_color"
                    value={formData.section_header_color}
                    onChange={handleChange}
                  />
                  <ColorInput
                    label="Alternate Row Color"
                    name="alternate_row_color"
                    value={formData.alternate_row_color}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* LOGO SETTINGS */}
              <div className="pt-6 border-t border-neutral-200">
                <h3 className="text-sm font-semibold text-neutral-900 mb-4 uppercase tracking-wide">Logo Settings</h3>
                <div className="space-y-4">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      name="include_logo"
                      checked={formData.include_logo}
                      onChange={handleChange}
                      className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                    />
                    <span className="text-sm text-neutral-700">Include Company Logo in PDF</span>
                  </label>

                  {formData.include_logo && (
                    <>
                      <div className="grid grid-cols-3 gap-4">
                        <CustomDropdown
                          label="Logo Position"
                          name="logo_position"
                          value={formData.logo_position}
                          options={logoPositions}
                          onChange={handleChange}
                        />
                        <CustomDropdown
                          label="Logo Size"
                          name="logo_size"
                          value={formData.logo_size}
                          options={logoSizeOptions}
                          onChange={handleChange}
                        />
                        <CustomDropdown
                          label="Logo Shape"
                          name="logo_style"
                          value={formData.logo_style}
                          options={logoStyles}
                          onChange={handleChange}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4 mt-4">
                        <div>
                          <label className="flex items-center gap-3 cursor-pointer mb-3">
                            <input
                              type="checkbox"
                              name="logo_has_background"
                              checked={formData.logo_has_background}
                              onChange={handleChange}
                              className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                            />
                            <span className="text-sm text-neutral-700">Logo Has Background</span>
                          </label>
                          {formData.logo_has_background && (
                            <ColorInput
                              label="Logo Background Color"
                              name="logo_background_color"
                              value={formData.logo_background_color}
                              onChange={handleChange}
                            />
                          )}
                        </div>
                        <div className="flex items-center justify-center p-4 border border-neutral-200 rounded-lg bg-neutral-50">
                          <div className="text-center">
                            <p className="text-xs text-neutral-500 mb-2">Logo Preview</p>
                            <div
                              className="mx-auto flex items-center justify-center"
                              style={{
                                width: `${formData.logo_size}px`,
                                height: `${formData.logo_size}px`,
                                backgroundColor: formData.logo_has_background ? formData.logo_background_color : 'transparent',
                                borderRadius: formData.logo_style === 'circle' ? '50%' :
                                             formData.logo_style === 'rounded' ? '8px' :
                                             formData.logo_style === 'square' ? '0' : '0',
                                border: '1px solid #e5e7eb'
                              }}
                            >
                              <span className="text-xs text-neutral-400">Logo</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* HEADER & FOOTER */}
              <div className="pt-6 border-t border-neutral-200">
                <h3 className="text-sm font-semibold text-neutral-900 mb-4 uppercase tracking-wide">Header & Footer</h3>
                <div className="space-y-4">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      name="include_header"
                      checked={formData.include_header}
                      onChange={handleChange}
                      className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                    />
                    <span className="text-sm text-neutral-700">Include Header</span>
                  </label>

                  {formData.include_header && (
                    <div className="ml-7">
                      <label className="block text-sm font-medium text-neutral-700 mb-2">Header Text</label>
                      <input
                        type="text"
                        name="header_text"
                        value={formData.header_text}
                        onChange={handleChange}
                        placeholder="Enter header text (e.g., Company Name)"
                        className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                      />
                    </div>
                  )}

                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      name="include_footer"
                      checked={formData.include_footer}
                      onChange={handleChange}
                      className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                    />
                    <span className="text-sm text-neutral-700">Include Footer</span>
                  </label>

                  {formData.include_footer && (
                    <div className="ml-7">
                      <label className="block text-sm font-medium text-neutral-700 mb-2">Footer Text</label>
                      <input
                        type="text"
                        name="footer_text"
                        value={formData.footer_text}
                        onChange={handleChange}
                        placeholder="Enter footer text (e.g., Contact Information)"
                        className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                      />
                    </div>
                  )}

                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      name="include_page_numbers"
                      checked={formData.include_page_numbers}
                      onChange={handleChange}
                      className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                    />
                    <span className="text-sm text-neutral-700">Include Page Numbers</span>
                  </label>

                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      name="include_print_date"
                      checked={formData.include_print_date}
                      onChange={handleChange}
                      className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                    />
                    <span className="text-sm text-neutral-700">Include Print Date</span>
                  </label>

                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      name="include_generated_date"
                      checked={formData.include_generated_date}
                      onChange={handleChange}
                      className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                    />
                    <span className="text-sm text-neutral-700">Include Generated Date in Header</span>
                  </label>

                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      name="include_section_text"
                      checked={formData.include_section_text}
                      onChange={handleChange}
                      className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                    />
                    <span className="text-sm text-neutral-700">Include Section Text in Header</span>
                  </label>

                  {/* Footer Company Info Settings */}
                  {formData.include_footer && (
                    <div className="mt-4 p-4 bg-neutral-50 rounded-lg border border-neutral-200">
                      <p className="text-sm font-medium text-neutral-700 mb-3">Footer Company Information</p>
                      <div className="grid grid-cols-2 gap-3">
                        <label className="flex items-center gap-3 cursor-pointer">
                          <input
                            type="checkbox"
                            name="footer_company_name"
                            checked={formData.footer_company_name}
                            onChange={handleChange}
                            className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                          />
                          <span className="text-sm text-neutral-700">Show Company Name</span>
                        </label>
                        <label className="flex items-center gap-3 cursor-pointer">
                          <input
                            type="checkbox"
                            name="footer_company_email"
                            checked={formData.footer_company_email}
                            onChange={handleChange}
                            className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                          />
                          <span className="text-sm text-neutral-700">Show Company Email</span>
                        </label>
                        <label className="flex items-center gap-3 cursor-pointer">
                          <input
                            type="checkbox"
                            name="footer_company_phone"
                            checked={formData.footer_company_phone}
                            onChange={handleChange}
                            className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                          />
                          <span className="text-sm text-neutral-700">Show Company Phone</span>
                        </label>
                        <label className="flex items-center gap-3 cursor-pointer">
                          <input
                            type="checkbox"
                            name="footer_company_address"
                            checked={formData.footer_company_address}
                            onChange={handleChange}
                            className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                          />
                          <span className="text-sm text-neutral-700">Show Company Address</span>
                        </label>
                      </div>
                      <p className="mt-2 text-xs text-neutral-500">
                        Select which company information to display in the PDF footer. Information is taken from Company Settings.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* TABLE & BORDER SETTINGS */}
              <div className="pt-6 border-t border-neutral-200">
                <h3 className="text-sm font-semibold text-neutral-900 mb-4 uppercase tracking-wide">Table & Border Settings</h3>
                <div className="grid grid-cols-2 gap-4">
                  <CustomDropdown
                    label="Table Style"
                    name="table_style"
                    value={formData.table_style}
                    options={tableStyles}
                    onChange={handleChange}
                  />
                  <CustomDropdown
                    label="Border Style"
                    name="border_style"
                    value={formData.border_style}
                    options={borderStyles}
                    onChange={handleChange}
                  />
                  <CustomDropdown
                    label="Cell Padding"
                    name="cell_padding"
                    value={formData.cell_padding}
                    options={cellPaddings}
                    onChange={handleChange}
                  />
                  <CustomDropdown
                    label="Line Width"
                    name="line_width"
                    value={formData.line_width}
                    options={lineWidths}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-between items-center pt-6 border-t border-neutral-200">
              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-2 text-neutral-600 bg-neutral-100 rounded-lg hover:bg-neutral-200 transition-colors inline-flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                Reset
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2 bg-[#018790] text-white rounded-lg hover:bg-[#016b73] transition-colors disabled:opacity-50 inline-flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                {loading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
