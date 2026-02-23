'use client';

import { useState, useEffect, useRef } from 'react';
import { Printer, Save, RotateCcw, ChevronDown, Search, X, Eye, Palette, Check } from 'lucide-react';
import { PREDEFINED_THEMES } from '@/lib/pdf/schema';
import { DEFAULT_PDF_SETTINGS } from '@/lib/pdf/context';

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

// Color Input Component
function ColorInput({ label, name, value, onChange }) {
  return (
    <div>
      <label className="block text-sm font-medium text-neutral-700 mb-2">{label}</label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          name={name}
          value={value || '#000000'}
          onChange={(e) => onChange({ target: { name, value: e.target.value } })}
          className="w-12 h-10 rounded-lg border border-neutral-300 cursor-pointer p-1"
        />
        <input
          type="text"
          value={value || '#000000'}
          onChange={(e) => onChange({ target: { name, value: e.target.value } })}
          className="w-24 px-2 py-1.5 border border-neutral-300 rounded text-sm font-mono uppercase"
          maxLength={7}
        />
      </div>
    </div>
  );
}

// Theme Card Component
function ThemeCard({ theme, isSelected, onSelect }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`relative p-4 border-2 rounded-xl transition-all ${
        isSelected
          ? 'border-[#018790] bg-[#E6F7F7]'
          : 'border-neutral-200 hover:border-neutral-300 bg-white'
      }`}
    >
      {isSelected && (
        <div className="absolute top-2 right-2 w-5 h-5 bg-[#018790] rounded-full flex items-center justify-center">
          <Check className="w-3 h-3 text-white" />
        </div>
      )}
      <div className="flex items-center gap-3 mb-2">
        <div className="w-8 h-8 rounded-lg" style={{ backgroundColor: theme.primaryColor }} />
        <div className="text-left">
          <div className="font-medium text-neutral-900">{theme.name}</div>
          <div className="text-xs text-neutral-500">{theme.description}</div>
        </div>
      </div>
      <div className="flex gap-1 mt-3">
        <div className="h-2 flex-1 rounded-l" style={{ backgroundColor: theme.primaryColor }} />
        <div className="h-2 flex-1" style={{ backgroundColor: '#F8FAFC' }} />
        <div className="h-2 flex-1 rounded-r" style={{ backgroundColor: theme.primaryColor, opacity: 0.3 }} />
      </div>
    </button>
  );
}

// Live Preview Component - Now reflects ALL settings in real-time with PDF type selection
function LivePreview({ settings }) {
  const [previewType, setPreviewType] = useState('invoice');

  // Calculate logo size for preview (scaled down)
  const logoSize = parseInt(settings.logo_size) || 80;
  const previewLogoSize = Math.max(16, logoSize * 0.25);

  // Get logo border radius based on style
  const getLogoRadius = () => {
    switch (settings.logo_style) {
      case 'circle': return '50%';
      case 'rounded': return '4px';
      case 'square': return '0';
      default: return '0';
    }
  };

  // PDF type options
  const pdfTypes = [
    { id: 'invoice', label: 'Invoice' },
    { id: 'employee', label: 'Employee' },
    { id: 'report', label: 'Report' },
    { id: 'receipt', label: 'Receipt' },
  ];

  // Get title based on preview type
  const getTitle = () => {
    switch (previewType) {
      case 'invoice': return 'INVOICE';
      case 'employee': return 'EMPLOYEE RECORD';
      case 'report': return 'REPORT';
      case 'receipt': return 'RECEIPT';
      default: return 'DOCUMENT';
    }
  };

  // Get content based on preview type
  const renderContent = () => {
    switch (previewType) {
      case 'employee':
        return <EmployeePreviewContent settings={settings} getLogoRadius={getLogoRadius} previewLogoSize={previewLogoSize} />;
      case 'report':
        return <ReportPreviewContent settings={settings} />;
      case 'receipt':
        return <ReceiptPreviewContent settings={settings} />;
      default:
        return <InvoicePreviewContent settings={settings} />;
    }
  };

  return (
    <div className="bg-neutral-100 rounded-xl p-4 overflow-hidden">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Eye className="w-4 h-4 text-neutral-500" />
          <span className="text-sm font-medium text-neutral-700">Live Preview</span>
        </div>
        <select
          value={previewType}
          onChange={(e) => setPreviewType(e.target.value)}
          className="text-xs border border-neutral-300 rounded px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-[#018790]"
        >
          {pdfTypes.map(type => (
            <option key={type.id} value={type.id}>{type.label}</option>
          ))}
        </select>
      </div>

      <div
        className="bg-white rounded-lg shadow-lg overflow-hidden mx-auto"
        style={{
          width: '100%',
          maxWidth: '280px',
          minHeight: '380px',
          fontFamily: settings.font_family || 'Helvetica',
          fontSize: `${parseInt(settings.font_size) * 0.6 || 6}px`,
          backgroundColor: settings.background_color || '#ffffff',
          position: 'relative',
        }}
      >
        {/* Preview Header - Only once at top */}
        {(settings.include_header === true || settings.include_header === 'true') && (
          <div
            style={{
              backgroundColor: settings.header_background_color || '#1E3A8A',
              padding: '10px 14px',
              minHeight: `${parseInt(settings.header_height) * 0.4 || 32}px`,
              position: 'relative',
            }}
          >
            {/* Corner accent */}
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '50px',
                height: '25px',
                backgroundColor: settings.secondary_color || '#E67635',
                clipPath: 'polygon(0 0, 100% 0, 0 100%)',
              }}
            />

            <div style={{
              display: 'flex',
              justifyContent: settings.logo_position === 'right' ? 'flex-end' : settings.logo_position === 'center' ? 'center' : 'space-between',
              alignItems: 'center',
              position: 'relative',
              zIndex: 10,
              flexDirection: settings.logo_position === 'right' ? 'row-reverse' : 'row',
            }}>
              {/* Logo */}
              {(settings.include_logo === true || settings.include_logo === 'true') && (
                <div
                  style={{
                    width: `${previewLogoSize}px`,
                    height: `${previewLogoSize}px`,
                    backgroundColor: (settings.logo_has_background === true || settings.logo_has_background === 'true')
                      ? (settings.logo_background_color || '#ffffff')
                      : 'white',
                    borderRadius: getLogoRadius(),
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    padding: '2px',
                  }}
                >
                  <span style={{ fontSize: '5px', color: '#666' }}>Logo</span>
                </div>
              )}

              {/* Company Info */}
              {settings.logo_position !== 'center' && (
                <div style={{ color: '#ffffff', fontSize: '5px', textAlign: settings.logo_position === 'right' ? 'left' : 'right' }}>
                  <div>info@company.com</div>
                  <div>+1234567890</div>
                  {(settings.include_generated_date === true || settings.include_generated_date === 'true') && (
                    <div style={{ marginTop: '2px', opacity: 0.8 }}>Jan 20, 2026</div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Preview Title */}
        <div style={{ textAlign: settings.title_alignment || 'center', padding: '8px 14px', borderBottom: `1px solid ${settings.border_color || '#E5E7EB'}` }}>
          <span
            style={{
              color: settings.primary_color || '#1E3A8A',
              fontSize: '16px',
              fontWeight: 'bold',
              letterSpacing: '2px',
            }}
          >
            {getTitle()}
          </span>
        </div>

        {/* Preview Content - Based on selected type */}
        {renderContent()}

        {/* Preview Footer - Only once at bottom */}
        {(settings.include_footer === true || settings.include_footer === 'true') && (
          <div
            style={{
              backgroundColor: settings.header_background_color || '#1E3A8A',
              padding: '10px 14px',
              marginTop: 'auto',
              position: 'relative',
              minHeight: `${parseInt(settings.footer_height) * 0.4 || 24}px`,
            }}
          >
            {/* Decorative wave */}
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: '70px',
                height: '20px',
                backgroundColor: settings.background_color || 'white',
                clipPath: 'ellipse(70% 100% at 30% 0%)',
              }}
            />
            {/* Corner accent */}
            <div
              style={{
                position: 'absolute',
                top: 0,
                right: 0,
                width: '60px',
                height: '20px',
                backgroundColor: settings.secondary_color || '#E67635',
                clipPath: 'polygon(100% 0, 100% 100%, 0 100%)',
              }}
            />

            {/* Thank you message */}
            {(settings.show_thank_you === true || settings.show_thank_you === 'true') && (
              <div
                style={{
                  color: settings.primary_color || '#1E3A8A',
                  fontSize: '7px',
                  fontWeight: 'bold',
                  position: 'relative',
                  zIndex: 1,
                  paddingTop: '10px',
                }}
              >
                {settings.thank_you_message || 'Thank you for your business!'}
              </div>
            )}

            {/* Footer info */}
            <div style={{
              position: 'relative',
              zIndex: 1,
              color: '#ffffff',
              fontSize: '5px',
              textAlign: 'center',
              marginTop: '4px',
              display: 'flex',
              justifyContent: 'center',
              gap: '8px',
            }}>
              {(settings.footer_company_name === true || settings.footer_company_name === 'true') && <span>Company Name</span>}
              {(settings.footer_company_email === true || settings.footer_company_email === 'true') && <span>info@company.com</span>}
              {(settings.footer_company_phone === true || settings.footer_company_phone === 'true') && <span>+123456789</span>}
            </div>

            {/* Page number */}
            {(settings.include_page_numbers === true || settings.include_page_numbers === 'true') && (
              <div style={{
                position: 'relative',
                zIndex: 1,
                color: '#ffffff',
                fontSize: '5px',
                textAlign: 'center',
                marginTop: '4px',
                opacity: 0.8,
              }}>
                {(settings.page_number_format || 'Page {current} of {total}').replace('{current}', '1').replace('{total}', '1')}
              </div>
            )}
          </div>
        )}

        {/* Watermark */}
        {(settings.watermark_enabled === true || settings.watermark_enabled === 'true') && settings.watermark_text && (
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%) rotate(-45deg)',
              fontSize: '24px',
              fontWeight: 'bold',
              color: settings.primary_color || '#000',
              opacity: parseFloat(settings.watermark_opacity) || 0.1,
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            {settings.watermark_text}
          </div>
        )}
      </div>
    </div>
  );
}

