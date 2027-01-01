import ExcelJS from 'exceljs';

/**
 * Adds a formatted worksheet to an ExcelJS workbook with styled header row,
 * auto-fitted column widths, and frozen top header.
 */
export const addStyledSheet = (workbook, name, columns, rows) => {
  const safeName = String(name).replace(/[\\/*?:[\]]/g, '').slice(0, 31) || 'Sheet';
  const sheet = workbook.addWorksheet(safeName, {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  sheet.columns = columns.map((col) => ({
    header: col.header,
    key: col.key,
    width: col.width || Math.max(14, col.header.length + 4),
  }));

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF2B140A' },
  };
  headerRow.alignment = { vertical: 'middle', horizontal: 'left' };
  headerRow.height = 24;

  for (const rowData of rows) {
    const row = sheet.addRow(rowData);
    row.alignment = { vertical: 'top', wrapText: true };
  }

  // Auto-adjust column widths up to a sensible max
  sheet.columns.forEach((column) => {
    let maxLen = column.header ? String(column.header).length : 12;
    column.eachCell({ includeEmpty: false }, (cell) => {
      const len = String(cell.value ?? '').split('\n')[0].length;
      if (len > maxLen) maxLen = len;
    });
    column.width = Math.min(45, Math.max(column.width || 14, maxLen + 3));
  });

  return sheet;
};

export const sendWorkbookResponse = async (res, workbook, filename) => {
  const buffer = await workbook.xlsx.writeBuffer();
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(Buffer.from(buffer));
};

export const createWorkbook = () => {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'ThiranJobs';
  wb.created = new Date();
  return wb;
};

export const formatExcelDate = (val) => {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN');
};

export const formatExcelSalary = (salary) => {
  if (!salary) return 'Negotiable';
  if (salary.negotiable && salary.min == null && salary.max == null) return 'As per experience';
  const min = salary.min != null ? `₹${Number(salary.min).toLocaleString('en-IN')}` : '';
  const max = salary.max != null ? `₹${Number(salary.max).toLocaleString('en-IN')}` : '';
  if (min && max) return `${min} - ${max} / ${salary.period || 'monthly'}`;
  return `${min || max} / ${salary.period || 'monthly'}`;
};
