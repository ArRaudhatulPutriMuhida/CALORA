import test from 'node:test';
import assert from 'node:assert/strict';
import { csvEscape, toCsv, safeFilename } from '../src/utils/csv.js';

test('csvEscape mengutip nilai yang mengandung pemisah atau kutip', () => {
    assert.equal(csvEscape('Nasi putih'), 'Nasi putih');
    assert.equal(csvEscape('Nasi; ayam'), '"Nasi; ayam"');
    assert.equal(csvEscape('Kutip "ini"'), '"Kutip ""ini"""');
    assert.equal(csvEscape(null), '');
});

test('toCsv membuat header dan baris dengan pemisah titik koma', () => {
    const csv = toCsv(
        [
            { key: 'name', label: 'Nama' },
            { key: 'price', label: 'Harga' },
        ],
        [
            { name: 'Nasi', price: 3000 },
            { name: 'Ayam; panggang', price: 6500 },
        ]
    );
    assert.equal(csv.split('\r\n').length, 3);
    assert.ok(csv.startsWith('Nama;Harga'));
    assert.ok(csv.includes('"Ayam; panggang";6500'));
});

test('safeFilename membersihkan nama file berbahaya', () => {
    assert.equal(safeFilename('calora laporan.pdf'), 'calora-laporan.pdf');
    assert.equal(safeFilename('../../etc/passwd'), '....etcpasswd');
    assert.equal(safeFilename(''), 'calora-laporan');
});
