/**
 * TRACKING PESANAN WE'TU KOPI
 *
 * - Menyimpan ID Pesanan & Status Pesanan di Google Sheets
 * - Menyediakan data status untuk website (doGet ?action=track&id=WT-1234)
 * - Mengirim notifikasi WhatsApp otomatis lewat bot saat admin mengubah Status Pesanan
 *
 * Alur status: Diterima -> Diproses -> Diantar -> Selesai (atau Dibatalkan)
 */

var HEADER_ORDER_ID = 'ID Pesanan';
var HEADER_ORDER_STATUS = 'Status Pesanan';
var HEADER_UPDATED = 'Update Terakhir';
var HEADER_PAYMENT = 'Status Pembayaran';

// Urutan dan label yang muncul di dropdown Google Sheets
var ORDER_STATUSES = [
  { key: 'diterima', label: '🟡 Diterima' },
  { key: 'diproses', label: '🔵 Diproses' },
  { key: 'diantar', label: '🛵 Diantar' },
  { key: 'selesai', label: '✅ Selesai' },
  { key: 'dibatalkan', label: '🔴 Dibatalkan' }
];

// =========================================================================
// SETUP (jalankan sekali dari editor Apps Script)
// =========================================================================
function setupOrderTracking() {
  var sheet = getOrderSheet_();

  var idCol = ensureColumn_(sheet, HEADER_ORDER_ID);
  var statusCol = ensureColumn_(sheet, HEADER_ORDER_STATUS);
  ensureColumn_(sheet, HEADER_UPDATED);

  var rule = SpreadsheetApp.newDataValidation()
    .requireValueInList(ORDER_STATUSES.map(function (s) { return s.label; }), true)
    .setAllowInvalid(false)
    .build();
  sheet.getRange(2, statusCol, sheet.getMaxRows() - 1, 1).setDataValidation(rule);
  sheet.setColumnWidth(statusCol, 160);
  sheet.setColumnWidth(idCol, 110);

  // Pasang trigger onEdit (installable) agar bisa mengirim WhatsApp saat status diubah
  var exists = ScriptApp.getProjectTriggers().some(function (t) {
    return t.getHandlerFunction() === 'onOrderStatusEdit';
  });
  if (!exists) {
    ScriptApp.newTrigger('onOrderStatusEdit')
      .forSpreadsheet(SpreadsheetApp.getActiveSpreadsheet())
      .onEdit()
      .create();
  }

  Logger.log('Tracking pesanan siap. Kolom: ' + HEADER_ORDER_ID + ', ' + HEADER_ORDER_STATUS + ', ' + HEADER_UPDATED);
}

// =========================================================================
// HELPER SHEET
// =========================================================================
function getOrderSheet_() {
  return SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
}

function findCol_(sheet, header) {
  var lastCol = sheet.getLastColumn();
  if (lastCol < 1) return 0;
  var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  for (var i = 0; i < headers.length; i++) {
    if (String(headers[i]).trim().toLowerCase() === header.toLowerCase()) return i + 1;
  }
  return 0;
}

function ensureColumn_(sheet, header) {
  var col = findCol_(sheet, header);
  if (col) return col;
  col = sheet.getLastColumn() + 1;
  sheet.getRange(1, col).setValue(header);
  return col;
}

function normalizeStatus_(value) {
  var text = String(value || '').toLowerCase();
  for (var i = 0; i < ORDER_STATUSES.length; i++) {
    if (text.indexOf(ORDER_STATUSES[i].key) !== -1) return ORDER_STATUSES[i].key;
  }
  return 'diterima';
}

function statusLabel_(key) {
  for (var i = 0; i < ORDER_STATUSES.length; i++) {
    if (ORDER_STATUSES[i].key === key) return ORDER_STATUSES[i].label;
  }
  return ORDER_STATUSES[0].label;
}

function normalizePayment_(value) {
  var text = String(value || '').toLowerCase();
  if (text.indexOf('approved') !== -1) return 'approved';
  if (text.indexOf('rejected') !== -1) return 'rejected';
  return 'pending';
}

