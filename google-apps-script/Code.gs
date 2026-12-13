const ORDERS_SHEET = 'Orders';
const HEADERS = [
  'เลขออเดอร์', 'วันที่สั่ง', 'ชื่อลูกค้า', 'เบอร์โทร', 'ที่อยู่จัดส่ง', 'วิธีชำระ',
  'รายการสินค้า (JSON)', 'ยอดสินค้า', 'ค่าจัดส่ง', 'ส่วนลด', 'ยอดสุทธิ',
  'สถานะชำระ', 'ลิงก์สลิป', 'เลขคิว', 'LINE userId', 'ส่งใบยืนยัน LINE แล้วเมื่อ',
];

function doPost(event) {
  try {
    const data = JSON.parse(event.postData.contents || '{}');
    const expectedKey = PropertiesService.getScriptProperties().getProperty('ORDERS_API_KEY');
    if (!expectedKey || data.apiKey !== expectedKey) return json({ ok: false, error: 'Unauthorized' });

    if (data.action === 'create') return createOrder(data.order);
    if (data.action === 'upload-slip') return uploadSlip(data);
    if (data.action === 'status') return getOrderStatus(data);
    return json({ ok: false, error: 'Unknown action' });
  } catch (error) {
    console.error(error);
    return json({ ok: false, error: 'ไม่สามารถบันทึกข้อมูลได้ กรุณาลองใหม่' });
  }
}

function getOrdersSheet() {
  const spreadsheetId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!spreadsheetId) throw new Error('Set SPREADSHEET_ID in Script Properties');
  const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
  let sheet = spreadsheet.getSheetByName(ORDERS_SHEET);
  if (!sheet) sheet = spreadsheet.insertSheet(ORDERS_SHEET);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function createOrder(order) {
  if (!order || !order.orderNumber || !order.buyer || !order.items) return json({ ok: false, error: 'ข้อมูลคำสั่งซื้อไม่ครบ' });
  const prices = { mm001: 120, mm002: 70, mm003: 120, mm004: 70, mm005: 120, mm006: 70 };
  const subtotal = order.items.reduce((sum, item) => {
    if (!prices[item.id] || Number(item.qty) < 1) throw new Error('Invalid order item');
    return sum + prices[item.id] * Number(item.qty);
  }, 0);
  const discount = order.coupon === 'MEOW10' ? Math.round(subtotal * 0.1) : order.coupon === 'NAIL50' ? Math.min(50, subtotal) : 0;
  if (Number(order.subtotal) !== subtotal || Number(order.shipping) !== 40 || Number(order.discount) !== discount || Number(order.total) !== subtotal + 40 - discount) {
    return json({ ok: false, error: 'ยอดคำสั่งซื้อไม่ถูกต้อง กรุณากลับไปตรวจตะกร้าอีกครั้ง' });
  }
  const sheet = getOrdersSheet();
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const existing = sheet.getRange(2, 1, Math.max(sheet.getLastRow() - 1, 1), 1).getDisplayValues().flat();
    if (existing.includes(order.orderNumber)) return json({ ok: true, duplicate: true, orderNumber: order.orderNumber });
    sheet.appendRow([
      order.orderNumber, order.createdAt, safeText(order.buyer.name), safeText(order.buyer.phone), safeText(order.buyer.address),
      order.payment, JSON.stringify(order.items), order.subtotal, order.shipping, order.discount,
      order.total, 'รอชำระเงิน', '', '', order.lineUserId || '',
      '',
    ]);
  } finally {
    lock.releaseLock();
  }
  return json({ ok: true, orderNumber: order.orderNumber, status: 'รอชำระเงิน' });
}

function uploadSlip(data) {
  const sheet = getOrdersSheet();
  const row = findOrder(sheet, data.orderNumber, data.phone);
  if (!row) return json({ ok: false, error: 'ไม่พบออเดอร์ที่ตรงกับเลขออเดอร์และเบอร์โทร' });
  const status = sheet.getRange(row, 12).getDisplayValue();
  if (status === 'ชำระแล้ว') return json({ ok: false, error: 'ออเดอร์นี้ชำระแล้ว' });

  const folderId = PropertiesService.getScriptProperties().getProperty('SLIPS_FOLDER_ID');
  const folder = folderId ? DriveApp.getFolderById(folderId) : DriveApp.getRootFolder();
  const safeName = String(data.fileName || 'slip').replace(/[^a-zA-Z0-9ก-๙._-]/g, '_').slice(0, 100);
  const bytes = Utilities.base64Decode(data.base64);
  const blob = Utilities.newBlob(bytes, data.mimeType, data.orderNumber + '_' + safeName);
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
  sheet.getRange(row, 12).setValue('รอตรวจสอบการชำระ');
  sheet.getRange(row, 13).setValue(file.getUrl());
  return json({ ok: true, status: 'รอตรวจสอบการชำระ' });
}

