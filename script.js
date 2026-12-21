const rupiah=value=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(value);
const priceNumber=value=>Number(String(value).replace(/\D/g,''));
const categoryIcons={'AI & Chatbot':'✦','Streaming':'▶','VPN & Keamanan':'⌾','Akun & Email':'@','Sosial Media':'♡','Developer & Cloud':'⌘','Desain & Kreatif':'◇','Produktivitas':'✓','Lisensi & Kredit':'▣','Pendidikan':'⌂'};
let categories=Object.keys(categoryIcons);
let categoryData=categories.map(name=>[name,products.filter(p=>p.cat===name).length,categoryIcons[name]]);
const appLogo=p=>`<div class="app-icon"><img src="${p.logo||'assets/logos/default.svg'}" alt="Logo ${p.name}" onerror="this.onerror=null;this.src='assets/logos/default.svg'"></div>`;
// Kolom F (Terjual): angka bulat >= 0. Kosong atau tidak valid disembunyikan.
const soldNumber=value=>{
  if(value===null||value===undefined||String(value).trim()==='')return null;
  const number=Number(value);
  return Number.isSafeInteger(number)&&number>=0?number:null;
};
const soldLabel=p=>{const count=soldNumber(p.sold);return count===null?'':count.toLocaleString('id-ID')+' terjual'};
const card=p=>`<article class="product-card ${p.stock===0?'sold-out':''}">${appLogo(p)}<h3>${p.name}</h3><div class="product-inventory"><div class="inventory-counts"><span>Stok ${p.stock===0?"habis":p.stock.toLocaleString("id-ID")}</span>${soldLabel(p)?`<span class="inventory-sold">${soldLabel(p)}</span>`:""}</div><span class="availability ${p.stock===0?"is-empty":"is-available"}"><i class="availability-dot" aria-hidden="true"></i>${p.stock===0?"Tidak tersedia":"Tersedia"}</span></div><div class="platforms">${p.platforms.map(x=>`<span>${x}</span>`).join('')}</div><div class="buy-row"><strong>${p.price}</strong><button class="buy-btn" data-id="${p.id}" aria-label="${p.stock===0?'Stok habis':'Beli Sekarang'} ${p.name}" ${p.stock===0?'disabled':''}>${p.stock===0?'Stok habis':'Beli Sekarang'}</button></div></article>`;
const renderProducts=(category='Semua')=>{const list=products.filter(p=>category==='Semua'||p.cat===category).sort((a,b)=>a.name.localeCompare(b.name,'id',{sensitivity:'base',numeric:true}));document.querySelector('#featuredGrid').innerHTML=list.map(card).join('')};
const showcaseIds=['googleaiultra12b','geminipro18b','gptplus1b','ccpro12b','claudepro1bpriv'];
const renderStoreViews=()=>{categoryData=categories.map(name=>[name,products.filter(p=>p.cat===name).length,categoryIcons[name]||'▣']);document.querySelector('#miniProducts').innerHTML=showcaseIds.map(id=>products.find(p=>p.id===id)).filter(Boolean).map(p=>`<button type="button" class="mini-product" data-id="${p.id}" aria-label="Beli ${p.name}">${appLogo(p)}<span><b>${p.name}</b><small>${p.cat}${soldLabel(p)?" · "+soldLabel(p):""}</small></span><strong>${p.price}</strong></button>`).join('');document.querySelector('#categories').innerHTML=categoryData.map(([name,count,icon])=>`<button class="category" data-category="${name}"><span class="category-icon">${icon}</span><span><b>${name}</b><small>${count} aplikasi</small></span></button>`).join('');renderProducts()};
renderStoreViews();
const sheetProducts=table=>{
  const headers=table.cols.map(c=>String(c.label||'').trim().toLowerCase());
  const find=(...names)=>headers.findIndex(h=>names.includes(h));
  const fields={id:find('id'),name:find('nama aplikasi','nama'),stock:find('stok'),price:find('harga (rp)','harga'),cat:find('kategori'),sold:find('terjual')};
  if(['id','name','stock','price','cat'].some(k=>fields[k]<0))throw new Error('Judul kolom sheet tidak lengkap');
  const numeric=v=>v===null||v===undefined||String(v).trim()===''?NaN:Number(v);
  return table.rows.map(row=>{
    const value=k=>row.c?.[fields[k]]?.v;
    return {id:value('id'),name:value('name'),stock:numeric(value('stock')),price:numeric(value('price')),cat:value('cat'),sold:soldNumber(value('sold'))};
  });
};
const loadProductsFromSheet=async()=>{try{const url='https://docs.google.com/spreadsheets/d/1dyW3QKEym3DSIzpJR0ESSyY8IGfdHBktggS8aUJezkc/gviz/tq?tqx=out:json&gid=0';const response=await fetch(url,{cache:'no-store'});if(!response.ok)throw new Error('Sheet tidak bisa dibaca');const raw=await response.text();const payload=JSON.parse(raw.slice(raw.indexOf('{'),raw.lastIndexOf(')')));if(payload.status!=='ok')throw new Error('Format sheet tidak valid');const previous=new Map(products.map(p=>[p.id,p]));const next=sheetProducts(payload.table).filter(p=>p.id&&p.name&&p.cat&&Number.isFinite(p.stock)&&Number.isFinite(p.price)).map(p=>{const old=previous.get(p.id)||{};return {...old,...p,price:rupiah(p.price),rating:old.rating||'4.7',platforms:old.platforms||['Web'],icon:old.icon||categoryIcons[p.cat]||'▣',color:old.color||'#555',featured:old.featured||false,logo:old.logo||'assets/logos/default.svg'}});if(!next.length)throw new Error('Sheet tidak memiliki produk valid');products.splice(0,products.length,...next);categories=[...new Set([...Object.keys(categoryIcons),...next.map(p=>p.cat)])];renderStoreViews()}catch(error){console.warn('Data sheet belum termuat; memakai data lokal.',error)}};
loadProductsFromSheet();
const modal=document.querySelector('#checkoutModal');
const openCheckout=(id,name)=>{const product=products.find(p=>p.id===id)||(name&&products.find(p=>p.name===name));if(!product||product.stock===0)return;document.querySelector('#productName').value=product.name;document.querySelector('#productPrice').value=priceNumber(product.price);document.querySelector('#productDisplay').value=`${product.name} — ${product.price}`;modal.classList.add('open');modal.setAttribute('aria-hidden','false');document.body.classList.add('modal-open');setTimeout(()=>document.querySelector('#checkoutForm [name="customer"]').focus(),100)};
const closeCheckout=()=>{modal.classList.remove('open');modal.setAttribute('aria-hidden','true');document.body.classList.remove('modal-open')};
document.addEventListener('click',e=>{const buy=e.target.closest('.buy-btn,.promo-buy,.mini-product');if(buy)openCheckout(buy.dataset.id,buy.dataset.name);if(e.target.closest('[data-close-modal]'))closeCheckout();const category=e.target.closest('[data-category]');if(category){renderProducts(category.dataset.category);document.querySelector('#pilihan').scrollIntoView({behavior:'smooth'})}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeCheckout()});
document.querySelector('#checkoutForm').addEventListener('submit',async e=>{e.preventDefault();const form=e.currentTarget;const submit=form.querySelector('[type="submit"]');const original=submit.innerHTML;submit.disabled=true;submit.textContent='Menyimpan pesanan…';try{const data=new FormData(form);const unique=Math.floor(Math.random()*999)+1;const invoice=`PDS-${crypto.randomUUID().replaceAll('-','').toUpperCase()}`;const order={invoice,product:String(data.get('product')),base_price:Number(data.get('price')),unique_code:unique,customer:String(data.get('customer')).trim(),whatsapp:String(data.get('whatsapp')).trim(),email:String(data.get('email')).trim(),note:String(data.get('note')).trim(),status:'pending'};await window.insertOrder(order);location.href=`payment.html?invoice=${encodeURIComponent(invoice)}`}catch(error){window.alert(error.message||'Pesanan gagal disimpan. Coba lagi.');submit.disabled=false;submit.innerHTML=original}});
document.querySelector('#menuToggle').addEventListener('click',e=>{const nav=document.querySelector('.desktop-nav');nav.classList.toggle('open');e.currentTarget.setAttribute('aria-expanded',nav.classList.contains('open'))});
