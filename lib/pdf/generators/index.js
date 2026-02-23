/**
 * PDF Generators Index
 *
 * All PDF generators that use the global theme system.
 * Adding a new PDF type? Create a generator class here.
 */

export { InvoicePDFGenerator, generateInvoicePDF } from './InvoicePDF';
export { EmployeePDFGenerator, generateEmployeePDF } from './EmployeePDF';

// Future generators can be added here:
// export { AttendancePDFGenerator, generateAttendancePDF } from './AttendancePDF';
// export { PayrollPDFGenerator, generatePayrollPDF } from './PayrollPDF';
// export { ExpensePDFGenerator, generateExpensePDF } from './ExpensePDF';
// export { IncomePDFGenerator, generateIncomePDF } from './IncomePDF';
// export { CustomerPDFGenerator, generateCustomerPDF } from './CustomerPDF';
// export { ReportPDFGenerator, generateReportPDF } from './ReportPDF';
