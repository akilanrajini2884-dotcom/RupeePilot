/**
 * Parses a CSV string with headers `date,description,amount,category`
 * cleanly in the browser (handles quoted fields and CRLF/LF).
 */
export function parseTransactionsCSV(csvText) {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    throw new Error('CSV file is empty.');
  }

  const splitCsvLine = (line) => {
    const result = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const firstRowCols = splitCsvLine(lines[0]).map((c) => c.toLowerCase());
  const hasHeader =
    firstRowCols.includes('date') ||
    firstRowCols.includes('description') ||
    firstRowCols.includes('amount');

  const headers = hasHeader
    ? firstRowCols
    : ['date', 'description', 'amount', 'category'];

  const startIdx = hasHeader ? 1 : 0;
  const dateIdx = headers.indexOf('date') !== -1 ? headers.indexOf('date') : 0;
  const descIdx = headers.indexOf('description') !== -1 ? headers.indexOf('description') : 1;
  const amtIdx = headers.indexOf('amount') !== -1 ? headers.indexOf('amount') : 2;
  const catIdx = headers.indexOf('category') !== -1 ? headers.indexOf('category') : 3;

  const rows = [];
  for (let i = startIdx; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    if (cols.length < 3) continue;

    const rawDate = (cols[dateIdx] || '').trim();
    const description = (cols[descIdx] || 'Imported Transaction').trim();
    const rawAmt = String(cols[amtIdx] || '0')
      .replace(/[₹,\s]/g, '')
      .trim();
    const amountNum = Number(rawAmt);

    if (Number.isNaN(amountNum) || amountNum === 0) continue;

    const category =
      (cols[catIdx] || '').trim() ||
      (amountNum > 0 ? 'Salary' : 'Other');

    rows.push({
      date: rawDate || new Date().toISOString().slice(0, 10),
      description,
      amount: amountNum,
      type: amountNum >= 0 ? 'income' : 'expense',
      category,
      mode: 'CSV Import',
    });
  }

  if (rows.length === 0) {
    throw new Error(
      'No valid rows found. Expected columns: date,description,amount,category'
    );
  }

  return rows;
}
