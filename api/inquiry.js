// Canyon Compute Desk — inquiry endpoint (Vercel serverless function)
// Receives the Compute page box submission and emails it to the desk via Resend.
// Requires env var RESEND_API_KEY on the Vercel project. Domain canyongm.com must be verified in Resend.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const { side, note, email, botcheck } = req.body || {};
  if (botcheck) return res.status(200).json({ ok: true });
  const token = String((req.body || {}).token || '');
  if (!token) return res.status(403).json({ error: 'Verification required' });
  try {
    const vr = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ secret: process.env.TURNSTILE_SECRET_KEY, response: token, remoteip: String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || undefined }) });
    const vj = await vr.json();
    if (!vj.success) return res.status(403).json({ error: 'Verification failed' });
  } catch (e) { return res.status(502).json({ error: 'Verification unavailable' }); }
  const s = side === 'Sell' ? 'Sell' : side === 'Colocate' ? 'Colocate' : side === 'Managed' ? 'Managed' : 'Buy';
  const em = String(email || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return res.status(400).json({ error: 'Valid email required' }); const domain = em.slice(em.lastIndexOf('@') + 1).toLowerCase(); const freeDomains = ['gmail.com','googlemail.com','yahoo.com','yahoo.co.uk','hotmail.com','hotmail.co.uk','outlook.com','live.com','msn.com','icloud.com','me.com','mac.com','aol.com','protonmail.com','proton.me','pm.me','gmx.com','gmx.net','mail.com','email.com','yandex.com','yandex.ru','zoho.com','zohomail.com','fastmail.com','tutanota.com','tuta.com','hushmail.com','mail.ru','bk.ru','inbox.ru','list.ru','qq.com','163.com','126.com','sina.com','rediffmail.com','web.de','naver.com','daum.net','hanmail.net','seznam.cz','wp.pl','o2.pl','interia.pl','rambler.ru','ya.ru','ukr.net']; if (freeDomains.includes(domain)) return res.status(400).json({ error: 'Company email required' });
  const n = String(note || '').trim().slice(0, 1000);
  let subject, text;
  if (s === 'Managed') {
    const nm = String((req.body || {}).name || '').trim().slice(0, 200);
    const ot = String((req.body || {}).ownerType || '').trim().slice(0, 100);
    const hw = String((req.body || {}).hardware || '').trim().slice(0, 100);
    const tm = String((req.body || {}).timing || '').trim().slice(0, 100);
    const dt = String((req.body || {}).details || '').trim().slice(0, 2000);
    subject = 'Compute Desk Inquiry \u2014 Managed GPU';
    text = 'Side: Managed GPU\nName: ' + nm + '\nEmail: ' + em + '\nOwner Type: ' + ot + '\nHardware: ' + hw + '\nTiming: ' + tm + '\n\n' + (dt || '(no details provided)');
  } else {
    subject = 'Compute Desk Inquiry \u2014 ' + (s === 'Colocate' ? 'Colocation' : s + ' GPU Capacity');
    text = 'Side: ' + s + '\nEmail: ' + em + '\n\n' + (n || '(no note provided)');
  }
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'Canyon Compute Desk <compute@canyongm.com>',
        to: ['info@canyongm.com', 'francesco@canyongm.com'],
        reply_to: em,
        subject: subject,
        text: text
      })
    });
    if (!r.ok) return res.status(502).json({ error: 'Send failed' });
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(502).json({ error: 'Send failed' });
  }
}
