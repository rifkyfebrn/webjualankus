(() => {
  const key = 'prodigistore-cart-v1';
  const escape = window.escapeHTML;
  let cart = [];
  try { const saved = JSON.parse(localStorage.getItem(key) || '[]'); if (Array.isArray(saved)) cart = saved.filter(x => typeof x.id === 'string' && Number.isSafeInteger(x.quantity) && x.quantity > 0); } catch {}
  cart = [...new Map(cart.map(x => [x.id, x])).values()];
  let cartCheckout = false, busy = false, checkoutQuote = "";
  const dialog = document.createElement('dialog');
  dialog.className = 'cart-dialog';
  dialog.setAttribute('aria-labelledby', 'cartTitle');
  dialog.innerHTML = '<div class="cart-heading"><h2 id="cartTitle">Keranjang kamu</h2><button type="button" data-cart-close aria-label="Tutup keranjang">×</button></div><div id="cartItems"></div><p id="cartNotice" role="status"></p><div class="cart-total"><span>Subtotal / setelah voucher</span><strong id="cartTotal"></strong></div><p id="cartDiscount"></p><p class="cart-hint">Kode unik pembayaran ditambahkan satu kali saat checkout.</p><button type="button" class="btn btn-primary full-btn" id="cartCheckout">Lanjut checkout</button><button type="button" class="cart-continue" data-cart-close>Lanjut belanja</button>';
  document.body.append(dialog);
  const trigger = document.createElement('button');
  trigger.className = 'cart-trigger'; trigger.type = 'button';
  document.querySelector('.header-actions').prepend(trigger);

  const voucherGid='1477180508';
  window.validateVoucher=async (raw, subtotal=0)=>{
    const code=String(raw||'').trim().toUpperCase();
    const match=code==='NEWYEAR2027'?['NEWYEAR2027','NEWYEAR','27']:code.match(/^([A-Z]+)(100|[1-9]?[0-9])$/);
    if(!match||Number(match[2])<1)throw Error('Format kode harus kata dan persen, contohnya HEMAT35.');
    const url='https://docs.google.com/spreadsheets/d/1dyW3QKEym3DSIzpJR0ESSyY8IGfdHBktggS8aUJezkc/gviz/tq?tqx=out:json&gid='+voucherGid;
    const response=await fetch(url,{cache:'no-store'});if(!response.ok)throw Error('Data voucher belum bisa dimuat.');
    const rawText=await response.text(), payload=JSON.parse(rawText.slice(rawText.indexOf('{'),rawText.lastIndexOf(')')));
    if(payload.status!=='ok')throw Error('Data voucher belum valid.');
    const headers=payload.table.cols.map(c=>String(c.label||'').trim().toLowerCase());
    const ci=headers.indexOf('kode'), di=headers.findIndex(h=>h.includes('tanggal')&&h.includes('expired')), mi=headers.findIndex(h=>h.includes('minimal')&&h.includes('order'));
    if(ci<0||di<0)throw Error('Kolom Voucher harus berisi Kode dan Tanggal Expired.');
    let entry=null;
    for(const row of payload.table.rows){const c=row.c||[], val=String(c[ci]?.v||'').trim().toUpperCase();if(val===code&&c[di]?.v){entry=c;break;}}
    if(!entry)throw Error('Kode voucher tidak ditemukan.');
    const rawDate=String(entry[di].v), d=rawDate.match(/^Date\((\d+),(\d+),(\d+)\)$/);
    let y,m,day;
    if(d){y=+d[1];m=+d[2]+1;day=+d[3];}
    else {const shown=String(entry[di].f||rawDate).match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);if(!shown)throw Error('Tanggal expired harus berupa tanggal yang valid.');day=+shown[1];m=+shown[2];y=+shown[3];}
    const jakartaToday=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    const expiry=y+'-'+String(m).padStart(2,'0')+'-'+String(day).padStart(2,'0');
    if(expiry<jakartaToday)throw Error('Voucher sudah kedaluwarsa.');
    const minimum=mi>=0?Number(String(entry[mi]?.v??entry[mi]?.f??'').replace(/[^0-9]/g,''))||0:0;
    if(Number(subtotal)<minimum)throw Error(`Minimal belanja voucher ini ${rupiah(minimum)}.`);
    return {code,percent:Number(match[2]),expires:expiry,minimum};
  };
  const voucherField=document.createElement('div');voucherField.className='voucher-field';
  voucherField.innerHTML='<label for="voucherInput">Kode voucher</label><div><input id="voucherInput" autocomplete="off" placeholder="Masukkan kode voucher"><button type="button" id="applyVoucher">Pakai</button></div><small id="voucherMessage" role="status"></small>';
  document.querySelector('#checkoutForm .checkout-submit').before(voucherField);
  let applied=null;
  window.currentVoucher=()=>applied;
  const updateCheckoutSummary=()=>{
    const summary=document.querySelector('#cartCheckoutSummary');
    if(!summary)return;
    const rows=lines(),subtotal=rows.reduce((n,x)=>n+x.price*x.quantity,0),voucher=applied;
    const discount=voucher?Math.floor(subtotal*voucher.percent/100):0;
    summary.innerHTML=rows.map(x=>`<p>${escape(x.product.name)} × ${x.quantity}<strong>${rupiah(x.price*x.quantity)}</strong></p>`).join('')+
      `<p><b>Subtotal</b><strong>${rupiah(subtotal)}</strong></p>`+
      (voucher?`<p><b>Voucher ${escape(voucher.code)} (−${voucher.percent}%)</b><strong>−${rupiah(discount)}</strong></p>`:'')+
      `<p><b>Total setelah diskon</b><strong>${rupiah(subtotal-discount)}</strong></p>`;
  };
  document.querySelector('#applyVoucher').onclick=async()=>{
    const input=document.querySelector('#voucherInput'), message=document.querySelector('#voucherMessage'),button=document.querySelector('#applyVoucher');
    button.disabled=true;message.textContent='Memeriksa voucher…';
    try{const subtotal=cartCheckout?lines().reduce((n,x)=>n+x.price*x.quantity,0):Number(new FormData(document.querySelector('#checkoutForm')).get('price'))||0;applied=await window.validateVoucher(input.value,subtotal);message.textContent='Voucher '+applied.code+' aktif.';updateCheckoutSummary();}catch(err){applied=null;message.textContent=err.message;updateCheckoutSummary();}finally{button.disabled=false;}
  };
  document.querySelector('#voucherInput').addEventListener('input',()=>{applied=null;document.querySelector('#voucherMessage').textContent='';updateCheckoutSummary();});

  const save = () => { try { localStorage.setItem(key, JSON.stringify(cart)); } catch {} };
  const lines = () => cart.map(x => {
    const p = products.find(p => p.id === x.id);
    return { ...x, product: p, price: p ? priceNumber(p.price) : 0, valid: !!p && x.quantity <= p.stock && p.stock > 0 };
  });
  const render = () => {
    const rows = lines();
    trigger.textContent = `Keranjang (${cart.reduce((n,x) => n + x.quantity, 0)})`;
    document.querySelector('#cartItems').innerHTML = rows.length ? rows.map(x => `<article class="cart-item"><div><b>${escape(x.product?.name || 'Produk tidak tersedia')}</b><small>${x.product ? rupiah(x.price) + ' / item' : ''}</small>${x.valid ? '' : '<small class="cart-warning">Stok berubah. Kurangi jumlah atau hapus produk.</small>'}</div><div class="cart-item-actions"><div class="cart-quantity"><button type="button" data-cart-id="${escape(x.id)}" data-cart-delta="-1" aria-label="Kurangi jumlah ${escape(x.product?.name || '')}">−</button><span>${x.quantity}</span><button type="button" data-cart-id="${escape(x.id)}" data-cart-delta="1" aria-label="Tambah jumlah ${escape(x.product?.name || '')}" ${!x.product || x.quantity >= x.product.stock ? 'disabled' : ''}>+</button></div><strong>${rupiah(x.price * x.quantity)}</strong><button type="button" class="cart-remove" data-cart-remove="${escape(x.id)}">Hapus</button></div></article>`).join('') : '<p class="cart-empty">Keranjang masih kosong. Tambahkan aplikasi pilihanmu dulu.</p>';
    const subtotal=rows.reduce((n,x)=>n+x.price*x.quantity,0),promo=window.currentVoucher?.(),discount=promo?Math.floor(subtotal*promo.percent/100):0;document.querySelector('#cartTotal').textContent=rupiah(subtotal-discount);document.querySelector('#cartDiscount').textContent=promo?'Voucher '+promo.code+' · −'+promo.percent+'% (−'+rupiah(discount)+')':'';
    document.querySelector('#cartCheckout').disabled = !rows.length || rows.some(x => !x.valid);
  };
  const show = () => { render(); if (!dialog.open) dialog.showModal(); };
  trigger.onclick = show;
  dialog.addEventListener('click', e => {
    if(e.target.closest('[data-cart-close]')) dialog.close();
    const remove = e.target.closest('[data-cart-remove]');
    const quantity = e.target.closest('[data-cart-delta]');
    if(remove) cart = cart.filter(x => x.id !== remove.dataset.cartRemove);
    if(quantity) {
      const item = cart.find(x => x.id === quantity.dataset.cartId), p = products.find(x => x.id === quantity.dataset.cartId);
      if(item && (Number(quantity.dataset.cartDelta) < 0 || (p && item.quantity < p.stock))) item.quantity += Number(quantity.dataset.cartDelta);
      cart = cart.filter(x => x.quantity > 0);
    }
    if(remove || quantity) { save(); render(); }
  });
  document.addEventListener('click', e => {
    const add = e.target.closest('[data-add-cart]');
    if(add) {
      const p = products.find(p => p.id === add.dataset.addCart);
      if(!p || p.stock <= 0) return;
      const item = cart.find(x => x.id === p.id);
      if(item && item.quantity >= p.stock) { show(); document.querySelector('#cartNotice').textContent = 'Jumlah sudah mencapai stok tersedia.'; return; }
      if(item) item.quantity++; else cart.push({id:p.id,quantity:1});
      save(); show(); document.querySelector('#cartNotice').textContent = 'Produk ditambahkan ke keranjang.';
    }
    if(e.target.closest('.buy-btn,.promo-buy,.mini-product')) {
      cartCheckout = false;
      document.querySelector('#cartCheckoutSummary')?.remove();
      document.querySelector('#productDisplay').closest('label').hidden = false;
    }
  }, true);
  document.querySelector('#cartCheckout').onclick = () => {
    const rows = lines(); if(!rows.length || rows.some(x => !x.valid)) return render();
    dialog.close(); openCheckout(rows[0].id); cartCheckout = true; checkoutQuote=JSON.stringify(rows.map(x=>[x.id,x.quantity,x.price,x.valid]));
    document.querySelector('#productDisplay').closest('label').hidden = true;
    document.querySelector('#cartCheckoutSummary')?.remove();
    const summary=document.createElement('div');summary.id='cartCheckoutSummary';
    document.querySelector('#checkoutForm').prepend(summary);updateCheckoutSummary();
  };
  document.querySelector('#checkoutForm').addEventListener('submit', async e => {
    if(!cartCheckout) return;
    e.preventDefault(); e.stopImmediatePropagation(); if(busy) return;
    const form=e.currentTarget, button=form.querySelector('[type="submit"]'), previous=button.innerHTML;
    busy=true; button.disabled=true; button.textContent='Menyimpan pesanan…';
    try {
      const before=checkoutQuote;
      if(!await loadProductsFromSheet()) throw Error('Harga dan stok belum bisa diperiksa. Coba lagi sebentar.');
      const rows=lines(); render();
      if(!rows.length || rows.some(x=>!x.valid)) throw Error('Stok keranjang berubah. Buka keranjang untuk menyesuaikan jumlah.');
      if(before!==JSON.stringify(rows.map(x=>[x.id,x.quantity,x.price,x.valid]))) throw Error('Harga produk berubah. Buka keranjang dan tinjau subtotal terbaru sebelum checkout.');
      const data=new FormData(form), items=rows.map(x=>({id:x.id,name:x.product.name,quantity:x.quantity,unit_price:x.price}));
      const subtotal=rows.reduce((n,x)=>n+x.price*x.quantity,0);let promo=window.currentVoucher();const input=document.querySelector('#voucherInput').value.trim();if(input){promo=await window.validateVoucher(input,subtotal);if(!window.currentVoucher()||window.currentVoucher().code!==promo.code)throw Error('Tekan Pakai untuk menerapkan voucher terlebih dahulu.');}const discount=promo?Math.floor(subtotal*promo.percent/100):0;const total=subtotal-discount;if(!Number.isSafeInteger(total)||total<=0) throw Error('Subtotal tidak valid.');
      const invoice=`PDS-${crypto.randomUUID().replaceAll('-','').toUpperCase()}`;if(promo&&items.length)Object.assign(items[0],{voucher_code:promo.code,discount_percent:promo.percent,discount_amount:discount});
      await window.insertOrder({invoice,product:`Keranjang · ${items.reduce((n,x)=>n+x.quantity,0)} item (${items.length} produk)${promo?' · '+promo.code+' (-'+promo.percent+'%)':''}`,items,base_price:total,unique_code:Math.floor(Math.random()*999)+1,customer:String(data.get('customer')).trim(),whatsapp:String(data.get('whatsapp')).trim(),email:String(data.get('email')).trim(),note:String(data.get('note')).trim(),status:'pending'});
      cart=[]; save(); location.href=`payment.html?invoice=${encodeURIComponent(invoice)}`;
    } catch(error) { window.alert(error.message || 'Pesanan gagal disimpan. Coba lagi.'); }
    finally {busy=false;button.disabled=false;button.innerHTML=previous;}
  },true);
  document.addEventListener('catalog-updated',render);
  render();
})();
