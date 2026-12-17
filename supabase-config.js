// Publishable Supabase credentials. This key is intended for browser use;
// row-level security in supabase/schema.sql protects the orders table.
window.SUPABASE_URL = 'https://ulnslxxdvrmqvljdzqje.supabase.co';
window.SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_Dj8_mI5wuiG56e1XIq4kBQ_FqRRDtta';

const supabaseHeaders = {
  apikey: window.SUPABASE_PUBLISHABLE_KEY,
  'Content-Type': 'application/json'
};

window.insertOrder = async order => {
  const response = await fetch(`${window.SUPABASE_URL}/rest/v1/orders`, {
    method: 'POST',
    headers: { ...supabaseHeaders, Prefer: 'return=minimal' },
    body: JSON.stringify(order)
  });
  if (!response.ok) {
    const detail = await response.text();
    console.error('Supabase order insert failed:', response.status, detail);
    throw new Error('Pesanan belum tersimpan. Coba lagi beberapa saat lagi.');
  }
};

window.getOrderByInvoice = async invoice => {
  const response = await fetch(`${window.SUPABASE_URL}/rest/v1/rpc/get_order_by_invoice`, {
    method: 'POST',
    headers: supabaseHeaders,
    body: JSON.stringify({ p_invoice: invoice })
  });
  if (!response.ok) {
    const detail = await response.text();
    console.error('Supabase order lookup failed:', response.status, detail);
    throw new Error('Pesanan belum bisa dimuat. Coba lagi sebentar.');
  }
  return response.json();
};

window.escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[character]));
