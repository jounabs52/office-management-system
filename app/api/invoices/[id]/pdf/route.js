import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// GET - Generate and display invoice preview with download button
export async function GET(request, context) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const params = await context.params;
    const { id } = params;
    const companyId = session.companyId;

    // Fetch complete company details including logo
    const { data: company, error: companyError } = await supabase
      .from('companies')
      .select(`
        *,
        logo:file_storage!logo_file_id(file_url)
      `)
      .eq('id', companyId)
      .single();

    if (companyError) {
      console.error('Company fetch error:', companyError);
    }

    // Fetch invoice with project details
    const { data: invoice, error: invoiceError } = await supabase
      .from('invoices')
      .select(`
        *,
        project:projects(id, name)
      `)
      .eq('id', id)
      .eq('company_id', companyId)
      .single();

    if (invoiceError || !invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    // Fetch payments from income table (record payments)
    const { data: payments } = await supabase
      .from('income')
      .select('*')
      .eq('invoice_id', id)
      .eq('company_id', companyId)
      .order('payment_date', { ascending: false });

    // Fetch PDF settings from settings table
    const { data: pdfSettingsData } = await supabase
      .from('settings')
      .select('key, value')
      .eq('company_id', companyId)
      .eq('category', 'pdf_settings');

    // Convert settings array to object
    const pdfSettings = {};
    if (pdfSettingsData) {
      pdfSettingsData.forEach(setting => {
        pdfSettings[setting.key] = setting.value;
      });
    }

    // Generate professional HTML invoice preview page
    const html = generateInvoiceHTML(invoice, company, payments || [], pdfSettings);

    return new NextResponse(html, {
      headers: {
        'Content-Type': 'text/html',
        'Content-Disposition': `inline; filename="invoice-${invoice.invoice_number}.html"`
      }
    });
  } catch (error) {
    console.error('Error generating PDF:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

function generateInvoiceHTML(invoice, company, payments, pdfSettings = {}) {
  // Default PDF settings
  const defaultSettings = {
    page_size: 'A4',
    orientation: 'portrait',
    margin: 'narrow',
    font_family: 'Arial',
    font_size: '12',
    primary_color: '#2a2f5a',
    secondary_color: '#e67635',
    text_color: '#333333',
    background_color: '#ffffff',
    header_background_color: '#2a2f5a',
    table_header_color: '#2a2f5a',
    alternate_row_color: '#f8fafc',
    include_logo: true,
    logo_position: 'left',
    logo_size: 'medium',
    logo_style: 'square',
    include_header: true,
    header_text: '',
    include_footer: true,
    footer_text: '',
    include_page_numbers: true,
    include_print_date: true,
    include_generated_date: true,
    table_style: 'grid',
    border_style: 'thin',
    cell_padding: 'medium'
  };

  // Merge defaults with saved settings
  const settings = { ...defaultSettings, ...pdfSettings };

  // Get logo size based on setting
  const logoSizes = {
    small: { width: 120, height: 50 },
    medium: { width: 180, height: 70 },
    large: { width: 220, height: 85 }
  };
  const logoSize = logoSizes[settings.logo_size] || logoSizes.medium;

  // Get border width based on setting
  const borderWidths = {
    thin: '1px',
    medium: '2px',
    thick: '3px'
  };
  const borderWidth = borderWidths[settings.border_style] || '1px';

  // Get cell padding based on setting
  const cellPaddings = {
    small: '8px 6px',
    medium: '12px 10px',
    large: '16px 14px'
  };
  const cellPadding = cellPaddings[settings.cell_padding] || '12px 10px';

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: company?.currency || 'PKR',
      minimumFractionDigits: 0,
    }).format(amount || 0);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-PK', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Get company logo URL if exists
  const companyLogo = company?.logo?.file_url || '';

  // Get the most recent payment only (for payment method and amount display)
  const latestPayment = payments.length > 0 ? payments[0] : null;

  // Logo style CSS
  const logoStyleCSS = settings.logo_style === 'circle' ? 'border-radius: 50%;' :
                       settings.logo_style === 'rounded' ? 'border-radius: 12px;' : '';

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Invoice ${invoice.invoice_number}</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }

        @page {
          size: ${settings.page_size} ${settings.orientation};
          margin: 0;
        }

        body {
          font-family: '${settings.font_family}', sans-serif;
          background: #e5e7eb;
          color: ${settings.text_color};
          line-height: 1.6;
          min-height: 100vh;
          padding: 30px 20px;
          font-size: ${settings.font_size}px;
        }

        /* Download Button - Fixed at top right of page (outside invoice) */
        .download-btn {
          position: fixed;
          top: 20px;
          right: 20px;
          z-index: 1000;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 44px;
          height: 44px;
          background: transparent;
          color: #374151;
          border: none;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .download-btn:hover {
          transform: scale(1.15);
          color: #111827;
        }

        .download-btn svg {
          width: 26px;
          height: 26px;
        }

        .download-btn.loading svg {
          animation: spin 1s linear infinite;
        }

        .invoice-wrapper {
          width: 210mm;
          margin: 0 auto;
          position: relative;
        }

        .invoice-container {
          width: 210mm;
          margin: 0 auto;
          background: white;
          position: relative;
          display: flex;
          flex-direction: column;
          border-radius: 12px;
          box-shadow: 0 10px 40px rgba(0, 0, 0, 0.15);
          overflow: hidden;
        }

        /* Header Section - Full Dark Blue Background */
        .invoice-header {
          background: ${settings.header_background_color};
          padding: 20px 40px;
          position: relative;
          min-height: 130px;
          overflow: hidden;
        }

        .header-corner {
          position: absolute;
          top: 0;
          left: 0;
          width: 250px;
          height: 60px;
          background: ${settings.secondary_color};
          clip-path: polygon(0 0, 100% 0, 0 100%);
          z-index: 1;
        }

        .header-content {
          display: flex;
          justify-content: space-between;
          align-items: center;
          position: relative;
          z-index: 2;
        }

        .company-logo-container {
          width: ${logoSize.width}px;
          height: ${logoSize.height}px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: white;
          border-radius: 8px;
          padding: 12px;
          position: relative;
          z-index: 3;
        }

        .company-logo-container img {
          max-width: 100%;
          max-height: 100%;
          object-fit: contain;
          ${logoStyleCSS}
        }

        .logo-empty {
          width: 100%;
          height: 100%;
        }

        .header-info {
          color: white;
          text-align: right;
          font-size: 12px;
          line-height: 1.8;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px 25px;
          position: relative;
          z-index: 3;
        }

        .header-info-item {
          display: flex;
          align-items: center;
          gap: 8px;
          white-space: nowrap;
        }

        .header-info-item::before {
          content: attr(data-icon);
          font-size: 14px;
          color: #999;
        }

        /* Invoice Title */
        .invoice-title-section {
          text-align: right;
          padding: 8px 40px;
          background: white;
        }

        .invoice-title {
          font-size: 42px;
          font-weight: 700;
          color: ${settings.primary_color};
          letter-spacing: 3px;
        }

        /* Main Content */
        .invoice-body {
          flex: none;
          padding: 0 40px 15px;
          background: white;
          display: block;
        }

        /* Three Input Fields */
        .three-inputs {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
          margin-bottom: 15px;
          padding-bottom: 15px;
          border-bottom: 2px solid #e5e5e5;
        }

        .input-group {
          display: flex;
          flex-direction: column;
        }

        .input-label {
          font-size: 11px;
          font-weight: 700;
          color: ${settings.primary_color};
          margin-bottom: 6px;
          text-transform: uppercase;
        }

        .input-value {
          font-size: 13px;
          color: #333;
          font-weight: 600;
          border-bottom: 1px dotted #999;
          padding: 5px 0;
          min-height: 24px;
        }

        /* Items Table */
        .items-section {
          margin-bottom: 0;
        }

        .items-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 12px;
          margin-bottom: 0;
        }

        .items-table thead {
          background: ${settings.table_header_color};
          color: white;
        }

        .items-table th {
          padding: ${cellPadding};
          text-align: left;
          font-weight: 600;
          font-size: 11px;
          text-transform: uppercase;
          border-right: ${borderWidth} solid rgba(255,255,255,0.3);
        }

        .items-table th:last-child {
          border-right: none;
        }

        .items-table th.col-sl {
          width: 70px;
          text-align: center;
        }

        .items-table th.col-desc {
          width: auto;
        }

        .items-table th.col-qty {
          width: 110px;
          text-align: center;
        }

        .items-table th.col-price {
          width: 130px;
          text-align: right;
        }

        .items-table th.col-total {
          width: 130px;
          text-align: right;
        }

        .items-table tbody tr {
          border-bottom: ${borderWidth} solid #e5e5e5;
        }

        .items-table tbody tr:nth-child(even) {
          background: ${settings.alternate_row_color};
        }

        .items-table tbody tr:last-child {
          border-bottom: 2px solid ${settings.primary_color};
        }

        .items-table td {
          padding: ${cellPadding};
          color: ${settings.text_color};
          vertical-align: top;
        }

        .items-table td.text-center {
          text-align: center;
        }

        .items-table td.text-right {
          text-align: right;
          font-weight: 600;
        }

        /* Totals Section */
        .totals-section {
          display: flex;
          justify-content: space-between;
          margin-top: 0;
          margin-bottom: 15px;
          gap: 20px;
          padding-top: 0;
        }

        .payment-info {
          width: 48%;
        }

        .section-title {
          font-size: 12px;
          font-weight: 700;
          color: ${settings.primary_color};
          margin-bottom: 10px;
          text-transform: uppercase;
        }

        .payment-detail {
          font-size: 12px;
          margin-bottom: 6px;
          line-height: 1.6;
        }

        .payment-label {
          font-weight: 600;
          color: #666;
        }

        .totals-box {
          width: 48%;
        }

        .total-row {
          display: flex;
          justify-content: space-between;
          padding: 9px 14px;
          font-size: 12px;
          border: 1px solid #e5e5e5;
          border-bottom: none;
          background: white;
        }

        .total-row:last-child {
          border-bottom: 1px solid #e5e5e5;
        }

        .total-label {
          font-weight: 600;
          color: #666;
        }

        .total-value {
          font-weight: 600;
          color: #333;
          text-align: right;
          min-width: 140px;
        }

        .grand-total-row {
          background: ${settings.primary_color};
          color: white;
          padding: 12px 14px;
          border: none;
        }

        .grand-total-row .total-label,
        .grand-total-row .total-value {
          color: white;
          font-size: 15px;
          font-weight: 700;
        }

        /* Terms Section */
        .terms-section {
          margin-top: 15px;
          margin-bottom: 10px;
        }

        .terms-heading {
          font-size: 12px;
          font-weight: 700;
          color: ${settings.primary_color};
          margin-bottom: 8px;
        }

        .terms-content {
          font-size: 12px;
          color: #666;
          line-height: 1.6;
        }

        /* Signature Section */
        .signature-section {
          text-align: right;
          margin-top: 15px;
          margin-bottom: 15px;
        }

        .signature-box {
          width: 240px;
          margin-left: auto;
        }

        .signature-line {
          border: none;
          border-top: 2px solid ${settings.primary_color};
          margin-top: 25px;
          padding-top: 8px;
        }

        .signature-label {
          font-size: 12px;
          color: #666;
          font-weight: 600;
          text-align: center;
        }

        /* Footer Section */
        .invoice-footer {
          background: ${settings.header_background_color};
          padding: 30px 40px;
          position: relative;
          min-height: 120px;
          margin-top: 20px;
        }

        .footer-wave {
          position: absolute;
          top: 0;
          left: 0;
          right: 250px;
          height: 80px;
          background: white;
          clip-path: ellipse(70% 100% at 30% 0%);
          z-index: 1;
        }

        .footer-corner {
          position: absolute;
          top: 0;
          right: 0;
          width: 280px;
          height: 80px;
          background: ${settings.secondary_color};
          clip-path: polygon(100% 0, 100% 100%, 0 100%);
          z-index: 2;
        }

        .footer-content {
          position: relative;
          z-index: 3;
          color: ${settings.primary_color};
          text-align: left;
        }

        .footer-message {
          font-size: 20px;
          font-weight: 700;
          margin-bottom: 3px;
          letter-spacing: 1.2px;
          color: ${settings.primary_color};
        }

        /* Animation */
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        /* Print Styles - Hide download button when printing */
        @media print {
          body {
            background: white !important;
            padding: 0 !important;
          }

          .download-btn {
            display: none !important;
          }

          .invoice-container {
            box-shadow: none !important;
            border-radius: 0 !important;
            margin: 0 !important;
          }

          .invoice-footer {
            page-break-inside: avoid;
          }

          @page {
            margin: 0;
          }
        }
      </style>
    </head>
    <body>
      <!-- Download Button - Fixed at top right of page (outside invoice) -->
      <button id="downloadBtn" onclick="downloadInvoice()" class="download-btn" title="Download PDF">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
          <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
        </svg>
      </button>

      <div class="invoice-wrapper">
        <div class="invoice-container" id="invoiceContainer">
          <!-- Header - Full Background -->
          <div class="invoice-header">
            <div class="header-corner"></div>
            <div class="header-content">
              ${settings.include_logo ? `
              <div class="company-logo-container">
                ${companyLogo ? `
                  <img src="${companyLogo}" alt="Company Logo" crossorigin="anonymous">
                ` : `
                  <div class="logo-empty"></div>
                `}
              </div>
              ` : ''}
              <div class="header-info">
                ${company?.phone ? `
                  <div class="header-info-item" data-icon="☎">
                    ${company.phone}
                  </div>
                ` : ''}
                ${company?.email ? `
                  <div class="header-info-item" data-icon="🌐">
                    ${company.email?.replace('@', ' @')}
                  </div>
                ` : ''}
                ${company?.email ? `
                  <div class="header-info-item" data-icon="✉">
                    ${company.email}
                  </div>
                ` : ''}
                ${company?.address ? `
                  <div class="header-info-item" data-icon="📍">
                    ${company.address}
                  </div>
                ` : ''}
              </div>
            </div>
          </div>

          <!-- Invoice Title -->
          <div class="invoice-title-section">
            <div class="invoice-title">INVOICE</div>
          </div>

          <!-- Main Body -->
          <div class="invoice-body">
            <!-- Three Input Fields Only -->
            <div class="three-inputs">
              <div class="input-group">
                <div class="input-label">Invoice ID</div>
                <div class="input-value">${invoice.invoice_number}</div>
              </div>
              <div class="input-group">
                <div class="input-label">Date</div>
                <div class="input-value">${formatDate(invoice.issue_date)}</div>
              </div>
              <div class="input-group">
                <div class="input-label">Client Name</div>
                <div class="input-value">${invoice.client_name}</div>
              </div>
            </div>

            <!-- Items Table -->
            <div class="items-section">
              <table class="items-table">
                <thead>
                  <tr>
                    <th class="col-sl">SL NO</th>
                    <th class="col-desc">ITEM DESCRIPTION</th>
                    <th class="col-qty">QUANTITY</th>
                    <th class="col-price">UNIT PRICE</th>
                    <th class="col-total">TOTAL</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td class="text-center">1</td>
                    <td>
                      <strong>${invoice.project ? invoice.project.name : 'Services Rendered'}</strong>
                    </td>
                    <td class="text-center">1</td>
                    <td class="text-right">${formatCurrency(invoice.total_amount)}</td>
                    <td class="text-right">${formatCurrency(invoice.total_amount)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Payment Info and Totals -->
            <div class="totals-section">
              <div class="payment-info">
                <div class="section-title">PAYMENT INFO</div>
                ${latestPayment ? `
                  <div class="payment-detail">
                    <span class="payment-label">Payment Method:</span>
                    <strong>${latestPayment.payment_method.replace('_', ' ').toUpperCase()}</strong>
                  </div>
                  ${latestPayment.transaction_id ? `
                    <div class="payment-detail">
                      <span class="payment-label">Transaction ID:</span>
                      <strong>${latestPayment.transaction_id}</strong>
                    </div>
                  ` : ''}
                  <div class="payment-detail">
                    <span class="payment-label">Amount Paid:</span>
                    <strong>${formatCurrency(latestPayment.amount)}</strong>
                  </div>
                ` : `
                  <div class="payment-detail">
                    <span class="payment-label">Status:</span>
                    <strong>PENDING PAYMENT</strong>
                  </div>
                  <div class="payment-detail">
                    <span class="payment-label">A/C NAME:</span>
                    <strong>${company?.name || 'N/A'}</strong>
                  </div>
                `}
              </div>

              <div class="totals-box">
                <div class="total-row">
                  <span class="total-label">Sub Total</span>
                  <span class="total-value">${formatCurrency(invoice.total_amount)}</span>
                </div>
                ${invoice.tax_amount > 0 ? `
                  <div class="total-row">
                    <span class="total-label">Tax</span>
                    <span class="total-value">${formatCurrency(invoice.tax_amount)}</span>
                  </div>
                ` : ''}
                ${invoice.discount > 0 ? `
                  <div class="total-row">
                    <span class="total-label">Discount</span>
                    <span class="total-value">- ${formatCurrency(invoice.discount)}</span>
                  </div>
                ` : ''}
                <div class="total-row grand-total-row">
                  <span class="total-label">Total</span>
                  <span class="total-value">${formatCurrency(invoice.final_amount)}</span>
                </div>
              </div>
            </div>

            <!-- Terms & Conditions -->
            <div class="terms-section">
              <div class="terms-heading">Terms & Conditions / Note</div>
              <div class="terms-content">
                ${invoice.notes || invoice.footer_text || 'Nill'}
              </div>
            </div>

            <!-- Signature -->
            <div class="signature-section">
              <div class="signature-box">
                <div class="signature-line">
                  <div class="signature-label">Authorised Signature</div>
                </div>
              </div>
            </div>
          </div>

          <!-- Footer -->
          <div class="invoice-footer">
            <div class="footer-wave"></div>
            <div class="footer-corner"></div>
            <div class="footer-content">
              <div class="footer-message">THANKS FOR YOUR BUSINESS</div>
            </div>
          </div>
        </div>
      </div>

      <script src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"></script>
      <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"></script>
      <script>
        // Download invoice as PDF with exact styling preserved
        async function downloadInvoice() {
          const btn = document.getElementById('downloadBtn');
          btn.classList.add('loading');
          btn.disabled = true;

          try {
            const element = document.getElementById('invoiceContainer');

            // Create canvas with high quality settings and preserve all styles
            const canvas = await html2canvas(element, {
              scale: 3,
              useCORS: true,
              allowTaint: true,
              backgroundColor: '#ffffff',
              logging: false,
              imageTimeout: 20000,
              onclone: function(clonedDoc) {
                const clonedElement = clonedDoc.getElementById('invoiceContainer');
                if (clonedElement) {
                  // Remove border radius and shadow for clean PDF edges
                  clonedElement.style.borderRadius = '0';
                  clonedElement.style.boxShadow = 'none';
                  clonedElement.style.overflow = 'visible';

                  // Ensure all backgrounds are rendered correctly using saved settings
                  const header = clonedElement.querySelector('.invoice-header');
                  if (header) {
                    header.style.background = '${settings.header_background_color}';
                  }

                  const footer = clonedElement.querySelector('.invoice-footer');
                  if (footer) {
                    footer.style.background = '${settings.header_background_color}';
                  }

                  // Ensure table header background
                  const tableHead = clonedElement.querySelector('.items-table thead');
                  if (tableHead) {
                    tableHead.style.background = '${settings.table_header_color}';
                  }

                  // Ensure grand total row background
                  const grandTotal = clonedElement.querySelector('.grand-total-row');
                  if (grandTotal) {
                    grandTotal.style.background = '${settings.primary_color}';
                  }

                  // Ensure header corner color
                  const headerCorner = clonedElement.querySelector('.header-corner');
                  if (headerCorner) {
                    headerCorner.style.background = '${settings.secondary_color}';
                  }

                  // Ensure footer corner color
                  const footerCorner = clonedElement.querySelector('.footer-corner');
                  if (footerCorner) {
                    footerCorner.style.background = '${settings.secondary_color}';
                  }
                }
              }
            });

            const { jsPDF } = window.jspdf;

            // Calculate dimensions to fit content on single page
            const imgWidth = 210; // A4 width in mm
            const imgHeight = (canvas.height * imgWidth) / canvas.width;

            // Create PDF with custom height to fit content on single page
            const pdf = new jsPDF({
              orientation: '${settings.orientation}',
              unit: 'mm',
              format: [imgWidth, imgHeight],
              compress: true
            });

            // Get high quality image data
            const imgData = canvas.toDataURL('image/jpeg', 0.95);

            // Add image to fit exactly on single page
            pdf.addImage(imgData, 'JPEG', 0, 0, imgWidth, imgHeight, undefined, 'FAST');

            pdf.save('invoice-${invoice.invoice_number}.pdf');
          } catch (error) {
            console.error('Error generating PDF:', error);
            alert('Failed to generate PDF. Please try again.');
          } finally {
            btn.classList.remove('loading');
            btn.disabled = false;
          }
        }
      </script>
    </body>
    </html>
  `;
}
