const BOM = '\uFEFF';

export function csvEscape(value) {
    if (value === null || value === undefined) return '';
    const text = String(value);
    if (/[";\r\n]/.test(text)) {
        return `"${text.replace(/"/g, '""')}"`;
    }
    return text;
}

/**
 * CSV memakai pemisah titik koma agar ramah Excel locale id-ID.
 * Header: [{ key, label }], rows: array objek.
 */
export function toCsv(columns, rows) {
    const header = columns.map((column) => csvEscape(column.label)).join(';');
    const body = (rows || []).map((row) =>
        columns.map((column) => csvEscape(row[column.key])).join(';')
    );
    return [header, ...body].join('\r\n');
}

export function downloadCsv(filename, content) {
    const blob = new Blob([BOM + content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

export function safeFilename(name, fallback = 'calora-laporan') {
    const cleaned = String(name || '')
        .normalize('NFKD')
        .replace(/[^\w\s.-]/g, '')
        .trim()
        .replace(/\s+/g, '-')
        .slice(0, 80);
    return cleaned || fallback;
}
