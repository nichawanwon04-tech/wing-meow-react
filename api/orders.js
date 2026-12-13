const MAX_SLIP_BYTES = 3 * 1024 * 1024;

export default async function handler(request, response) {
  if (request.method !== 'POST') return response.status(405).json({ error: 'Method not allowed' });

  const scriptUrl = process.env.GOOGLE_SHEETS_WEB_APP_URL;
  const apiKey = process.env.GOOGLE_SHEETS_API_KEY;
  if (!scriptUrl || !apiKey) {
    return response.status(503).json({ error: 'ระบบรับออเดอร์ยังไม่ได้เชื่อม Google Sheets' });
  }

  const payload = request.body || {};
  if (payload.action === 'create') {
    const order = payload.order;
    if (!order?.orderNumber || !order?.buyer?.name || !order?.buyer?.phone || !Array.isArray(order?.items) || !order.items.length) {
      return response.status(400).json({ error: 'ข้อมูลคำสั่งซื้อไม่ครบ' });
    }
    const prices = { mm001: 120, mm002: 70, mm003: 120, mm004: 70, mm005: 120, mm006: 70 };
    const subtotal = order.items.reduce((sum, item) => {
      if (!prices[item.id] || !Number.isInteger(Number(item.qty)) || Number(item.qty) < 1) return Number.NaN;
      return sum + prices[item.id] * Number(item.qty);
    }, 0);
    const discount = order.coupon === 'MEOW10' ? Math.round(subtotal * 0.1) : order.coupon === 'NAIL50' ? Math.min(50, subtotal) : 0;
    if (!Number.isFinite(subtotal) || Number(order.subtotal) !== subtotal || Number(order.shipping) !== 40 || Number(order.discount) !== discount || Number(order.total) !== subtotal + 40 - discount) {
      return response.status(400).json({ error: 'ยอดคำสั่งซื้อไม่ถูกต้อง กรุณากลับไปตรวจตะกร้าอีกครั้ง' });
    }
  } else if (payload.action === 'upload-slip') {
    const { orderNumber, phone, fileName, mimeType, base64 } = payload;
    if (!orderNumber || !phone || !base64 || !['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(mimeType)) {
      return response.status(400).json({ error: 'กรุณาเลือกไฟล์สลิปเป็น JPG, PNG, WEBP หรือ PDF' });
    }
    if (Buffer.byteLength(base64, 'base64') > MAX_SLIP_BYTES) {
      return response.status(413).json({ error: 'ไฟล์สลิปต้องมีขนาดไม่เกิน 5 MB' });
    }
  } else if (payload.action === 'status') {
    if (!payload.orderNumber || !payload.phone) return response.status(400).json({ error: 'กรุณากรอกเลขออเดอร์และเบอร์โทร' });
  } else {
    return response.status(400).json({ error: 'ไม่รู้จักคำสั่งนี้' });
  }

  try {
    const upstream = await fetch(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, apiKey }),
      redirect: 'follow',
    });
    const result = await upstream.json();
    if (!upstream.ok || !result.ok) return response.status(upstream.ok ? 400 : 502).json({ error: result.error || 'เชื่อมต่อ Google Sheets ไม่สำเร็จ' });
    return response.status(200).json(result);
  } catch (error) {
    console.error('Google Sheets order request failed:', error);
    return response.status(502).json({ error: 'ระบบบันทึกออเดอร์ขัดข้อง กรุณาลองใหม่อีกครั้ง' });
  }
}
