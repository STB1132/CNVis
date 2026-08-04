// Greedy interval packing: assign each item to the lowest row where it doesn't overlap.
// Returns a list of { item, row } and the total number of rows used.
export function packRows(items) {
  const sorted = [...items].sort((a, b) => a.start - b.start);
  const rows = []; // each entry: { end } — the furthest end currently in that row
  const result = [];
  for (const it of sorted) {
    let row = rows.findIndex(r => r.end <= it.start);
    if (row === -1) { row = rows.length; rows.push({ end: it.end }); }
    else rows[row].end = it.end;
    result.push({ item: it, row });
  }
  return { rows: result, rowCount: rows.length };
}