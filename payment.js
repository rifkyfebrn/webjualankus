const money=value=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(value);
const invoice=new URLSearchParams(location.search).get('invoice');
const root=document.querySelector('#paymentContent');
const copy=(text,message)=>navigator.clipboard.writeText(text).then(()=>showToast(message));
const showToast=message=>{const el=document.querySelector('#toast');el.textContent=message;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2200)};
const escape=window.escapeHTML;
const renderMissing=message=>{root.innerHTML=`<div class="empty-state"><div class="section-label">PESANAN TIDAK DITEMUKAN</div><h1>${escape(message)}</h1><p>Periksa nomor invoice atau coba lagi sebentar.</p><a class="btn btn-primary" href="index.html#pilihan">Pilih Produk</a></div>`};
const paymentLabels={pending:['Menunggu Pembayaran','Pembayaran belum terkonfirmasi. Pastikan nominal yang dibayar sesuai hingga kode unik.'],paid:['Pembayaran Berhasil','Pembayaran telah diterima dan pesanan sedang diproses.'],expired:['Pembayaran Kedaluwarsa','Batas pembayaran telah berakhir. Silakan buat pesanan baru.'],failed:['Pembayaran Gagal','Jika saldo terpotong, dana akan otomatis dikembalikan ke rekening pembayaran. Mohon tunggu estimasi 5×24 jam pada hari kerja.']};
const renderOrder=order=>{
  if(!order){renderMissing('Invoice tidak tersedia');return}
  const created=new Date(order.created_at);
  const expiry=new Date(created.getTime()+24*60*60*1000);
  const expired=order.status==='pending'&&Date.now()-created.getTime()>86400000;
  const status=expired?'expired':order.status;
  const [statusTitle,statusDescription]=paymentLabels[status]||paymentLabels.pending;
  const voucher=(Array.isArray(order.items)?order.items:[]).find(item=>item.voucher_code);
  const voucherDiscount=Number(voucher?.discount_amount)||0;
  const paymentSection=status==='pending'
    ? `<section class="qr-card"><div class="section-label">PEMBAYARAN QRIS</div><h1>Scan untuk membayar</h1><p>Buka aplikasi bank atau e-wallet, lalu scan kode QR berikut.</p><div class="qr-frame"><img src="assets/qris.jpeg" alt="Kode QRIS pembayaran ProDigiStore"></div><div class="amount-box"><small>Total pembayaran</small><strong>${money(order.total)}</strong><button class="copy-btn" id="copyAmount">Salin nominal</button></div><p class="unique-note">Bayar sesuai nominal hingga 3 digit terakhir agar pesanan mudah dikenali.</p></section>`
    : `<section class="qr-card"><div class="section-label">STATUS PESANAN</div><div class="status-pill ${escape(status)}"><i></i>${escape(statusTitle)}</div><h1>${escape(statusTitle)}</h1><p>${escape(statusDescription)}</p></section>`;
  root.innerHTML=`${paymentSection}<aside class="order-summary"><div class="status-pill ${escape(status)}"><i></i>${escape(statusTitle)}</div><h2>Ringkasan Pesanan</h2><dl><div><dt>Invoice</dt><dd>${escape(order.invoice)} <button class="inline-copy" id="copyInvoice">Salin</button></dd></div><div><dt>Produk</dt><dd>${window.orderItemsHTML(order)}</dd></div><div><dt>Nama</dt><dd>${escape(order.customer)}</dd></div>${voucher?`<div><dt>Subtotal</dt><dd>${money(Number(order.base_price)+voucherDiscount)}</dd></div><div><dt>Voucher ${escape(voucher.voucher_code)} (−${escape(voucher.discount_percent)}%)</dt><dd>− ${money(voucherDiscount)}</dd></div><div><dt>Harga setelah diskon</dt><dd>${money(order.base_price)}</dd></div>`:`<div><dt>Harga produk</dt><dd>${money(order.base_price)}</dd></div>`}<div><dt>Kode unik</dt><dd>+ ${String(order.unique_code).padStart(3,'0')}</dd></div><div class="summary-total"><dt>Total</dt><dd>${money(order.total)}</dd></div></dl>${status==='pending'?`<div class="deadline"><small>Selesaikan sebelum</small><b>${expiry.toLocaleString('id-ID',{dateStyle:'long',timeStyle:'short'})} WIB</b></div>`:''}<a class="btn btn-dark full-btn" href="status.html?invoice=${encodeURIComponent(order.invoice)}">Cek Status Pembayaran</a><a class="back-link" href="index.html">← Kembali ke toko</a></aside>`;
  const copyAmount=document.querySelector('#copyAmount');
  if(copyAmount)copyAmount.onclick=()=>copy(String(order.total),'Nominal berhasil disalin');
  document.querySelector('#copyInvoice').onclick=()=>copy(order.invoice,'Invoice berhasil disalin');
};
if(!invoice)renderMissing('Invoice tidak tersedia');else window.getOrderByInvoice(invoice).then(renderOrder).catch(error=>renderMissing(error.message));
