import { createHmac, timingSafeEqual } from 'node:crypto';

export const config = {
  api: {
    bodyParser: false,
  },
};

function readRawBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    request.on('data', chunk => chunks.push(Buffer.from(chunk)));
    request.on('end', () => resolve(Buffer.concat(chunks)));
    request.on('error', reject);
  });
}

function isValidLineSignature(rawBody, signature, channelSecret) {
  if (!signature || !channelSecret) return false;

  const expected = createHmac('sha256', channelSecret).update(rawBody).digest();
  let received;
  try {
    received = Buffer.from(signature, 'base64');
  } catch {
    return false;
  }

  return received.length === expected.length && timingSafeEqual(received, expected);
}

async function replyToOrder(replyToken, orderMessage, accessToken) {
  const orderDetails = orderMessage
    .replace(/^สวัสดีค่ะ ขอแจ้งคำสั่งซื้อจากเว็บไซต์ Wing Meow Nails\s*/u, '')
    .replace(/\nรบกวนตรวจสอบคำสั่งซื้อค่ะ\s*$/u, '')
    .trim();
  const receipt = [
    '✅ รับคำสั่งซื้อแล้วค่ะ กรุณาชำระเงินเพื่อให้ร้านจัดคิว',
    orderDetails,
    'สถานะ: รอชำระเงิน',
    'หลังโอนเงินแล้ว กรุณากลับไปหน้าออเดอร์บนเว็บไซต์เพื่อแนบสลิป ร้านจะตรวจสอบและส่งใบยืนยันพร้อมเลขคิวให้ทาง LINE ค่ะ',
  ].join('\n\n').slice(0, 4900);
  const messages = [{ type: 'text', text: receipt }];
  const qrUrl = process.env.PROMPTPAY_QR_PUBLIC_URL;
  if (qrUrl && /^https:\/\//i.test(qrUrl)) {
    messages.push({ type: 'image', originalContentUrl: qrUrl, previewImageUrl: qrUrl });
  }

  const response = await fetch('https://api.line.me/v2/bot/message/reply', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      replyToken,
      messages,
    }),
  });

  if (!response.ok) {
    const responseText = await response.text();
    console.error('LINE reply failed:', response.status, responseText);
    throw new Error(`LINE reply failed with status ${response.status}`);
  }
}

export default async function handler(request, response) {
  if (request.method === 'GET') return response.status(200).send('LINE webhook ready');
  if (request.method !== 'POST') return response.status(405).send('Method not allowed');

  const channelSecret = process.env.LINE_CHANNEL_SECRET;
  const accessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN;
  if (!channelSecret || !accessToken) {
    console.error('LINE_CHANNEL_SECRET and LINE_CHANNEL_ACCESS_TOKEN must be configured.');
    return response.status(500).send('LINE webhook is not configured');
  }

  let rawBody;
  try {
    rawBody = await readRawBody(request);
  } catch (error) {
    console.error('Could not read LINE webhook body:', error);
    return response.status(400).send('Invalid request body');
  }

  const signature = request.headers['x-line-signature'];
  if (!isValidLineSignature(rawBody, signature, channelSecret)) {
    return response.status(401).send('Invalid LINE signature');
  }

  let payload;
  try {
    payload = JSON.parse(rawBody.toString('utf8'));
  } catch {
    return response.status(400).send('Invalid JSON');
  }

  try {
    for (const event of payload.events || []) {
      const message = event.message;
      const isOrder = event.type === 'message'
        && message?.type === 'text'
        && message.text.startsWith('สวัสดีค่ะ ขอแจ้งคำสั่งซื้อจากเว็บไซต์ Wing Meow Nails');

      if (isOrder && event.replyToken) {
        await replyToOrder(event.replyToken, message.text, accessToken);
      }
    }
  } catch (error) {
    console.error('Could not process LINE order webhook:', error);
    return response.status(502).send('Could not reply to LINE order');
  }

  return response.status(200).send('OK');
}
