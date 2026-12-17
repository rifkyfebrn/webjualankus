const bundleModal=document.querySelector('#bundleCheckout');
const bundleForm=document.querySelector('#bundleCheckoutForm');
const bundlePrice=189000;
const bundleName='Paket Kreator — Google AI Pro 18 Bulan + ChatGPT Plus 1 Bulan + Canva Pro Member 12 Bulan + CapCut Pro 12 Bulan';

const openBundle=()=>{
  bundleModal.classList.add('open');
  bundleModal.setAttribute('aria-hidden','false');
  document.body.classList.add('modal-open');
  setTimeout(()=>bundleForm.querySelector('[name="customer"]').focus(),100);
};

const closeBundle=()=>{
  bundleModal.classList.remove('open');
  bundleModal.setAttribute('aria-hidden','true');
  document.body.classList.remove('modal-open');
};

document.addEventListener('click',event=>{
  if(event.target.closest('[data-open-bundle]'))openBundle();
  if(event.target.closest('[data-close-bundle]'))closeBundle();
});

document.addEventListener('keydown',event=>{
  if(event.key==='Escape')closeBundle();
});

bundleForm.addEventListener('submit',async event=>{
  event.preventDefault();
  const submit=bundleForm.querySelector('[type="submit"]');
  const original=submit.innerHTML;
  submit.disabled=true;
  submit.textContent='Menyimpan pesanan…';
  try{
    const data=new FormData(bundleForm);
    const invoice=`PDS-${crypto.randomUUID().replaceAll('-','').toUpperCase()}`;
    const order={
      invoice,
      product:bundleName,
      base_price:bundlePrice,
      unique_code:Math.floor(Math.random()*999)+1,
      customer:String(data.get('customer')).trim(),
      whatsapp:String(data.get('whatsapp')).trim(),
      email:String(data.get('email')).trim(),
      note:String(data.get('note')).trim(),
      status:'pending'
    };
    await window.insertOrder(order);
    location.href=`/payment.html?invoice=${encodeURIComponent(invoice)}`;
  }catch(error){
    window.alert(error.message||'Pesanan gagal disimpan. Coba lagi.');
    submit.disabled=false;
    submit.innerHTML=original;
  }
});