function getOrderStatus(data) {
  const sheet = getOrdersSheet();
  const row = findOrder(sheet, data.orderNumber, data.phone);
  if (!row) return json({ ok: false, error: 'ไม่พบออเดอร์ กรุณาตรวจเลขออเดอร์และเบอร์โทร' });
  const values = sheet.getRange(row, 1, 1, HEADERS.length).getValues()[0];
  let items = [];
  try { items = JSON.parse(values[6] || '[]'); } catch (error) { console.error(error); }
  return json({ ok: true, order: {
    orderNumber: values[0], createdAt: values[1], buyer: { name: values[2], phone: values[3], address: values[4] },
    payment: values[5], items, subtotal: values[7], shipping: values[8], discount: values[9], total: values[10],
    status: values[11], queueNumber: values[13],
  } });
}

function findOrder(sheet, orderNumber, phone) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return 0;
  const rows = sheet.getRange(2, 1, lastRow - 1, 4).getDisplayValues();
  const normalizedPhone = String(phone).replace(/\D/g, '');
  const index = rows.findIndex(row => row[0] === String(orderNumber) && row[3].replace(/\D/g, '') === normalizedPhone);
  return index < 0 ? 0 : index + 2;
}

function safeText(value) {
  const text = String(value == null ? '' : value);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

// Create an installable on-edit trigger for this function in Apps Script.
// When staff enters the queue number and marks payment as paid, the customer
// receives the paid receipt in LINE (if they opened the LIFF shop and added the OA).
function onOrderSheetEdit(event) {
  if (!event || !event.range) return;
  const sheet = event.range.getSheet();
  if (sheet.getName() !== ORDERS_SHEET || event.range.getRow() < 2) return;
  if (![12, 14].includes(event.range.getColumn())) return;

  const row = event.range.getRow();
  const values = sheet.getRange(row, 1, 1, HEADERS.length).getValues()[0];
  const [orderNumber, , customerName, , , , rawItems, subtotal, shipping, discount, total, status, , queueNumber, lineUserId, sentAt] = values;
  if (status !== 'ชำระแล้ว' || !queueNumber || !lineUserId || sentAt) return;

  const accessToken = PropertiesService.getScriptProperties().getProperty('LINE_CHANNEL_ACCESS_TOKEN');
  if (!accessToken) throw new Error('Set LINE_CHANNEL_ACCESS_TOKEN in Script Properties');
  let items = [];
  try { items = JSON.parse(rawItems || '[]'); } catch (error) { console.error(error); }
  const itemLines = items.map(item => {
    const knownNames = { mm001: 'Cherry Milk', mm002: 'Berry Kiss', mm003: 'Pearl Bow', mm004: 'Garden Bloom', mm005: 'Rose Ribbon', mm006: 'Pastel Garden' };
    const name = item.name || item.productName || knownNames[item.id] || item.id || 'สินค้า';
    return '• ' + name + ' × ' + item.qty + ' (' + item.shape + ', ไซซ์ ' + item.size + ')';
  });
  const message = [
    '✅ ยืนยันชำระเงินแล้วค่ะ ใบสรุปคำสั่งซื้อ',
    'เลขที่: ' + orderNumber,
    'ชื่อลูกค้า: ' + customerName,
    ...itemLines,
    'ยอดสินค้า: ' + subtotal + ' บาท',
    'ค่าจัดส่ง: ' + shipping + ' บาท',
    'ส่วนลด: ' + discount + ' บาท',
    'ยอดชำระแล้ว: ' + total + ' บาท',
    'สถานะ: ชำระแล้ว',
    'คิวที่: ' + queueNumber,
    'ขอบคุณที่อุดหนุน Wing Meow Nails ค่ะ',
  ].join('\n').slice(0, 4900);
  const response = UrlFetchApp.fetch('https://api.line.me/v2/bot/message/push', {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + accessToken },
    payload: JSON.stringify({ to: lineUserId, messages: [{ type: 'text', text: message }] }),
    muteHttpExceptions: true,
  });
  if (response.getResponseCode() >= 200 && response.getResponseCode() < 300) {
    sheet.getRange(row, 16).setValue(new Date());
  } else {
    console.error('LINE push failed: ' + response.getResponseCode() + ' ' + response.getContentText());
  }
}

function json(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
