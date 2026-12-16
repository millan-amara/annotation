// Stable ordering keeps page boundaries predictable even for equal timestamps.
export async function allRows(query) {
  const rows = [];
  for (;;) {
    const { data, error } = await query().range(rows.length, rows.length + 499);
    if (error) return { error };
    rows.push(...data);
    if (!data.length || data.length < 500) return { data: rows };
  }
}
