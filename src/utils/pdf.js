/**
 * Export PDF dilakukan di browser dengan jsPDF + autotable (dynamic import).
 * Tidak ada data yang dikirim ke server pihak ketiga.
 */
export async function downloadPdfReport({
    title,
    subtitle = '',
    summary = [],
    sections = [],
    filename = 'calora-laporan.pdf',
    note = 'Laporan dihasilkan otomatis oleh CALORA. Target simulasi bukan acuan klinis.',
}) {
    const [{ jsPDF }, autoTableModule] = await Promise.all([
        import('jspdf'),
        import('jspdf-autotable'),
    ]);
    const autoTable = autoTableModule.default || autoTableModule.autoTable;

    const widest = sections.reduce((max, section) => Math.max(max, section.columns?.length || 0), 0);
    const doc = new jsPDF({
        orientation: widest > 5 ? 'landscape' : 'portrait',
        unit: 'mm',
        format: 'a4',
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 14;

    doc.setFillColor(255, 184, 0);
    doc.rect(0, 0, pageWidth, 12, 'F');
    doc.setTextColor(61, 46, 0);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text('CALORA', margin, 22);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text('Smart Nutrition Management', margin, 27);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(title, margin, 39);

    let y = 45;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    if (subtitle) {
        doc.text(subtitle, margin, y);
        y += 5;
    }
    doc.setTextColor(120, 105, 60);
    doc.text(
        `Dibuat: ${new Intl.DateTimeFormat('id-ID', {
            dateStyle: 'long',
            timeStyle: 'short',
        }).format(new Date())}`,
        margin,
        y
    );
    y += 7;
    doc.setTextColor(61, 46, 0);

    if (summary.length) {
        doc.setFillColor(255, 248, 214);
        doc.roundedRect(margin, y - 3, pageWidth - margin * 2, summary.length * 5 + 8, 3, 3, 'F');
        doc.setFontSize(9);
        summary.forEach((line, index) => {
            doc.text(String(line), margin + 4, y + 3 + index * 5);
        });
        y += summary.length * 5 + 12;
    }

    for (const section of sections) {
        if (y > pageHeight - 30) {
            doc.addPage();
            y = 20;
        }

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.text(section.heading, margin, y);
        y += 3;

        autoTable(doc, {
            startY: y,
            head: [section.columns || []],
            body: section.rows?.length ? section.rows : [['Tidak ada data pada periode/filter ini']],
            theme: 'grid',
            margin: { left: margin, right: margin },
            styles: { fontSize: 7.5, cellPadding: 1.8, textColor: [61, 46, 0] },
            headStyles: { fillColor: [255, 184, 0], textColor: [61, 46, 0], fontStyle: 'bold' },
            alternateRowStyles: { fillColor: [255, 251, 240] },
            didParseCell: (data) => {
                if (data.section === 'body' && section.emptyMessage && data.row.index === 0) {
                    data.cell.colSpan = (section.columns || []).length;
                }
            },
        });

        y = (doc.lastAutoTable?.finalY || y) + 9;
    }

    const pages = doc.getNumberOfPages();
    for (let page = 1; page <= pages; page += 1) {
        doc.setPage(page);
        doc.setDrawColor(240, 232, 204);
        doc.line(margin, pageHeight - 14, pageWidth - margin, pageHeight - 14);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(156, 138, 90);
        doc.text(note, margin, pageHeight - 9);
        doc.text(`Halaman ${page} / ${pages}`, pageWidth - margin, pageHeight - 9, {
            align: 'right',
        });
    }

    doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}
