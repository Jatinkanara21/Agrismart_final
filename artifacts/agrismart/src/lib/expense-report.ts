import type { Expense, ExpenseSummary, Farm } from '@workspace/api-client-react';

const money = (n: number) => `Rs. ${n.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Builds and downloads an expense report PDF. jsPDF is loaded on demand so it
 * does not slow down the rest of the app. The built-in PDF font has no rupee
 * symbol, so amounts are written as "Rs.".
 */
export async function downloadExpenseReport(opts: {
  expenses: Expense[];
  summary?: ExpenseSummary;
  farms: Farm[];
  farmFilter: string;
  ownerName?: string;
}): Promise<void> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const { expenses, summary, farms, farmFilter, ownerName } = opts;

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const left = 40;
  const farmLabel = farmFilter === 'all' ? 'All farms' : (farms.find((f) => String(f.id) === farmFilter)?.name ?? 'Farm');

  doc.setFontSize(20);
  doc.setTextColor(26, 102, 53);
  doc.text('AgriSmart - Expense Report', left, 56);
  doc.setFontSize(10);
  doc.setTextColor(90);
  doc.text(
    [`${farmLabel}${ownerName ? `  |  ${ownerName}` : ''}`, `Generated ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}`],
    left,
    74,
  );

  const total = expenses.reduce((sum, e) => sum + e.amount, 0);
  doc.setFontSize(12);
  doc.setTextColor(20);
  doc.text(`Total expenses: ${money(total)}   (${expenses.length} entries)`, left, 112);

  let y = 126;
  if (summary && summary.byCategory.length > 0) {
    autoTable(doc, {
      startY: y,
      head: [['Category', 'Total', 'Share']],
      body: summary.byCategory
        .slice()
        .sort((a, b) => b.total - a.total)
        .map((c) => [cap(c.category), money(c.total), `${summary.totalYear ? Math.round((c.total / summary.totalYear) * 100) : 0}%`]),
      headStyles: { fillColor: [26, 102, 53] },
      margin: { left },
      tableWidth: 250,
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;
  }
  if (summary && summary.byMonth.length > 0) {
    autoTable(doc, {
      startY: y,
      head: [['Month', 'Total']],
      body: summary.byMonth.map((m) => [m.month, money(m.total)]),
      headStyles: { fillColor: [26, 102, 53] },
      margin: { left },
      tableWidth: 250,
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;
  }

  autoTable(doc, {
    startY: y,
    head: [['Date', 'Farm', 'Category', 'Description', 'Amount']],
    body: expenses
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((e) => [
        e.date,
        farms.find((f) => f.id === e.farmId)?.name ?? `Farm #${e.farmId}`,
        cap(e.category),
        e.description ?? '',
        money(e.amount),
      ]),
    headStyles: { fillColor: [26, 102, 53] },
    columnStyles: { 4: { halign: 'right' } },
    margin: { left, right: 40 },
    styles: { fontSize: 9 },
  });

  doc.save(`agrismart-expenses-${new Date().toISOString().slice(0, 10)}.pdf`);
}
