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
  dialog.innerHTML = '<div class="cart-heading"><h2 id="cartTitle">Keranjang kamu</h2><button type="button" data-cart-close aria-label="Tutup keranjang">×</button></div><div id="cartItems"></div><p id="cartNotice" role="status"></p><div class="cart-total"><span>Subtotal</span><strong id="cartTotal"></strong></div><p class="cart-hint">Kode unik pembayaran ditambahkan satu kali saat checkout.</p><button type="button" class="btn btn-primary full-btn" id="cartCheckout">Lanjut checkout</button><button type="button" class="cart-continue" data-cart-close>Lanjut belanja</button>';
  document.body.append(dialog);
  const trigger = document.createElement('button');
  trigger.className = 'cart-trigger'; trigger.type = 'button';
  document.querySelector('.header-actions').prepend(trigger);
  const save = () => { try { localStorage.setItem(key, JSON.stringify(cart)); } catch {} };
  const lines = () => cart.map(x => {
    const p = products.find(p => p.id === x.id);
    return { ...x, product: p, price: p ? priceNumber(p.price) : 0, valid: !!p && x.quantity <= p.stock && p.stock > 0 };
  });
  const render = () => {
    const rows = lines();
    trigger.textContent = `Keranjang (${cart.reduce((n,x) => n + x.quantity, 0)})`;
    document.querySelector('#cartItems').innerHTML = rows.length ? rows.map(x => `<article class="cart-item"><div><b>${escape(x.product?.name || 'Produk tidak tersedia')}</b><small>${x.product ? rupiah(x.price) + ' / item' : ''}</small>${x.valid ? '' : '<small class="cart-warning">Stok berubah. Kurangi jumlah atau hapus produk.</small>'}</div><div class="cart-item-actions"><div class="cart-quantity"><button type="button" data-cart-id="${escape(x.id)}" data-cart-delta="-1" aria-label="Kurangi jumlah ${escape(x.product?.name || '')}">−</button><span>${x.quantity}</span><button type="button" data-cart-id="${escape(x.id)}" data-cart-delta="1" aria-label="Tambah jumlah ${escape(x.product?.name || '')}" ${!x.product || x.quantity >= x.product.stock ? 'disabled' : ''}>+</button></div><strong>${rupiah(x.price * x.quantity)}</strong><button type="button" class="cart-remove" data-cart-remove="${escape(x.id)}">Hapus</button></div></article>`).join('') : '<p class="cart-empty">Keranjang masih kosong. Tambahkan aplikasi pilihanmu dulu.</p>';
    document.querySelector('#cartTotal').textContent = rupiah(rows.reduce((n,x) => n + x.price * x.quantity, 0));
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
    const summary = document.createElement('div'); summary.id = 'cartCheckoutSummary';
    summary.innerHTML = rows.map(x => `<p>${escape(x.product.name)} × ${x.quantity}<strong>${rupiah(x.price*x.quantity)}</strong></p>`).join('') + `<p><b>Subtotal</b><strong>${rupiah(rows.reduce((n,x)=>n+x.price*x.quantity,0))}</strong></p>`;
    document.querySelector('#checkoutForm').prepend(summary);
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
      const total=rows.reduce((n,x)=>n+x.price*x.quantity,0); if(!Number.isSafeInteger(total)||total<=0) throw Error('Subtotal tidak valid.');
      const invoice=`PDS-${crypto.randomUUID().replaceAll('-','').toUpperCase()}`;
      await window.insertOrder({invoice,product:`Keranjang · ${items.reduce((n,x)=>n+x.quantity,0)} item (${items.length} produk)`,items,base_price:total,unique_code:Math.floor(Math.random()*999)+1,customer:String(data.get('customer')).trim(),whatsapp:String(data.get('whatsapp')).trim(),email:String(data.get('email')).trim(),note:String(data.get('note')).trim(),status:'pending'});
      cart=[]; save(); location.href=`payment.html?invoice=${encodeURIComponent(invoice)}`;
    } catch(error) { window.alert(error.message || 'Pesanan gagal disimpan. Coba lagi.'); }
    finally {busy=false;button.disabled=false;button.innerHTML=previous;}
  },true);
  document.addEventListener('catalog-updated',render);
  render();
})();