// Invoice Preview Content Component
function InvoicePreviewContent({ settings }) {
  return (
    <div style={{ padding: '10px 14px' }}>
      {/* Section Header */}
      <div
        style={{
          backgroundColor: settings.section_header_color || settings.primary_color || '#1E3A8A',
          color: '#ffffff',
          padding: '4px 8px',
          fontSize: '6px',
          fontWeight: 'bold',
          textTransform: 'uppercase',
          borderRadius: '2px',
          marginBottom: '8px',
          textAlign: settings.section_title_alignment || 'center',
        }}
      >
        Invoice Details
      </div>

      {/* Info Fields */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px', marginBottom: '10px' }}>
        <div>
          <div style={{ fontSize: '5px', fontWeight: 'bold', color: settings.primary_color || '#1E3A8A', marginBottom: '1px' }}>
            INVOICE ID
          </div>
          <div style={{ fontSize: '6px', color: settings.text_color || '#1F2937' }}>INV-001</div>
        </div>
        <div>
          <div style={{ fontSize: '5px', fontWeight: 'bold', color: settings.primary_color || '#1E3A8A', marginBottom: '1px' }}>
            DATE
          </div>
          <div style={{ fontSize: '6px', color: settings.text_color || '#1F2937' }}>Jan 20, 2026</div>
        </div>
        <div>
          <div style={{ fontSize: '5px', fontWeight: 'bold', color: settings.primary_color || '#1E3A8A', marginBottom: '1px' }}>
            CLIENT
          </div>
          <div style={{ fontSize: '6px', color: settings.text_color || '#1F2937' }}>John Doe</div>
        </div>
      </div>

      {/* Items Section Header */}
      <div
        style={{
          backgroundColor: settings.section_header_color || settings.primary_color || '#1E3A8A',
          color: '#ffffff',
          padding: '4px 8px',
          fontSize: '6px',
          fontWeight: 'bold',
          textTransform: 'uppercase',
          borderRadius: '2px',
          marginBottom: '6px',
          textAlign: settings.section_title_alignment || 'center',
        }}
      >
        Items
      </div>

      {/* Preview Table */}
      <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '10px' }}>
        <thead>
          <tr style={{ backgroundColor: settings.table_header_color || settings.primary_color || '#1E3A8A' }}>
            <th style={{ color: '#ffffff', fontSize: '5px', padding: '4px', textAlign: 'left' }}>ITEM</th>
            <th style={{ color: '#ffffff', fontSize: '5px', padding: '4px', textAlign: 'center' }}>QTY</th>
            <th style={{ color: '#ffffff', fontSize: '5px', padding: '4px', textAlign: 'right' }}>TOTAL</th>
          </tr>
        </thead>
        <tbody>
          <tr style={{ borderBottom: `1px solid ${settings.border_color || '#E5E7EB'}` }}>
            <td style={{ fontSize: '5px', padding: '4px', color: settings.text_color || '#1F2937' }}>Web Development</td>
            <td style={{ fontSize: '5px', padding: '4px', textAlign: 'center', color: settings.text_color || '#1F2937' }}>1</td>
            <td style={{ fontSize: '5px', padding: '4px', textAlign: 'right', color: settings.text_color || '#1F2937' }}>
              {settings.currency_position === 'after' ? '50,000 ' : ''}{settings.currency_symbol || 'Rs'}{settings.currency_position !== 'after' ? ' 50,000' : ''}
            </td>
          </tr>
          <tr style={{ backgroundColor: settings.alternate_row_color || '#F8FAFC', borderBottom: `1px solid ${settings.border_color || '#E5E7EB'}` }}>
            <td style={{ fontSize: '5px', padding: '4px', color: settings.text_color || '#1F2937' }}>Hosting Setup</td>
            <td style={{ fontSize: '5px', padding: '4px', textAlign: 'center', color: settings.text_color || '#1F2937' }}>1</td>
            <td style={{ fontSize: '5px', padding: '4px', textAlign: 'right', color: settings.text_color || '#1F2937' }}>
              {settings.currency_position === 'after' ? '5,000 ' : ''}{settings.currency_symbol || 'Rs'}{settings.currency_position !== 'after' ? ' 5,000' : ''}
            </td>
          </tr>
        </tbody>
      </table>

      {/* Totals */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '10px' }}>
        <div style={{ width: '80px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '5px', padding: '3px 0', borderBottom: `1px solid ${settings.border_color || '#E5E7EB'}` }}>
            <span>Subtotal</span>
            <span>{settings.currency_symbol || 'Rs'} 55,000</span>
          </div>
          <div
            style={{
              backgroundColor: settings.primary_color || '#1E3A8A',
              color: 'white',
              padding: '4px 6px',
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '6px',
              fontWeight: 'bold',
              marginTop: '2px',
            }}
          >
            <span>Total</span>
            <span>{settings.currency_symbol || 'Rs'} 55,000</span>
          </div>
        </div>
      </div>

      {/* Signature */}
      {(settings.signature_enabled === true || settings.signature_enabled === 'true') && (
        <div style={{ textAlign: 'right', marginTop: '15px' }}>
          <div style={{
            borderTop: `1px solid ${settings.primary_color || '#1E3A8A'}`,
            width: `${Math.min(parseInt(settings.signature_line_width) * 0.3, 80) || 60}px`,
            marginLeft: 'auto',
            paddingTop: '3px',
          }}>
            <span style={{ fontSize: '5px', color: settings.text_color || '#666' }}>
              {settings.signature_label || 'Authorized Signature'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

// Employee Preview Content Component
function EmployeePreviewContent({ settings }) {
  return (
    <div style={{ padding: '10px 14px' }}>
      {/* Basic Information Section */}
      <div
        style={{
          backgroundColor: settings.section_header_color || settings.primary_color || '#1E3A8A',
          color: '#ffffff',
          padding: '4px 8px',
          fontSize: '6px',
          fontWeight: 'bold',
          textTransform: 'uppercase',
          borderRadius: '2px',
          marginBottom: '8px',
          textAlign: settings.section_title_alignment || 'center',
        }}
      >
        Basic Information
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '10px' }}>
        <div>
          <div style={{ fontSize: '5px', fontWeight: 'bold', color: settings.primary_color || '#1E3A8A', marginBottom: '1px' }}>EMPLOYEE ID</div>
          <div style={{ fontSize: '6px', color: settings.text_color || '#1F2937' }}>EMP-001</div>
        </div>
        <div>
          <div style={{ fontSize: '5px', fontWeight: 'bold', color: settings.primary_color || '#1E3A8A', marginBottom: '1px' }}>NAME</div>
          <div style={{ fontSize: '6px', color: settings.text_color || '#1F2937' }}>John Smith</div>
        </div>
        <div>
          <div style={{ fontSize: '5px', fontWeight: 'bold', color: settings.primary_color || '#1E3A8A', marginBottom: '1px' }}>DEPARTMENT</div>
          <div style={{ fontSize: '6px', color: settings.text_color || '#1F2937' }}>Engineering</div>
        </div>
        <div>
          <div style={{ fontSize: '5px', fontWeight: 'bold', color: settings.primary_color || '#1E3A8A', marginBottom: '1px' }}>DESIGNATION</div>
          <div style={{ fontSize: '6px', color: settings.text_color || '#1F2937' }}>Software Engineer</div>
        </div>
      </div>

      {/* Contact Section */}
      <div
        style={{
          backgroundColor: settings.section_header_color || settings.primary_color || '#1E3A8A',
          color: '#ffffff',
          padding: '4px 8px',
          fontSize: '6px',
          fontWeight: 'bold',
          textTransform: 'uppercase',
          borderRadius: '2px',
          marginBottom: '8px',
          textAlign: settings.section_title_alignment || 'center',
        }}
      >
        Contact Information
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '10px' }}>
        <div>
          <div style={{ fontSize: '5px', fontWeight: 'bold', color: settings.primary_color || '#1E3A8A', marginBottom: '1px' }}>EMAIL</div>
          <div style={{ fontSize: '6px', color: settings.text_color || '#1F2937' }}>john@company.com</div>
        </div>
        <div>
          <div style={{ fontSize: '5px', fontWeight: 'bold', color: settings.primary_color || '#1E3A8A', marginBottom: '1px' }}>PHONE</div>
          <div style={{ fontSize: '6px', color: settings.text_color || '#1F2937' }}>+1234567890</div>
        </div>
      </div>

      {/* Employment Section */}
      <div
        style={{
          backgroundColor: settings.section_header_color || settings.primary_color || '#1E3A8A',
          color: '#ffffff',
          padding: '4px 8px',
          fontSize: '6px',
          fontWeight: 'bold',
          textTransform: 'uppercase',
          borderRadius: '2px',
          marginBottom: '8px',
          textAlign: settings.section_title_alignment || 'center',
        }}
      >
        Employment Details
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '10px' }}>
        <div>
          <div style={{ fontSize: '5px', fontWeight: 'bold', color: settings.primary_color || '#1E3A8A', marginBottom: '1px' }}>JOIN DATE</div>
          <div style={{ fontSize: '6px', color: settings.text_color || '#1F2937' }}>Jan 15, 2024</div>
        </div>
        <div>
          <div style={{ fontSize: '5px', fontWeight: 'bold', color: settings.primary_color || '#1E3A8A', marginBottom: '1px' }}>STATUS</div>
          <div style={{ fontSize: '6px', color: settings.text_color || '#1F2937' }}>Active</div>
        </div>
        <div>
          <div style={{ fontSize: '5px', fontWeight: 'bold', color: settings.primary_color || '#1E3A8A', marginBottom: '1px' }}>SALARY</div>
          <div style={{ fontSize: '6px', color: settings.text_color || '#1F2937' }}>{settings.currency_symbol || 'Rs'} 75,000</div>
        </div>
        <div>
          <div style={{ fontSize: '5px', fontWeight: 'bold', color: settings.primary_color || '#1E3A8A', marginBottom: '1px' }}>TYPE</div>
          <div style={{ fontSize: '6px', color: settings.text_color || '#1F2937' }}>Full Time</div>
        </div>
      </div>

      {/* Signature */}
      {(settings.signature_enabled === true || settings.signature_enabled === 'true') && (
        <div style={{ textAlign: 'right', marginTop: '10px' }}>
          <div style={{
            borderTop: `1px solid ${settings.primary_color || '#1E3A8A'}`,
            width: `${Math.min(parseInt(settings.signature_line_width) * 0.3, 80) || 60}px`,
            marginLeft: 'auto',
            paddingTop: '3px',
          }}>
            <span style={{ fontSize: '5px', color: settings.text_color || '#666' }}>
              {settings.signature_label || 'Authorized Signature'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

// Report Preview Content Component
function ReportPreviewContent({ settings }) {
  return (
    <div style={{ padding: '10px 14px' }}>
      {/* Summary Section */}
      <div
        style={{
          backgroundColor: settings.section_header_color || settings.primary_color || '#1E3A8A',
          color: '#ffffff',
          padding: '4px 8px',
          fontSize: '6px',
          fontWeight: 'bold',
          textTransform: 'uppercase',
          borderRadius: '2px',
          marginBottom: '8px',
          textAlign: settings.section_title_alignment || 'center',
        }}
      >
        Report Summary
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px', marginBottom: '10px' }}>
        <div>
          <div style={{ fontSize: '5px', fontWeight: 'bold', color: settings.primary_color || '#1E3A8A', marginBottom: '1px' }}>REPORT ID</div>
          <div style={{ fontSize: '6px', color: settings.text_color || '#1F2937' }}>RPT-001</div>
        </div>
        <div>
          <div style={{ fontSize: '5px', fontWeight: 'bold', color: settings.primary_color || '#1E3A8A', marginBottom: '1px' }}>PERIOD</div>
          <div style={{ fontSize: '6px', color: settings.text_color || '#1F2937' }}>Jan 2026</div>
        </div>
        <div>
          <div style={{ fontSize: '5px', fontWeight: 'bold', color: settings.primary_color || '#1E3A8A', marginBottom: '1px' }}>TYPE</div>
          <div style={{ fontSize: '6px', color: settings.text_color || '#1F2937' }}>Monthly</div>
        </div>
      </div>

      {/* Data Table */}
      <div
        style={{
          backgroundColor: settings.section_header_color || settings.primary_color || '#1E3A8A',
          color: '#ffffff',
          padding: '4px 8px',
          fontSize: '6px',
          fontWeight: 'bold',
          textTransform: 'uppercase',
          borderRadius: '2px',
          marginBottom: '6px',
          textAlign: settings.section_title_alignment || 'center',
        }}
      >
        Data Summary
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '10px' }}>
        <thead>
          <tr style={{ backgroundColor: settings.table_header_color || settings.primary_color || '#1E3A8A' }}>
            <th style={{ color: '#ffffff', fontSize: '5px', padding: '4px', textAlign: 'left' }}>METRIC</th>
            <th style={{ color: '#ffffff', fontSize: '5px', padding: '4px', textAlign: 'right' }}>VALUE</th>
          </tr>
        </thead>
        <tbody>
          <tr style={{ borderBottom: `1px solid ${settings.border_color || '#E5E7EB'}` }}>
            <td style={{ fontSize: '5px', padding: '4px', color: settings.text_color || '#1F2937' }}>Total Revenue</td>
            <td style={{ fontSize: '5px', padding: '4px', textAlign: 'right', color: settings.text_color || '#1F2937' }}>{settings.currency_symbol || 'Rs'} 500,000</td>
          </tr>
          <tr style={{ backgroundColor: settings.alternate_row_color || '#F8FAFC', borderBottom: `1px solid ${settings.border_color || '#E5E7EB'}` }}>
            <td style={{ fontSize: '5px', padding: '4px', color: settings.text_color || '#1F2937' }}>Total Expenses</td>
            <td style={{ fontSize: '5px', padding: '4px', textAlign: 'right', color: settings.text_color || '#1F2937' }}>{settings.currency_symbol || 'Rs'} 350,000</td>
          </tr>
          <tr style={{ borderBottom: `1px solid ${settings.border_color || '#E5E7EB'}` }}>
            <td style={{ fontSize: '5px', padding: '4px', color: settings.text_color || '#1F2937' }}>Net Profit</td>
            <td style={{ fontSize: '5px', padding: '4px', textAlign: 'right', color: settings.text_color || '#1F2937' }}>{settings.currency_symbol || 'Rs'} 150,000</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

// Receipt Preview Content Component
function ReceiptPreviewContent({ settings }) {
  return (
    <div style={{ padding: '10px 14px' }}>
      {/* Receipt Details */}
      <div
        style={{
          backgroundColor: settings.section_header_color || settings.primary_color || '#1E3A8A',
          color: '#ffffff',
          padding: '4px 8px',
          fontSize: '6px',
          fontWeight: 'bold',
          textTransform: 'uppercase',
          borderRadius: '2px',
          marginBottom: '8px',
          textAlign: settings.section_title_alignment || 'center',
        }}
      >
        Receipt Details
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '10px' }}>
        <div>
          <div style={{ fontSize: '5px', fontWeight: 'bold', color: settings.primary_color || '#1E3A8A', marginBottom: '1px' }}>RECEIPT NO</div>
          <div style={{ fontSize: '6px', color: settings.text_color || '#1F2937' }}>RCP-001</div>
        </div>
        <div>
          <div style={{ fontSize: '5px', fontWeight: 'bold', color: settings.primary_color || '#1E3A8A', marginBottom: '1px' }}>DATE</div>
          <div style={{ fontSize: '6px', color: settings.text_color || '#1F2937' }}>Jan 20, 2026</div>
        </div>
        <div>
          <div style={{ fontSize: '5px', fontWeight: 'bold', color: settings.primary_color || '#1E3A8A', marginBottom: '1px' }}>RECEIVED FROM</div>
          <div style={{ fontSize: '6px', color: settings.text_color || '#1F2937' }}>ABC Corp</div>
        </div>
        <div>
          <div style={{ fontSize: '5px', fontWeight: 'bold', color: settings.primary_color || '#1E3A8A', marginBottom: '1px' }}>PAYMENT METHOD</div>
          <div style={{ fontSize: '6px', color: settings.text_color || '#1F2937' }}>Bank Transfer</div>
        </div>
      </div>

      {/* Amount */}
      <div style={{ textAlign: 'center', padding: '12px', backgroundColor: settings.alternate_row_color || '#F8FAFC', borderRadius: '4px', marginBottom: '10px' }}>
        <div style={{ fontSize: '5px', color: settings.text_color || '#666', marginBottom: '4px' }}>AMOUNT RECEIVED</div>
        <div style={{ fontSize: '14px', fontWeight: 'bold', color: settings.primary_color || '#1E3A8A' }}>
          {settings.currency_symbol || 'Rs'} 25,000
        </div>
      </div>

      {/* Description */}
      <div style={{ marginBottom: '10px' }}>
        <div style={{ fontSize: '5px', fontWeight: 'bold', color: settings.primary_color || '#1E3A8A', marginBottom: '2px' }}>DESCRIPTION</div>
        <div style={{ fontSize: '6px', color: settings.text_color || '#1F2937', padding: '4px', backgroundColor: settings.alternate_row_color || '#F8FAFC', borderRadius: '2px' }}>
          Payment for Invoice INV-001
        </div>
      </div>

      {/* Signature */}
      {(settings.signature_enabled === true || settings.signature_enabled === 'true') && (
        <div style={{ textAlign: 'right', marginTop: '10px' }}>
          <div style={{
            borderTop: `1px solid ${settings.primary_color || '#1E3A8A'}`,
            width: `${Math.min(parseInt(settings.signature_line_width) * 0.3, 80) || 60}px`,
            marginLeft: 'auto',
            paddingTop: '3px',
          }}>
            <span style={{ fontSize: '5px', color: settings.text_color || '#666' }}>
              {settings.signature_label || 'Authorized Signature'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

// Main PDF Settings Component
export default function PDFSettingsNew() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('theme');
  const [formData, setFormData] = useState({
    ...DEFAULT_PDF_SETTINGS,
    // Add new settings for layout control
    compact_layout: true, // All content on one page
    title_alignment: 'center', // center, left, right
    section_title_alignment: 'center',
  });

  // Options arrays
  const pageSizes = [
    { value: 'A4', label: 'A4 (210mm x 297mm)' },
    { value: 'A3', label: 'A3 (297mm x 420mm)' },
    { value: 'Letter', label: 'Letter (8.5" x 11")' },
    { value: 'Legal', label: 'Legal (8.5" x 14")' }
  ];

  const orientations = [
    { value: 'portrait', label: 'Portrait' },
    { value: 'landscape', label: 'Landscape' }
  ];

  const margins = [
    { value: 'narrow', label: 'Narrow (20mm)' },
    { value: 'normal', label: 'Normal (40mm)' },
    { value: 'wide', label: 'Wide (60mm)' }
  ];

  const fontFamilies = [
    { value: 'Helvetica', label: 'Helvetica' },
    { value: 'Times-Roman', label: 'Times New Roman' },
    { value: 'Courier', label: 'Courier' },
    { value: 'Arial', label: 'Arial' }
  ];

  const fontSizes = [
    { value: '8', label: '8 pt (Small)' },
    { value: '9', label: '9 pt' },
    { value: '10', label: '10 pt (Default)' },
    { value: '11', label: '11 pt' },
    { value: '12', label: '12 pt (Large)' },
    { value: '14', label: '14 pt' }
  ];

  const logoPositions = [
    { value: 'left', label: 'Left' },
    { value: 'center', label: 'Center' },
    { value: 'right', label: 'Right' }
  ];

  const logoStyles = [
    { value: 'none', label: 'None (Original)' },
    { value: 'square', label: 'Square' },
    { value: 'rounded', label: 'Rounded' },
    { value: 'circle', label: 'Circle' }
  ];

  const logoSizes = [
    { value: '40', label: 'Small (40px)' },
    { value: '60', label: 'Medium (60px)' },
    { value: '80', label: 'Large (80px)' },
    { value: '100', label: 'Extra Large (100px)' },
    { value: '120', label: 'Huge (120px)' }
  ];

  const tableStyles = [
    { value: 'grid', label: 'Grid' },
    { value: 'striped', label: 'Striped' },
    { value: 'bordered', label: 'Bordered' },
    { value: 'minimal', label: 'Minimal' },
    { value: 'modern', label: 'Modern' }
  ];

  const borderStyles = [
    { value: 'thin', label: 'Thin (0.5px)' },
    { value: 'medium', label: 'Medium (1px)' },
    { value: 'thick', label: 'Thick (2px)' }
  ];

  const cellPaddings = [
    { value: 'small', label: 'Small' },
    { value: 'medium', label: 'Medium' },
    { value: 'large', label: 'Large' }
  ];

  const alignments = [
    { value: 'left', label: 'Left' },
    { value: 'center', label: 'Center' },
    { value: 'right', label: 'Right' }
  ];

  const sectionHeaderStyles = [
    { value: 'filled', label: 'Filled Background' },
    { value: 'underlined', label: 'Underlined' },
    { value: 'bordered', label: 'Bordered' },
    { value: 'minimal', label: 'Minimal' }
  ];

  const dateFormats = [
    { value: 'short', label: 'MM/DD/YYYY' },
    { value: 'medium', label: 'MMM DD, YYYY' },
    { value: 'long', label: 'MMMM DD, YYYY' },
    { value: 'full', label: 'Full (Mon, January 20, 2026)' }
  ];

  const currencyPositions = [
    { value: 'before', label: 'Before Amount (Rs 1,000)' },
    { value: 'after', label: 'After Amount (1,000 Rs)' }
  ];

  const pageNumberFormats = [
    { value: 'Page {current} of {total}', label: 'Page 1 of 5' },
    { value: '{current}/{total}', label: '1/5' },
    { value: 'Page {current}', label: 'Page 1' },
    { value: '{current}', label: '1' }
  ];

  // Available themes
  const availableThemes = Object.entries(PREDEFINED_THEMES).map(([key, theme]) => ({
    id: key,
    name: theme._name,
    description: theme._description,
    primaryColor: theme.colors.primary,
  }));

  // Fetch settings on mount
  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await fetch('/api/settings?category=pdf_settings');
      if (response.ok) {
        const data = await response.json();
        if (data.settings && Object.keys(data.settings).length > 0) {
          setFormData(prev => ({ ...prev, ...data.settings }));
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

  const handleThemeSelect = (themeId) => {
    const theme = PREDEFINED_THEMES[themeId];
    if (theme) {
      setFormData(prev => ({
        ...prev,
        selected_theme: themeId,
        primary_color: theme.colors.primary,
        secondary_color: theme.colors.secondary,
        accent_color: theme.colors.accent,
        text_color: theme.colors.text.primary,
        background_color: theme.colors.background.primary,
        header_background_color: theme.header.backgroundColor,
        table_header_color: theme.tables.header.backgroundColor,
        section_header_color: theme.sectionHeaders.backgroundColor,
        alternate_row_color: theme.tables.row.alternateBackground,
        border_color: theme.colors.border.light,
      }));
    }
  };

  const handleReset = () => {
    setFormData({
      ...DEFAULT_PDF_SETTINGS,
      compact_layout: true,
      title_alignment: 'center',
      section_title_alignment: 'center',
    });
    setSuccess('Settings reset to defaults. Click Save to apply.');
    setTimeout(() => setSuccess(''), 3000);
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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

  const tabs = [
    { id: 'theme', label: 'Theme', icon: Palette },
    { id: 'layout', label: 'Layout' },
    { id: 'header', label: 'Header' },
    { id: 'footer', label: 'Footer' },
    { id: 'colors', label: 'Colors' },
    { id: 'typography', label: 'Typography' },
    { id: 'tables', label: 'Tables' },
    { id: 'misc', label: 'Misc' },
  ];

  return (
    <div className="p-3 pt-2">
      <div className="bg-white rounded-xl border border-neutral-200">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-neutral-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#E6F7F7] rounded-lg flex items-center justify-center">
              <Printer className="w-5 h-5 text-[#018790]" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-neutral-900">PDF Theme Settings</h2>
              <p className="text-sm text-neutral-500">Customize the appearance of all PDFs in your application</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2 text-neutral-600 bg-neutral-100 rounded-lg hover:bg-neutral-200 transition-colors inline-flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading}
              className="px-6 py-2 bg-[#018790] text-white rounded-lg hover:bg-[#016b73] transition-colors disabled:opacity-50 inline-flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>

        {/* Alerts */}
        {success && (
          <div className="mx-4 mt-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg flex items-center justify-between">
            <span className="text-sm">{success}</span>
            <button onClick={() => setSuccess('')}><X className="w-4 h-4" /></button>
          </div>
        )}

        {error && (
          <div className="mx-4 mt-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center justify-between">
            <span className="text-sm">{error}</span>
            <button onClick={() => setError('')}><X className="w-4 h-4" /></button>
          </div>
        )}

        <div className="flex">
          {/* Sidebar Tabs */}
          <div className="w-48 border-r border-neutral-200 p-4">
            <nav className="space-y-1">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                    activeTab === tab.id
                      ? 'bg-[#E6F7F7] text-[#018790] font-medium'
                      : 'text-neutral-600 hover:bg-neutral-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>

          {/* Main Content */}
          <div className="flex-1 p-6">
            <div className="grid grid-cols-5 gap-6">
              {/* Settings Panel */}
              <div className="col-span-3 space-y-6">
                <form onSubmit={handleSubmit}>
                  {/* Theme Selection Tab */}
                  {activeTab === 'theme' && (
                    <div className="space-y-6">
                      <div>
                        <h3 className="text-sm font-semibold text-neutral-900 mb-4 uppercase tracking-wide">
                          Select a Theme
                        </h3>
                        <div className="grid grid-cols-2 gap-4">
                          {availableThemes.map(theme => (
                            <ThemeCard
                              key={theme.id}
                              theme={theme}
                              isSelected={formData.selected_theme === theme.id}
                              onSelect={() => handleThemeSelect(theme.id)}
                            />
                          ))}
                        </div>
                        <p className="mt-4 text-xs text-neutral-500">
                          Selecting a theme will update your colors. You can further customize in the Colors tab.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Layout Tab - NEW */}
                  {activeTab === 'layout' && (
                    <div className="space-y-6">
                      <div>
                        <h3 className="text-sm font-semibold text-neutral-900 mb-4 uppercase tracking-wide">
                          Page Settings
                        </h3>
                        <div className="grid grid-cols-2 gap-4">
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
                            label="Margins"
                            name="margin"
                            value={formData.margin}
                            options={margins}
                            onChange={handleChange}
                          />
                        </div>
                      </div>

                      <div className="pt-6 border-t border-neutral-200">
                        <h3 className="text-sm font-semibold text-neutral-900 mb-4 uppercase tracking-wide">
                          Layout Options
                        </h3>

                        <div className="space-y-4">
                          <label className="flex items-center gap-3 cursor-pointer">
                            <input
                              type="checkbox"
                              name="compact_layout"
                              checked={formData.compact_layout === true || formData.compact_layout === 'true'}
                              onChange={handleChange}
                              className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                            />
                            <div>
                              <span className="text-sm text-neutral-700 font-medium">Compact Single-Page Layout</span>
                              <p className="text-xs text-neutral-500">Header and footer appear once, all sections flow continuously</p>
                            </div>
                          </label>

                          <div className="grid grid-cols-2 gap-4 mt-4">
                            <CustomDropdown
                              label="Title Alignment"
                              name="title_alignment"
                              value={formData.title_alignment || 'center'}
                              options={alignments}
                              onChange={handleChange}
                            />
                            <CustomDropdown
                              label="Section Headers Alignment"
                              name="section_title_alignment"
                              value={formData.section_title_alignment || 'center'}
                              options={alignments}
                              onChange={handleChange}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Header Tab */}
                  {activeTab === 'header' && (
                    <div className="space-y-6">
                      <div>
                        <h3 className="text-sm font-semibold text-neutral-900 mb-4 uppercase tracking-wide">
                          Header Settings
                        </h3>

                        <label className="flex items-center gap-3 cursor-pointer mb-4">
                          <input
                            type="checkbox"
                            name="include_header"
                            checked={formData.include_header === true || formData.include_header === 'true'}
                            onChange={handleChange}
                            className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                          />
                          <span className="text-sm text-neutral-700">Enable Header</span>
                        </label>

                        {(formData.include_header === true || formData.include_header === 'true') && (
                          <>
                            <div className="space-y-4">
                              <div>
                                <label className="block text-sm font-medium text-neutral-700 mb-2">Header Height (px)</label>
                                <input
                                  type="number"
                                  name="header_height"
                                  value={formData.header_height}
                                  onChange={handleChange}
                                  min="40"
                                  max="200"
                                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790]"
                                />
                              </div>

                              <label className="flex items-center gap-3 cursor-pointer">
                                <input
                                  type="checkbox"
                                  name="include_generated_date"
                                  checked={formData.include_generated_date === true || formData.include_generated_date === 'true'}
                                  onChange={handleChange}
                                  className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                                />
                                <span className="text-sm text-neutral-700">Show Generated Date</span>
                              </label>
                            </div>

                            <div className="mt-6 pt-6 border-t border-neutral-200">
                              <h4 className="text-sm font-medium text-neutral-900 mb-4">Logo Settings</h4>

                              <label className="flex items-center gap-3 cursor-pointer mb-4">
                                <input
                                  type="checkbox"
                                  name="include_logo"
                                  checked={formData.include_logo === true || formData.include_logo === 'true'}
                                  onChange={handleChange}
                                  className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                                />
                                <span className="text-sm text-neutral-700">Include Company Logo</span>
                              </label>

                              {(formData.include_logo === true || formData.include_logo === 'true') && (
                                <div className="grid grid-cols-2 gap-4">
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
                                    options={logoSizes}
                                    onChange={handleChange}
                                  />
                                  <CustomDropdown
                                    label="Logo Style"
                                    name="logo_style"
                                    value={formData.logo_style}
                                    options={logoStyles}
                                    onChange={handleChange}
                                  />
                                  <div>
                                    <label className="flex items-center gap-3 cursor-pointer mb-2">
                                      <input
                                        type="checkbox"
                                        name="logo_has_background"
                                        checked={formData.logo_has_background === true || formData.logo_has_background === 'true'}
                                        onChange={handleChange}
                                        className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                                      />
                                      <span className="text-sm text-neutral-700">Logo Background</span>
                                    </label>
                                    {(formData.logo_has_background === true || formData.logo_has_background === 'true') && (
                                      <ColorInput
                                        label=""
                                        name="logo_background_color"
                                        value={formData.logo_background_color}
                                        onChange={handleChange}
                                      />
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Footer Tab */}
                  {activeTab === 'footer' && (
                    <div className="space-y-6">
                      <div>
                        <h3 className="text-sm font-semibold text-neutral-900 mb-4 uppercase tracking-wide">
                          Footer Settings
                        </h3>

                        <label className="flex items-center gap-3 cursor-pointer mb-4">
                          <input
                            type="checkbox"
                            name="include_footer"
                            checked={formData.include_footer === true || formData.include_footer === 'true'}
                            onChange={handleChange}
                            className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                          />
                          <span className="text-sm text-neutral-700">Enable Footer</span>
                        </label>

                        {(formData.include_footer === true || formData.include_footer === 'true') && (
                          <div className="space-y-4">
                            <div>
                              <label className="block text-sm font-medium text-neutral-700 mb-2">Footer Height (px)</label>
                              <input
                                type="number"
                                name="footer_height"
                                value={formData.footer_height}
                                onChange={handleChange}
                                min="30"
                                max="150"
                                className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790]"
                              />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                              <label className="flex items-center gap-3 cursor-pointer">
                                <input
                                  type="checkbox"
                                  name="include_page_numbers"
                                  checked={formData.include_page_numbers === true || formData.include_page_numbers === 'true'}
                                  onChange={handleChange}
                                  className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                                />
                                <span className="text-sm text-neutral-700">Page Numbers</span>
                              </label>
                              <label className="flex items-center gap-3 cursor-pointer">
                                <input
                                  type="checkbox"
                                  name="include_print_date"
                                  checked={formData.include_print_date === true || formData.include_print_date === 'true'}
                                  onChange={handleChange}
                                  className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                                />
                                <span className="text-sm text-neutral-700">Print Date</span>
                              </label>
                            </div>

                            {(formData.include_page_numbers === true || formData.include_page_numbers === 'true') && (
                              <CustomDropdown
                                label="Page Number Format"
                                name="page_number_format"
                                value={formData.page_number_format}
                                options={pageNumberFormats}
                                onChange={handleChange}
                              />
                            )}

                            <div className="mt-4 p-4 bg-neutral-50 rounded-lg border border-neutral-200">
                              <h4 className="text-sm font-medium text-neutral-700 mb-3">Company Info in Footer</h4>
                              <div className="grid grid-cols-2 gap-3">
                                <label className="flex items-center gap-2 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    name="footer_company_name"
                                    checked={formData.footer_company_name === true || formData.footer_company_name === 'true'}
                                    onChange={handleChange}
                                    className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                                  />
                                  <span className="text-sm text-neutral-600">Company Name</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    name="footer_company_email"
                                    checked={formData.footer_company_email === true || formData.footer_company_email === 'true'}
                                    onChange={handleChange}
                                    className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                                  />
                                  <span className="text-sm text-neutral-600">Email</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    name="footer_company_phone"
                                    checked={formData.footer_company_phone === true || formData.footer_company_phone === 'true'}
                                    onChange={handleChange}
                                    className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                                  />
                                  <span className="text-sm text-neutral-600">Phone</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    name="footer_company_address"
                                    checked={formData.footer_company_address === true || formData.footer_company_address === 'true'}
                                    onChange={handleChange}
                                    className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                                  />
                                  <span className="text-sm text-neutral-600">Address</span>
                                </label>
                              </div>
                            </div>

                            <div className="mt-4">
                              <label className="flex items-center gap-3 cursor-pointer mb-2">
                                <input
                                  type="checkbox"
                                  name="show_thank_you"
                                  checked={formData.show_thank_you === true || formData.show_thank_you === 'true'}
                                  onChange={handleChange}
                                  className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                                />
                                <span className="text-sm text-neutral-700">Show Thank You Message</span>
                              </label>
                              {(formData.show_thank_you === true || formData.show_thank_you === 'true') && (
                                <input
                                  type="text"
                                  name="thank_you_message"
                                  value={formData.thank_you_message}
                                  onChange={handleChange}
                                  placeholder="Thank you for your business!"
                                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790]"
                                />
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Colors Tab */}
                  {activeTab === 'colors' && (
                    <div className="space-y-6">
                      <div>
                        <h3 className="text-sm font-semibold text-neutral-900 mb-4 uppercase tracking-wide">
                          Color Palette
                        </h3>
                        <div className="grid grid-cols-2 gap-4">
                          <ColorInput label="Primary Color" name="primary_color" value={formData.primary_color} onChange={handleChange} />
                          <ColorInput label="Secondary Color" name="secondary_color" value={formData.secondary_color} onChange={handleChange} />
                          <ColorInput label="Accent Color" name="accent_color" value={formData.accent_color} onChange={handleChange} />
                          <ColorInput label="Text Color" name="text_color" value={formData.text_color} onChange={handleChange} />
                          <ColorInput label="Background Color" name="background_color" value={formData.background_color} onChange={handleChange} />
                          <ColorInput label="Border Color" name="border_color" value={formData.border_color} onChange={handleChange} />
                        </div>
                      </div>

                      <div className="pt-6 border-t border-neutral-200">
                        <h3 className="text-sm font-semibold text-neutral-900 mb-4 uppercase tracking-wide">
                          Component Colors
                        </h3>
                        <div className="grid grid-cols-2 gap-4">
                          <ColorInput label="Header Background" name="header_background_color" value={formData.header_background_color} onChange={handleChange} />
                          <ColorInput label="Table Header" name="table_header_color" value={formData.table_header_color} onChange={handleChange} />
                          <ColorInput label="Section Headers" name="section_header_color" value={formData.section_header_color} onChange={handleChange} />
                          <ColorInput label="Alternate Row" name="alternate_row_color" value={formData.alternate_row_color} onChange={handleChange} />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Typography Tab */}
                  {activeTab === 'typography' && (
                    <div className="space-y-6">
                      <div>
                        <h3 className="text-sm font-semibold text-neutral-900 mb-4 uppercase tracking-wide">
                          Typography Settings
                        </h3>
                        <div className="grid grid-cols-2 gap-4">
                          <CustomDropdown label="Font Family" name="font_family" value={formData.font_family} options={fontFamilies} onChange={handleChange} />
                          <CustomDropdown label="Base Font Size" name="font_size" value={formData.font_size} options={fontSizes} onChange={handleChange} />
                        </div>
                      </div>

                      <div className="pt-6 border-t border-neutral-200">
                        <h3 className="text-sm font-semibold text-neutral-900 mb-4 uppercase tracking-wide">
                          Section Headers
                        </h3>
                        <CustomDropdown label="Section Header Style" name="section_header_style" value={formData.section_header_style} options={sectionHeaderStyles} onChange={handleChange} />
                      </div>
                    </div>
                  )}

                  {/* Tables Tab */}
                  {activeTab === 'tables' && (
                    <div className="space-y-6">
                      <div>
                        <h3 className="text-sm font-semibold text-neutral-900 mb-4 uppercase tracking-wide">
                          Table Styling
                        </h3>
                        <div className="grid grid-cols-2 gap-4">
                          <CustomDropdown label="Table Style" name="table_style" value={formData.table_style} options={tableStyles} onChange={handleChange} />
                          <CustomDropdown label="Cell Padding" name="cell_padding" value={formData.cell_padding} options={cellPaddings} onChange={handleChange} />
                        </div>
                      </div>

                      <div className="pt-6 border-t border-neutral-200">
                        <h3 className="text-sm font-semibold text-neutral-900 mb-4 uppercase tracking-wide">
                          Borders
                        </h3>
                        <div className="grid grid-cols-2 gap-4">
                          <CustomDropdown label="Border Width" name="border_style" value={formData.border_style} options={borderStyles} onChange={handleChange} />
                          <CustomDropdown label="Line Width" name="line_width" value={formData.line_width} options={borderStyles} onChange={handleChange} />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Misc Tab */}
                  {activeTab === 'misc' && (
                    <div className="space-y-6">
                      <div>
                        <h3 className="text-sm font-semibold text-neutral-900 mb-4 uppercase tracking-wide">
                          Watermark
                        </h3>
                        <label className="flex items-center gap-3 cursor-pointer mb-4">
                          <input
                            type="checkbox"
                            name="watermark_enabled"
                            checked={formData.watermark_enabled === true || formData.watermark_enabled === 'true'}
                            onChange={handleChange}
                            className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                          />
                          <span className="text-sm text-neutral-700">Enable Watermark</span>
                        </label>
                        {(formData.watermark_enabled === true || formData.watermark_enabled === 'true') && (
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="block text-sm font-medium text-neutral-700 mb-2">Watermark Text</label>
                              <input type="text" name="watermark_text" value={formData.watermark_text} onChange={handleChange} placeholder="CONFIDENTIAL" className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790]" />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-neutral-700 mb-2">Opacity (0-1)</label>
                              <input type="number" name="watermark_opacity" value={formData.watermark_opacity} onChange={handleChange} min="0" max="1" step="0.1" className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790]" />
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="pt-6 border-t border-neutral-200">
                        <h3 className="text-sm font-semibold text-neutral-900 mb-4 uppercase tracking-wide">
                          Signature
                        </h3>
                        <label className="flex items-center gap-3 cursor-pointer mb-4">
                          <input
                            type="checkbox"
                            name="signature_enabled"
                            checked={formData.signature_enabled === true || formData.signature_enabled === 'true'}
                            onChange={handleChange}
                            className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                          />
                          <span className="text-sm text-neutral-700">Show Signature Line</span>
                        </label>
                        {(formData.signature_enabled === true || formData.signature_enabled === 'true') && (
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="block text-sm font-medium text-neutral-700 mb-2">Signature Label</label>
                              <input type="text" name="signature_label" value={formData.signature_label} onChange={handleChange} placeholder="Authorized Signature" className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790]" />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-neutral-700 mb-2">Line Width (px)</label>
                              <input type="number" name="signature_line_width" value={formData.signature_line_width} onChange={handleChange} min="100" max="400" className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790]" />
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="pt-6 border-t border-neutral-200">
                        <h3 className="text-sm font-semibold text-neutral-900 mb-4 uppercase tracking-wide">
                          Formatting
                        </h3>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-neutral-700 mb-2">Currency Symbol</label>
                            <input type="text" name="currency_symbol" value={formData.currency_symbol} onChange={handleChange} placeholder="Rs" className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790]" />
                          </div>
                          <CustomDropdown label="Currency Position" name="currency_position" value={formData.currency_position} options={currencyPositions} onChange={handleChange} />
                          <CustomDropdown label="Date Format" name="date_format" value={formData.date_format} options={dateFormats} onChange={handleChange} />
                        </div>
                      </div>
                    </div>
                  )}
                </form>
              </div>

              {/* Preview Panel */}
              <div className="col-span-2">
                <div className="sticky top-4">
                  <LivePreview settings={formData} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