function normalizeOrderId_(raw) {
  return String(raw || '').toUpperCase().replace(/^#+/, '').replace(/[^A-Z0-9\-]/g, '');
}

function toWhatsappNumber_(value) {
  var digits = String(value || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.indexOf('0') === 0) return '62' + digits.substring(1);
  if (digits.indexOf('8') === 0) return '62' + digits;
  return digits;
}

// =========================================================================
// DIPANGGIL SAAT PESANAN BARU DICATAT (dari doPost)
// =========================================================================
function recordOrderTracking_(sheet, row, orderId) {
  var idCol = ensureColumn_(sheet, HEADER_ORDER_ID);
  var statusCol = ensureColumn_(sheet, HEADER_ORDER_STATUS);
  var updatedCol = ensureColumn_(sheet, HEADER_UPDATED);

  sheet.getRange(row, idCol).setNumberFormat('@').setValue(orderId);
  sheet.getRange(row, statusCol).setValue(statusLabel_('diterima'));
  sheet.getRange(row, updatedCol).setValue(new Date());
}

// =========================================================================
// DATA TRACKING UNTUK WEBSITE & BOT
// =========================================================================
function trackOrder_(rawId) {
  var id = normalizeOrderId_(rawId);
  if (!/^WT-[A-Z0-9]+$/.test(id)) {
    return { ok: false, error: 'invalid_id' };
  }

  var sheet = getOrderSheet_();
  var idCol = findCol_(sheet, HEADER_ORDER_ID);
  if (!idCol || sheet.getLastRow() < 2) {
    return { ok: false, error: 'not_found' };
  }

  var values = sheet.getDataRange().getValues();
  var headers = values[0].map(function (h) { return String(h).trim().toLowerCase(); });
  var col = {
    time: headers.indexOf('timestamp'),
    name: headers.indexOf('nama pemesan'),
    details: headers.indexOf('detail pesanan'),
    total: headers.indexOf('total bayar'),
    id: idCol - 1,
    status: headers.indexOf(HEADER_ORDER_STATUS.toLowerCase()),
    updated: headers.indexOf(HEADER_UPDATED.toLowerCase()),
    payment: headers.indexOf(HEADER_PAYMENT.toLowerCase())
  };

  // Cari dari baris paling bawah (ID bisa kembar, ambil yang terbaru)
  for (var r = values.length - 1; r >= 1; r--) {
    var row = values[r];
    if (normalizeOrderId_(row[col.id]) !== id) continue;

    var items = String(col.details >= 0 ? row[col.details] : '')
      .split(/\r?\n/)
      .map(function (line) { return line.replace(/^[•\-\s]+/, '').trim(); })
      .filter(function (line) { return line; });

    var firstName = String(col.name >= 0 ? row[col.name] : '').trim().split(/\s+/)[0] || 'Pelanggan';
    var created = col.time >= 0 ? row[col.time] : '';
    var updated = col.updated >= 0 ? row[col.updated] : '';

    // Sengaja tidak mengirim nomor telepon & alamat pelanggan
    return {
      ok: true,
      orderId: id,
      customer: firstName,
      status: normalizeStatus_(col.status >= 0 ? row[col.status] : ''),
      payment: normalizePayment_(col.payment >= 0 ? row[col.payment] : ''),
      items: items,
      total: String(col.total >= 0 ? row[col.total] : ''),
      createdAt: created instanceof Date ? created.toISOString() : String(created || ''),
      updatedAt: updated instanceof Date ? updated.toISOString() : String(updated || '')
    };
  }

  return { ok: false, error: 'not_found' };
}

function jsonOutput_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// Balasan bot saat pelanggan mengetik "status WT-1234"
function buildTrackReply_(rawId) {
  var res = trackOrder_(rawId);
  var id = normalizeOrderId_(rawId);

  if (!res.ok) {
    return "🔎 *CEK STATUS PESANAN*\n\n" +
      "Maaf Kak, pesanan dengan ID *" + id + "* belum kami temukan.\n\n" +
      "Pastikan ID sudah benar dan chat konfirmasi pesanan sudah terkirim ke bot ya. " +
      "Kalau masih bingung, ketik *Admin* untuk dibantu langsung. 🙏";
  }

  return "🔎 *STATUS PESANAN #" + res.orderId + "*\n\n" +
    "Status: *" + statusLabel_(res.status) + "*\n" +
    "Pembayaran: *" + { pending: 'Menunggu verifikasi', approved: 'Terverifikasi', rejected: 'Ditolak' }[res.payment] + "*\n\n" +
    "Cek juga di website: " + WEBSITE_URL + "/#lacak\n\n" +
    "_Brewed with passion, served with love._ ☕";
}

// =========================================================================
// NOTIFIKASI WHATSAPP SAAT ADMIN MENGUBAH STATUS PESANAN
// (dipasang sebagai installable trigger oleh setupOrderTracking)
// =========================================================================
function onOrderStatusEdit(e) {
  if (!e || !e.range) return;

  var sheet = e.range.getSheet();
  var statusCol = findCol_(sheet, HEADER_ORDER_STATUS);
  if (!statusCol || e.range.getColumn() !== statusCol) return;

  var startRow = Math.max(e.range.getRow(), 2);
  var endRow = e.range.getRow() + e.range.getNumRows() - 1;
  if (endRow < 2) return;

  // Ubah satu sel dengan nilai yang sama: abaikan
  if (e.range.getNumRows() === 1 && e.oldValue !== undefined && e.oldValue === e.value) return;

  var idCol = findCol_(sheet, HEADER_ORDER_ID);
  var updatedCol = findCol_(sheet, HEADER_UPDATED);
  var nameCol = findCol_(sheet, 'Nama Pemesan');
  var phoneCol = findCol_(sheet, 'No. Whatsapp');

  for (var row = startRow; row <= endRow; row++) {
    var key = normalizeStatus_(sheet.getRange(row, statusCol).getValue());
    if (updatedCol) sheet.getRange(row, updatedCol).setValue(new Date());

    // "Diterima" sudah dikonfirmasi saat pesanan masuk
    if (key === 'diterima') continue;

    var orderId = idCol ? normalizeOrderId_(sheet.getRange(row, idCol).getValue()) : '';
    var name = nameCol ? String(sheet.getRange(row, nameCol).getValue()).trim() : '';
    var phone = phoneCol ? toWhatsappNumber_(sheet.getRange(row, phoneCol).getValue()) : '';
    if (!orderId || !phone) continue;

    try {
      sendFonnte(phone, buildStatusMessage_(key, name, orderId));
    } catch (err) {
      console.error('Gagal kirim notifikasi status ' + orderId + ': ' + err);
    }
  }
}

function buildStatusMessage_(key, name, orderId) {
  var hello = "Halo, " + (name ? "Kak " + name.split(/\s+/)[0] : "Kak") + "! 👋🏻\n\n";
  var footer = "\n\nCek status kapan saja di " + WEBSITE_URL + "/#lacak " +
    "atau balas chat ini dengan: *status " + orderId + "*\n\n" +
    "━━━━━━━━━━━━━━━━━━━━\n*WE'TU KOPI*\n_Brewed with passion, served with love._ 🤎";

  if (key === 'diproses') {
    return "☕ *PESANAN SEDANG DIBUAT*\n\n" + hello +
      "Pesanan *#" + orderId + "* sudah kami terima dan sekarang sedang diracik oleh barista kami. 👨🏻‍🍳" + footer;
  }
  if (key === 'diantar') {
    return "🛵 *PESANAN SEDANG DIANTAR*\n\n" + hello +
      "Pesanan *#" + orderId + "* sudah selesai dibuat dan sedang dalam perjalanan ke lokasi Kakak. Mohon siap-siap menerima ya!" + footer;
  }
  if (key === 'selesai') {
    return "✅ *PESANAN SELESAI*\n\n" + hello +
      "Pesanan *#" + orderId + "* sudah sampai. Selamat menikmati kopinya, Kak! Terima kasih sudah memilih *WE'TU Kopi*. 🤎" + footer;
  }
  if (key === 'dibatalkan') {
    return "🔴 *PESANAN DIBATALKAN*\n\n" + hello +
      "Mohon maaf, pesanan *#" + orderId + "* dibatalkan. Jika ada pertanyaan, balas chat ini dengan kata *Admin* dan kami bantu langsung. 🙏" + footer;
  }
  return "Status pesanan *#" + orderId + "* diperbarui menjadi *" + statusLabel_(key) + "*." + footer;
}
