
(function(){
  'use strict';
  const $ = (sel, all=false) => all ? document.querySelectorAll(sel) : document.querySelector(sel);
  const fmt = (n) => new Intl.NumberFormat('ar-LB', { maximumFractionDigits: 0 }).format(n);
  const conf = window.CONFIG;

  // Branding
  $('#brand').textContent = conf.storeName;
  $('#brand2').textContent = conf.storeName;
  $('#tagline').textContent = conf.tagline;
  $('#year').textContent = new Date().getFullYear();
  $('#contactBtn').addEventListener('click', () => openWhatsApp("مرحبا، أريد الاستفسار عن الكتالوج."));

  // Access Gate (optional)
  const gate = $('#gate');
  const unlocked = localStorage.getItem('access_granted') === '1';
  const urlParams = new URLSearchParams(location.search);
  const codeFromUrl = urlParams.get('code');
  if (conf.requireAccessCode) {
    if (unlocked || codeFromUrl === conf.accessCode) {
      localStorage.setItem('access_granted','1');
      gate.classList.remove('show');
    } else {
      gate.classList.add('show');
      $('#unlockBtn').onclick = () => {
        const value = $('#accessCodeInput').value.trim();
        if (value === conf.accessCode) {
          localStorage.setItem('access_granted','1');
          gate.classList.remove('show');
        } else alert('الكود غير صحيح. تواصل معي على واتساب للحصول عليه.');
      };
      $('#gateWhatsApp').onclick = (e)=>{ e.preventDefault(); openWhatsApp('مرحبا، أريد كود دخول الكتالوج'); };
    }
  }

  // Data
  let PRODUCTS = [];
  fetch('products.json').then(r=>r.json()).then(data=>{
    PRODUCTS = data.products || [];
    initUI();
  });

  // UI
  function initUI() {
    // Category options
    const cats = ['الكل', ...new Set(PRODUCTS.map(p=>p.category))];
    const catSel = $('#category');
    cats.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c; opt.textContent = c;
      catSel.appendChild(opt);
    });
    catSel.value = 'الكل';

    // Events
    $('#search').addEventListener('input', render);
    $('#category').addEventListener('change', render);
    $('#sort').addEventListener('change', render);
    $('#openCartBtn').addEventListener('click', ()=>$('#drawer').classList.add('open'));
    $('#closeCartBtn').addEventListener('click', ()=>$('#drawer').classList.remove('open'));
    $('#clearCartBtn').addEventListener('click', ()=>{ cart = {}; saveCart(); renderCart(); });
    $('#checkoutBtn').addEventListener('click', checkoutWA);
    render();
    renderCart();
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('service-worker.js');
  }

  function render() {
    const q = $('#search').value.trim().toLowerCase();
    const cat = $('#category').value;
    const sort = $('#sort').value;

    let list = PRODUCTS.filter(p => (cat==='الكل' || p.category===cat) &&
      ((p.title || '').toLowerCase().includes(q) || (p.desc||'').toLowerCase().includes(q)));

    if (sort==='price-asc') list.sort((a,b)=>a.price-b.price);
    else if (sort==='price-desc') list.sort((a,b)=>b.price-a.price);
    else list.sort((a,b)=>(b.added_at||0)-(a.added_at||0));

    $('#stats').textContent = `عدد المنتجات: ${list.length}`;

    const grid = $('#grid');
    grid.innerHTML='';
    list.forEach(p => grid.appendChild(card(p)));
  }

  function card(p) {
    const el = document.createElement('div');
    el.className = 'card';
    const img = document.createElement('img');
    img.loading = 'lazy';
    img.src = p.image || 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMjAwIiBoZWlnaHQ9IjgwMCIgdmlld0JveD0iMCAwIDEyMDAgODAwIj4KICA8ZGVmcz4KICAgIDxsaW5lYXJHcmFkaWVudCBpZD0iZyIgeDE9IjAiIHkxPSIwIiB4Mj0iMSIgeTI9IjEiPgogICAgICA8c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiNjOWQ2ZmYiLz4KICAgICAgPHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjZTJlMmUyIi8+CiAgICA8L2xpbmVhckdyYWRpZW50PgogIDwvZGVmcz4KICA8cmVjdCB3aWR0aD0iMTIwMCIgaGVpZ2h0PSI4MDAiIGZpbGw9InVybCgjZykiLz4KICA8ZyBmaWxsPSIjMzMzIiBmb250LWZhbWlseT0iQXJpYWwsIEhlbHZldGljYSwgc2Fucy1zZXJpZiI+CiAgICA8dGV4dCB4PSI1MCUiIHk9IjUwJSIgZG9taW5hbnQtYmFzZWxpbmU9Im1pZGRsZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1zaXplPSI2NCI+2LXZiNix2Kkg2KfZhNmF2YbYqtisPC90ZXh0PgogIDwvZz4KPC9zdmc+';
    img.alt = p.title;
    const content = document.createElement('div');
    content.className = 'content';

    const t = document.createElement('div'); t.className='title'; t.textContent = p.title;
    const row1 = document.createElement('div'); row1.className = 'row';
    const catPill = document.createElement('div'); catPill.className = 'pill'; catPill.textContent = p.category;
    const price = document.createElement('div'); price.className = 'price';
    price.textContent = currency(p.price);
    row1.append(catPill, document.createElement('div'), price); row1.children[1].className='space';

    const d = document.createElement('div'); d.className='hint'; d.textContent = p.desc || '';

    const row2 = document.createElement('div'); row2.className='row';
    const addBtn = document.createElement('button'); addBtn.className='btn'; addBtn.textContent='أضف للسلة';
    addBtn.onclick = () => addToCart(p.id);
    const chatBtn = document.createElement('button'); chatBtn.className='btn light'; chatBtn.textContent='اسأل عن المنتج';
    chatBtn.onclick = () => openWhatsApp(`مرحبا، أريد الاستفسار عن المنتج: ${p.sku} - ${p.title}`);
    row2.append(addBtn, chatBtn);

    content.append(t, row1, d, row2);
    el.append(img, content);
    return el;
  }

  function currency(val) {
    if (conf.currency === 'LBP') return fmt(val) + ' ل.ل';
    return '$' + fmt(val);
  }

  // Cart
  let cart = loadCart();
  function loadCart() { try { return JSON.parse(localStorage.getItem('cart')||'{}'); } catch(e) { return {}; } }
  function saveCart() { localStorage.setItem('cart', JSON.stringify(cart)); updateCount(); }
  function updateCount() { $('#cartCount').textContent = Object.values(cart).reduce((a,b)=>a+b,0); }
  function addToCart(id) { cart[id] = (cart[id]||0)+1; saveCart(); renderCart(); }
  function removeFromCart(id) { delete cart[id]; saveCart(); renderCart(); }
  function setQty(id, q) { if (q<=0) removeFromCart(id); else { cart[id]=q; saveCart(); renderCart(); } }

  function renderCart() {
    updateCount();
    const box = $('#cartItems');
    box.innerHTML='';
    let total = 0;
    Object.keys(cart).forEach(id => {
      const p = PRODUCTS.find(x=>x.id===id);
      if (!p) return;
      const q = cart[id];
      total += p.price * q;

      const line = document.createElement('div'); line.className='line';
      const title = document.createElement('div'); title.style.flex='1'; title.innerHTML = `<strong>${p.title}</strong><div class='hint'>SKU: ${p.sku}</div>`;
      const price = document.createElement('div'); price.textContent = currency(p.price * q);
      const qty = document.createElement('div'); qty.className='qty';
      const minus = document.createElement('button'); minus.textContent='-'; minus.onclick = ()=> setQty(id, q-1);
      const num = document.createElement('span'); num.textContent=q;
      const plus = document.createElement('button'); plus.textContent='+'; plus.onclick = ()=> setQty(id, q+1);
      const del = document.createElement('button'); del.textContent='🗑'; del.onclick = ()=> removeFromCart(id);
      qty.append(minus, num, plus);
      line.append(title, price, qty, del);
      box.append(line);
    });
    $('#cartTotal').textContent = currency(total);
  }

  function openWhatsApp(message) {
    const phone = conf.phoneNumberIntl;
    const txt = encodeURIComponent(message);
    const url = `https://wa.me/${phone}?text=${txt}`;
    window.open(url, '_blank');
  }

  function checkoutWA() {
    const items = Object.keys(cart).map(id => {
      const p = PRODUCTS.find(x=>x.id===id);
      const q = cart[id];
      return `- ${p.title} (SKU ${p.sku}) x ${q} = ${currency(p.price*q)}`;
    }).join('%0A');
    const totalText = `المجموع: ${$('#cartTotal').textContent}`;
    const header = `طلب جديد من ${conf.storeName} (%F0%9F%9A%9B)%0A`;
    const info = `المدينة: ${conf.city}%0Aملاحظة الشحن: ${encodeURIComponent(conf.shippingNote)}%0A`;
    const msg = `${header}المنتجات:%0A${items}%0A%0A${totalText}%0A%0A${info}`;
    openWhatsApp(decodeURIComponent(msg));
  }

})();
