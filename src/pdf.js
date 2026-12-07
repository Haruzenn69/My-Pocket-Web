import PDFDocument from 'pdfkit';
import { rupiah, shortDate } from './dates.js';

const COLORS = {
  page: '#FCE8EC',
  darkPink: '#AD1457',
  rose: '#F06292',
  cocoa: '#4A3A33',
  muted: '#806B60',
  borderPink: '#F8BBD0',
  surface: '#FFFFFF',
  cardPink: '#F8BBD0',
  cardYellow: '#FFF9C4',
  cardBlue: '#BBDEFB',
  cardGreen: '#C8E6C9',
  danger: '#BD403B',
  lightRow: '#FCE4EC',
};

const PAGE_MARGIN = 32;

/**
 * Builds the PDF report and returns the (not yet ended) document. The caller
 * pipes it to the response and calls `doc.end()`.
 */
export function buildBudgetPdf(budget, expenses) {
  const doc = new PDFDocument({
    size: 'A4',
    margins: {
      top: PAGE_MARGIN,
      bottom: PAGE_MARGIN,
      left: PAGE_MARGIN,
      right: PAGE_MARGIN,
    },
    bufferPages: true,
  });

  const contentWidth = doc.page.width - PAGE_MARGIN * 2;
  const totalExpense = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const remaining = budget.income - totalExpense;

  const drawBackground = () => {
    doc.save();
    doc.rect(0, 0, doc.page.width, doc.page.height).fill(COLORS.page);
    doc.restore();
    doc.x = PAGE_MARGIN;
    doc.y = PAGE_MARGIN;
  };

  drawBackground();
  doc.on('pageAdded', drawBackground);

  // Title block.
  doc
    .fillColor(COLORS.darkPink)
    .font('Helvetica-Bold')
    .fontSize(20)
    .text('REKAP KEUANGAN', { align: 'center' });
  doc
    .fontSize(10)
    .text(`BULAN INI - ${budget.title}`, { align: 'center' });
  doc
    .font('Helvetica')
    .fontSize(9)
    .fillColor(COLORS.muted)
    .text(
      `Periode: ${shortDate(budget.startDate)} s/d ${shortDate(budget.endDate)}`,
      { align: 'center' },
    );

  doc.y += 14;

  // 2x2 summary cards.
  const gap = 8;
  const cardWidth = (contentWidth - gap) / 2;
  const cardHeight = 48;
  const rowOne = doc.y;

  const summaryCard = (x, y, label, value, fill, accent) => {
    doc.save();
    doc.roundedRect(x, y, cardWidth, cardHeight, 12).fill(fill);
    doc.restore();
    doc
      .fillColor(COLORS.darkPink)
      .font('Helvetica-Bold')
      .fontSize(9)
      .text(label, x + 12, y + 9, { width: cardWidth - 24, lineBreak: false });
    doc
      .fillColor(accent)
      .fontSize(12)
      .text(value, x + 12, y + 24, { width: cardWidth - 24, lineBreak: false });
  };

  summaryCard(PAGE_MARGIN, rowOne, 'Pemasukan', rupiah(budget.income), COLORS.cardPink, COLORS.darkPink);
  summaryCard(PAGE_MARGIN + cardWidth + gap, rowOne, 'Total Pengeluaran', rupiah(totalExpense), COLORS.cardYellow, COLORS.rose);
  const rowTwo = rowOne + cardHeight + gap;
  summaryCard(PAGE_MARGIN, rowTwo, 'Sisa Uang', rupiah(remaining), COLORS.cardBlue, remaining >= 0 ? COLORS.darkPink : COLORS.danger);
  summaryCard(PAGE_MARGIN + cardWidth + gap, rowTwo, 'Jumlah Item', `${expenses.length} item`, COLORS.cardGreen, COLORS.cocoa);

  doc.y = rowTwo + cardHeight + 16;

  // White table container.
  const tableX = PAGE_MARGIN;
  const containerWidth = contentWidth;
  const tablePadding = 12;
  const innerX = tableX + tablePadding;
  const innerWidth = containerWidth - tablePadding * 2;

  const grouped = groupExpenses(expenses);
  const columns = [
    { key: 'no', width: 32, align: 'center' },
    { key: 'date', width: 100, align: 'left' },
    { key: 'name', width: innerWidth - 32 - 100 - 92, align: 'left' },
    { key: 'amount', width: 92, align: 'right' },
  ];

  const drawTableHeader = (y) => {
    doc.save();
    doc.rect(innerX, y, innerWidth, 24).fill(COLORS.rose);
    doc.restore();
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(9);
    let x = innerX;
    for (const column of columns) {
      const label =
        column.key === 'no'
          ? 'No'
          : column.key === 'date'
            ? 'Tanggal'
            : column.key === 'name'
              ? 'Nama Pengeluaran'
              : 'Nominal';
      doc.text(label, x + 5, y + 8, {
        width: column.width - 10,
        align: column.align,
        lineBreak: false,
      });
      x += column.width;
    }
    return y + 24;
  };

  const drawRow = (y, values, fill) => {
    const nameColumn = columns[2];
    doc.font('Helvetica').fontSize(9);
    const nameHeight = doc.heightOfString(values[2], { width: nameColumn.width - 10 });
    const rowHeight = Math.max(22, nameHeight + 10);

    if (y + rowHeight > doc.page.height - PAGE_MARGIN - 32) {
      doc.addPage();
      y = doc.y;
      doc.save();
      doc.roundedRect(tableX, y - 6, containerWidth, 4, 1).fill(COLORS.borderPink);
      doc.restore();
      y = drawTableHeader(y);
    }

    doc.save();
    doc.rect(innerX, y, innerWidth, rowHeight).fill(fill);
    doc.restore();

    let x = innerX;
    doc.fillColor(COLORS.cocoa).font('Helvetica').fontSize(9);
    for (let i = 0; i < columns.length; i++) {
      const column = columns[i];
      doc.text(values[i], x + 5, y + 6, {
        width: column.width - 10,
        align: column.align,
      });
      x += column.width;
    }
    return y + rowHeight;
  };

  const containerTop = doc.y;
  // Reserve the title area, table header and rows; pagination adds pages when
  // needed so the outer box is drawn per page instead of as one giant rect.
  doc
    .fillColor(COLORS.darkPink)
    .font('Helvetica-Bold')
    .fontSize(13)
    .text('DAFTAR PENGELUARAN', tableX, containerTop + tablePadding, {
      width: containerWidth,
      align: 'center',
    });

  let tableY = drawTableHeader(doc.y + 10);

  if (grouped.length === 0) {
    doc
      .fillColor(COLORS.muted)
      .font('Helvetica')
      .fontSize(9)
      .text('Belum ada pengeluaran.', innerX + 5, tableY + 8);
    tableY += 26;
  } else {
    grouped.forEach((row, index) => {
      const dateText = row.dates.map(shortDate).join(', ');
      tableY = drawRow(
        tableY,
        [String(index + 1), dateText, row.name, rupiah(row.total)],
        index % 2 === 1 ? COLORS.lightRow : COLORS.surface,
      );
    });
  }

  doc.y = tableY + 12;

  if (grouped.length > 0) {
    doc
      .fillColor(COLORS.darkPink)
      .font('Helvetica-Bold')
      .fontSize(10)
      .text(
        `Total: ${rupiah(totalExpense)} - Sisa: ${rupiah(remaining)}`,
        { align: 'center' },
      );
    doc
      .fillColor(COLORS.muted)
      .font('Helvetica')
      .fontSize(8)
      .text('Pengeluaran bernama sama digabung di PDF', { align: 'center' });
    doc.moveDown(0.4);
  }

  doc
    .fillColor(COLORS.muted)
    .font('Helvetica')
    .fontSize(8)
    .text(
      `Diekspor dari My Pocket - ${shortDate(new Date().toISOString().slice(0, 10))}`,
      { align: 'center' },
    );

  // Page numbers for every buffered page.
  const range = doc.bufferedPageRange();
  for (let i = 0; i < range.count; i++) {
    doc.switchToPage(range.start + i);
    doc
      .fillColor(COLORS.muted)
      .font('Helvetica')
      .fontSize(8)
      .text(
        `Halaman ${i + 1} dari ${range.count}`,
        PAGE_MARGIN,
        doc.page.height - 26,
        { width: doc.page.width - PAGE_MARGIN * 2, align: 'center', lineBreak: false },
      );
  }

  return doc;
}

function groupExpenses(expenses) {
  const grouped = new Map();
  for (const expense of expenses) {
    const key = expense.name.trim().toLowerCase();
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(expense);
  }

  return [...grouped.entries()].map(([, items]) => ({
    name: items[0].name.trim(),
    total: items.reduce((sum, expense) => sum + expense.amount, 0),
    dates: [...new Set(items.map((expense) => expense.date))].sort(),
  }));
}
