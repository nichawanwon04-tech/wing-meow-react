import { useEffect, useMemo, useRef, useState } from 'react';

const LINE_OA_URL = import.meta.env.VITE_LINE_OA_URL || '';
const LINE_OA_ID = import.meta.env.VITE_LINE_OA_ID || '@447lyzai';
const LIFF_ID = import.meta.env.VITE_LIFF_ID || '2013155559-IWrXvoJi';
const PROMPTPAY_QR_URL = import.meta.env.VITE_PROMPTPAY_QR_URL || '';
const SHIPPING_FEE = 40;

const PRODUCTS = [
  { id: 'mm001', sku: 'MM001', name: 'Cherry Milk', price: 120, image: '/assets/product1.jpg', categories: ['best', 'new'] },
  { id: 'mm002', sku: 'MM002', name: 'Berry Kiss', price: 70, oldPrice: 120, image: '/assets/product2.jpg', categories: ['festive', 'ready'] },
  { id: 'mm003', sku: 'MM003', name: 'Pearl Bow', price: 120, image: '/assets/product3.jpg', categories: ['best'] },
  { id: 'mm004', sku: 'MM004', name: 'Garden Bloom', price: 70, oldPrice: 120, image: '/assets/product4.jpg', categories: ['new'] },
  { id: 'mm005', sku: 'MM005', name: 'Rose Ribbon', price: 120, image: '/assets/product3.jpg', categories: ['best', 'new'] },
  { id: 'mm006', sku: 'MM006', name: 'Pastel Garden', price: 70, oldPrice: 120, image: '/assets/product1.jpg', categories: ['ready', 'new'] },
];

const CATEGORIES = [
  { id: 'best', title: 'Best Selling', image: '/assets/cat1.jpg' },
  { id: 'festive', title: 'Festive nails', image: '/assets/cat2.jpg' },
  { id: 'ready', title: 'Ready to ship', image: '/assets/cat3.jpg' },
  { id: 'new', title: 'New Arrivals', image: '/assets/cat4.jpg' },
  { id: 'all', title: 'All Products', image: '/assets/product2.jpg' },
];

const SHAPES = ['Short: Natural', 'Medium: Oval', 'Long: Almond', 'Custom'];
const SIZES = ['XS', 'S', 'M', 'L'];

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function money(value) {
  return Number(value || 0).toLocaleString('th-TH');
}

function Brand() {
  return <span className="brand-logo">Ding<br />Meow<small>NAILS</small></span>;
}

function Header({ onMenu, onSearch, secondary = false, title, onBack }) {
  return (
    <>
      {!secondary && <div className="announcement">✨📩✨ ใช้ระยะเวลาในการผลิตประมาณ 7–45 วัน <b>Made to Order ♡</b></div>}
      <header className={`top-header ${secondary ? 'secondary-header' : ''}`}>
        <button className="icon-button" aria-label={secondary ? 'ย้อนกลับ' : 'เปิดเมนู'} onClick={secondary ? onBack : onMenu}>
          {secondary ? <span className="back-arrow">‹</span> : <span className="hamb"><i /><i /><i /></span>}
        </button>
        {title ? <strong className="header-title">{title}</strong> : <a href="#home" aria-label="Wing Meow Nails"><Brand /></a>}
        <button className="icon-button search-button" aria-label="ค้นหา" onClick={onSearch}><span className="search-icon" /></button>
      </header>
    </>
  );
}

function ProductCard({ product, favorite, onFavorite, onOpen, removable = false }) {
  return (
    <article className="product-card">
      <button className="product-open" onClick={() => onOpen(product)} aria-label={`ดู ${product.name}`}>
        <span className="product-photo">
          <img src={product.image} alt={product.name} />
          {product.oldPrice && <span className="sale-badge">SALE</span>}
        </span>
        <span className="product-meta"><span className="sku">#{product.sku}</span> <span>{product.name}</span></span>
        <strong className="product-price"><span>฿{money(product.price)}</span>{product.oldPrice && <del>฿{money(product.oldPrice)}</del>}</strong>
      </button>
      <button className={`favorite-button ${favorite ? 'active' : ''} ${removable ? 'remove' : ''}`} aria-label={removable ? 'เอาออกจากรายการโปรด' : favorite ? 'นำออกจากรายการโปรด' : 'เพิ่มในรายการโปรด'} onClick={() => onFavorite(product.id)}>
        {removable ? '×' : favorite ? '♥' : '♡'}
      </button>
    </article>
  );
}

function BottomNav({ active, cartCount, favoriteCount, onNavigate }) {
  const items = [
    ['home', '⌂', 'หน้าหลัก'], ['favorites', '♡', 'รายการโปรด'], ['cart', '🛒', 'ตะกร้าสินค้า'], ['reviews', '♙', 'รีวิว & สะสมแต้ม'], ['account', '♙', 'บัญชีของฉัน'],
  ];
  return (
    <nav className="bottom-nav" aria-label="เมนูหลัก">
      {items.map(([id, icon, label]) => (
        <button key={id} className={`nav-item ${active === id ? 'active' : ''}`} onClick={() => onNavigate(id)}>
          <span className="nav-glyph">{icon}</span><span>{label}</span>
          {id === 'cart' && cartCount > 0 && <i className="nav-count">{cartCount}</i>}
          {id === 'favorites' && favoriteCount > 0 && <i className="nav-count">{favoriteCount}</i>}
        </button>
      ))}
    </nav>
  );
}

function CategoryRail({ selected, onSelect }) {
  const railRef = useRef(null);
  const dragRef = useRef(null);
  const didDrag = useRef(false);

  function onPointerDown(event) {
    if (event.pointerType !== 'mouse') return;
    const rail = railRef.current;
    dragRef.current = { x: event.clientX, left: rail.scrollLeft, lastX: event.clientX, lastTime: performance.now(), velocity: 0 };
    didDrag.current = false;
    rail.classList.add('dragging');
  }

  function onPointerMove(event) {
    if (!dragRef.current) return;
    const rail = railRef.current;
    const now = performance.now();
    const dx = event.clientX - dragRef.current.lastX;
    const dt = Math.max(1, now - dragRef.current.lastTime);
    if (Math.abs(event.clientX - dragRef.current.x) > 12 && !didDrag.current) {
      didDrag.current = true;
      try { rail.setPointerCapture(event.pointerId); } catch { /* pointer capture is optional */ }
    }
    rail.scrollLeft = dragRef.current.left - (event.clientX - dragRef.current.x);
    dragRef.current.velocity = dx / dt;
    dragRef.current.lastX = event.clientX;
    dragRef.current.lastTime = now;
  }

  function onPointerUp() {
    const rail = railRef.current;
    if (dragRef.current && didDrag.current) {
      const momentum = Math.max(-850, Math.min(850, -dragRef.current.velocity * 360));
      rail.classList.remove('dragging');
      rail.scrollBy({ left: momentum, behavior: 'smooth' });
      window.setTimeout(() => { didDrag.current = false; }, 120);
    } else {
      rail.classList.remove('dragging');
    }
    dragRef.current = null;
  }

  return (
    <div className="category-rail" ref={railRef} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onClickCapture={event => { if (didDrag.current) { event.preventDefault(); event.stopPropagation(); didDrag.current = false; } }}>
      {CATEGORIES.map(category => (
        <button key={category.id} className={`category-card ${selected === category.id ? 'selected' : ''}`} onClick={() => onSelect(category.id)}>
          <img src={category.image} alt="" draggable="false" />
          <span>{category.title} <b>→</b></span>
        </button>
      ))}
    </div>
  );
}

export default function App() {
  const [page, setPage] = useState('home');
  const [returnPage, setReturnPage] = useState('home');
  const [selectedProduct, setSelectedProduct] = useState(PRODUCTS[0]);
  const [category, setCategory] = useState('all');
  const [favorites, setFavorites] = useState(() => readStorage('wm-favorites', []));
  const [cart, setCart] = useState(() => readStorage('wm-cart', []));
  const [coupon, setCoupon] = useState(() => localStorage.getItem('wm-coupon') || '');
  const [couponInput, setCouponInput] = useState(() => localStorage.getItem('wm-coupon') || '');
  const [couponMessage, setCouponMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [shape, setShape] = useState(SHAPES[0]);
  const [size, setSize] = useState('S');
  const [quantity, setQuantity] = useState(1);
  const [galleryImage, setGalleryImage] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [buyer, setBuyer] = useState({ name: '', phone: '', address: '' });
  const [payment, setPayment] = useState('transfer');
  const [liffReady, setLiffReady] = useState(false);
  const [liffError, setLiffError] = useState('');
  const [orderSentViaLiff, setOrderSentViaLiff] = useState(false);
  const [currentOrder, setCurrentOrder] = useState(() => readStorage('wm-last-order', null));
  const [orderBusy, setOrderBusy] = useState(false);
  const [slipBusy, setSlipBusy] = useState(false);
  const [slipFile, setSlipFile] = useState(null);
  const [orderError, setOrderError] = useState('');
  const [orderStatus, setOrderStatus] = useState('');
  const liffClient = useRef(null);

  useEffect(() => localStorage.setItem('wm-favorites', JSON.stringify(favorites)), [favorites]);
  useEffect(() => localStorage.setItem('wm-cart', JSON.stringify(cart)), [cart]);
  useEffect(() => { if (LIFF_ID) { import('@line/liff').then(async ({ default: liff }) => { liffClient.current = liff; await liff.init({ liffId: LIFF_ID }); setLiffReady(true); }).catch(() => setLiffError('เชื่อมต่อ LINE ไม่สำเร็จ')); } }, []);
  useEffect(() => { if (!toast) return undefined; const timer = window.setTimeout(() => setToast(''), 1800); return () => window.clearTimeout(timer); }, [toast]);
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [page]);

  const activeNav = page === 'detail' ? returnPage : page;
  const filteredProducts = useMemo(() => {
    if (page === 'favorites') return PRODUCTS.filter(product => favorites.includes(product.id));
    if (page === 'search') {
      const query = searchQuery.trim().toLocaleLowerCase();
      if (!query) return [];
      return PRODUCTS.filter(product => product.name.toLocaleLowerCase().includes(query) || product.sku.toLocaleLowerCase().includes(query));
    }
    if (category === 'all') return PRODUCTS;
    return PRODUCTS.filter(product => product.categories.includes(category));
  }, [page, favorites, searchQuery, category]);

  const subtotal = cart.reduce((sum, item) => sum + (PRODUCTS.find(product => product.id === item.id)?.price || 0) * item.qty, 0);
  const shipping = cart.length ? SHIPPING_FEE : 0;
  const discount = coupon === 'MEOW10' ? Math.round(subtotal * 0.1) : coupon === 'NAIL50' ? Math.min(50, subtotal) : 0;
  const total = subtotal + shipping - discount;
  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  function showToast(message) { setToast(message); }
  function openDetail(product, from = page) {
    setReturnPage(from);
    setSelectedProduct(product);
    setGalleryImage(product.image);
    setShape(SHAPES[0]);
    setSize('S');
    setQuantity(1);
    setPage('detail');
  }
  function toggleFavorite(id) {
    setFavorites(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
    showToast(favorites.includes(id) ? 'นำออกจากรายการโปรดแล้ว' : 'เพิ่มในรายการโปรดแล้ว');
  }
  function addToCart() {
    const itemKey = `${selectedProduct.id}:${size}:${shape}`;
    setCart(current => {
      const found = current.find(item => item.key === itemKey);
      return found ? current.map(item => item.key === itemKey ? { ...item, qty: item.qty + quantity } : item) : [...current, { key: itemKey, id: selectedProduct.id, size, shape, qty: quantity }];
    });
    showToast('เพิ่มลงตะกร้าแล้ว');
  }
  function changeCart(index, amount) {
    setCart(current => current.map((item, i) => i === index ? { ...item, qty: Math.max(1, item.qty + amount) } : item));
  }
  function removeCart(index) { setCart(current => current.filter((_, i) => i !== index)); }
  function navigate(target) {
    if (target === 'home') { setCategory('all'); setMenuOpen(false); setPage('home'); return; }
    setMenuOpen(false);
    setPage(target);
  }
  function applyCoupon() {
    const code = couponInput.trim().toUpperCase();
    if (code && !['MEOW10', 'NAIL50'].includes(code)) { setCouponMessage('ไม่พบโค้ดนี้'); return; }
    setCoupon(code);
    localStorage.setItem('wm-coupon', code);
    setCouponInput(code);
    setCouponMessage(code ? `ใช้โค้ด ${code} แล้ว` : 'ยกเลิกโค้ดส่วนลดแล้ว');
  }
  async function submitOrder(event) {
    event.preventDefault();
    if (orderBusy) return;
    setOrderBusy(true);
    setOrderError('');
    const orderNumber = `WM-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${Date.now().toString().slice(-5)}`;
    const order = { orderNumber, buyer, payment, coupon: coupon || null, items: cart, subtotal, shipping, discount, total, createdAt: new Date().toISOString() };
    const orderLines = cart.map(item => {
      const product = PRODUCTS.find(candidate => candidate.id === item.id);
      return product ? `• [#${product.sku}] ${product.name} / ${item.shape} / ไซซ์ ${item.size} × ${item.qty} = ${money(product.price * item.qty)} บาท` : '';
    }).filter(Boolean);
    const orderMessage = [
      'สวัสดีค่ะ ขอแจ้งคำสั่งซื้อจากเว็บไซต์ Wing Meow Nails',
      `เลขที่คำสั่งซื้อ: ${orderNumber}`,
      `ชื่อ: ${buyer.name}`,
      `เบอร์โทร: ${buyer.phone}`,
      `ที่อยู่: ${buyer.address}`,
      '',
      'รายการสินค้า:',
      ...orderLines,
      '',
      `ยอดสินค้า: ${money(subtotal)} บาท`,
      `ค่าจัดส่ง: ${money(shipping)} บาท`,
      `ส่วนลด: ${money(discount)} บาท`,
      `ยอดรวม: ${money(total)} บาท`,
      `ชำระโดย: ${payment === 'transfer' ? 'โอนเงิน' : 'พร้อมเพย์'}`,
      coupon ? `โค้ดส่วนลด: ${coupon}` : '',
      '',
      'รบกวนตรวจสอบคำสั่งซื้อค่ะ',
    ].filter(Boolean).join('\n');
    let sentViaLiff = false;
    try {
      const liff = liffClient.current;
      if (liff?.isLoggedIn?.()) {
        const profile = await liff.getProfile();
        order.lineUserId = profile.userId;
      }
    } catch { /* LINE profile is optional for placing an order. */ }
    try {
      const saved = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create', order }),
      });
      const result = await saved.json();
      if (!saved.ok || !result.ok) throw new Error(result.error || 'บันทึกคำสั่งซื้อไม่สำเร็จ');
    } catch (error) {
      setOrderError(error.message || 'บันทึกคำสั่งซื้อไม่สำเร็จ กรุณาลองใหม่');
      setOrderBusy(false);
      return;
    }
    localStorage.setItem('wm-last-order-message', orderMessage);
    localStorage.setItem('wm-last-order', JSON.stringify(order));
    setCurrentOrder(order);
    setOrderStatus('รอชำระเงิน');
    try {
      const liff = liffClient.current;
      if (liffReady && liff?.isInClient() && typeof liff.sendMessages === 'function') {
        await liff.sendMessages([{ type: 'text', text: orderMessage }]);
        sentViaLiff = true;
      }
    } catch { /* The order is already recorded; LINE sending is optional. */ }
    setOrderSentViaLiff(sentViaLiff);
    setCart([]);
    setCoupon('');
    setCouponInput('');
    localStorage.removeItem('wm-coupon');
    setPage('success');
    setOrderBusy(false);
  }
  function openLine() {
    if (LINE_OA_URL) window.open(LINE_OA_URL, '_blank', 'noopener,noreferrer');
    else showToast('ตั้งค่า VITE_LINE_OA_URL ก่อนใช้งาน');
  }
  function openLastOrderInLine() {
    const orderMessage = localStorage.getItem('wm-last-order-message');
    if (!orderMessage) { showToast('ไม่พบข้อความคำสั่งซื้อ'); return; }
    const lineOrderUrl = `https://line.me/R/oaMessage/${encodeURIComponent(LINE_OA_ID)}/?${encodeURIComponent(orderMessage)}`;
    window.location.assign(lineOrderUrl);
  }
  async function copyLastOrderMessage() {
    const orderMessage = localStorage.getItem('wm-last-order-message');
    if (!orderMessage) { showToast('ไม่พบข้อความคำสั่งซื้อ'); return; }
    try {
      await navigator.clipboard.writeText(orderMessage);
      showToast('คัดลอกแล้ว เปิด LINE ค้นหา @447lyzai แล้ววางข้อความได้เลย');
    } catch {
      showToast('คัดลอกไม่ได้ กรุณาเปิดเว็บไซต์นี้บน HTTPS แล้วลองใหม่');
    }
  }
  async function uploadPaymentSlip() {
    if (!currentOrder || !slipFile || slipBusy) return;
    setSlipBusy(true);
    setOrderError('');
    try {
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(slipFile);
      });
      const response = await fetch('/api/orders', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'upload-slip', orderNumber: currentOrder.orderNumber, phone: currentOrder.buyer.phone, fileName: slipFile.name, mimeType: slipFile.type, base64 }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'ส่งสลิปไม่สำเร็จ');
      setOrderStatus(result.status);
      setSlipFile(null);
      showToast('ส่งสลิปให้ร้านตรวจสอบแล้ว');
    } catch (error) { setOrderError(error.message || 'ส่งสลิปไม่สำเร็จ กรุณาลองใหม่'); }
    finally { setSlipBusy(false); }
  }
  async function refreshOrderStatus() {
    if (!currentOrder) return;
    setOrderError('');
    try {
      const response = await fetch('/api/orders', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'status', orderNumber: currentOrder.orderNumber, phone: currentOrder.buyer.phone }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'ตรวจสอบสถานะไม่สำเร็จ');
      setCurrentOrder(result.order);
      localStorage.setItem('wm-last-order', JSON.stringify(result.order));
      setOrderStatus(result.order.status);
    } catch (error) { setOrderError(error.message || 'ตรวจสอบสถานะไม่สำเร็จ'); }
  }
  function startSearch() { setReturnPage(page === 'detail' ? returnPage : page); setSearchQuery(''); setPage('search'); }
  function startLineLogin() { if (!liffClient.current || !liffReady) { showToast('ตั้งค่า LIFF ID และเปิดเว็บผ่าน HTTPS ก่อน'); return; } if (!liffClient.current.isLoggedIn()) liffClient.current.login(); }

  return (
    <div className={`store-shell view-${page}`}>
      {page === 'home' && <Header onMenu={() => setMenuOpen(true)} onSearch={startSearch} />}
      {page === 'home' && <>
        <CategoryRail selected={category} onSelect={setCategory} />
        <div className="rail-pager">‹ &nbsp; 1/4 &nbsp; ›</div>
        <main className="home-products" id="products">
          <h1 className="section-title">♡ {CATEGORIES.find(item => item.id === category)?.title} ♡</h1>
          <ProductGrid products={filteredProducts} favorites={favorites} onFavorite={toggleFavorite} onOpen={openDetail} />
        </main>
      </>}

      {page === 'detail' && <ProductDetail product={selectedProduct} image={galleryImage} onImage={setGalleryImage} favorite={favorites.includes(selectedProduct.id)} onFavorite={() => toggleFavorite(selectedProduct.id)} shape={shape} setShape={setShape} size={size} setSize={setSize} quantity={quantity} setQuantity={setQuantity} onBack={() => setPage(returnPage)} onSearch={startSearch} onAdd={addToCart} />}

      {page === 'favorites' && <>
        <PageHeader title="♡ รายการโปรด" onBack={() => navigate('home')} onSearch={startSearch} />
        <ProductGrid products={filteredProducts} favorites={favorites} onFavorite={toggleFavorite} onOpen={product => openDetail(product, 'favorites')} removable />
        {!filteredProducts.length && <EmptyState icon="♡" text="ยังไม่มีสินค้าในรายการโปรด" />}
      </>}

      {page === 'cart' && <CartPage cart={cart} onBack={() => navigate('home')} onSearch={startSearch} onChange={changeCart} onRemove={removeCart} onCheckout={() => setPage('checkout')} subtotal={subtotal} shipping={shipping} />}
      {page === 'checkout' && <CheckoutPage cart={cart} buyer={buyer} setBuyer={setBuyer} payment={payment} setPayment={setPayment} coupon={coupon} couponInput={couponInput} setCouponInput={setCouponInput} couponMessage={couponMessage} onApplyCoupon={applyCoupon} subtotal={subtotal} shipping={shipping} discount={discount} total={total} onBack={() => setPage('cart')} onSubmit={submitOrder} busy={orderBusy} error={orderError} />}
      {page === 'search' && <SearchPage query={searchQuery} setQuery={setSearchQuery} products={filteredProducts} favorites={favorites} onFavorite={toggleFavorite} onOpen={product => openDetail(product, 'search')} onBack={() => setPage(returnPage === 'search' ? 'home' : returnPage)} />}
      {page === 'reviews' && <SimplePage title="รีวิว & สะสมแต้ม" onBack={() => navigate('home')} text="เร็ว ๆ นี้" />}
      {page === 'account' && <SimplePage title="บัญชีของฉัน" onBack={() => navigate('home')} text={liffReady ? 'เชื่อมต่อ LINE แล้ว' : liffError || (LIFF_ID ? 'เข้าสู่ระบบผ่าน LINE' : 'ตั้งค่า LIFF ID แล้วเปิดเว็บผ่าน HTTPS เพื่อใช้งาน LINE Login')} actionLabel={LIFF_ID ? 'เข้าสู่ระบบด้วย LINE' : ''} onAction={startLineLogin} />}
      {page === 'success' && <OrderSuccessPage order={currentOrder} status={orderStatus || currentOrder?.status || 'รอชำระเงิน'} qrUrl={PROMPTPAY_QR_URL} slipFile={slipFile} setSlipFile={setSlipFile} onUploadSlip={uploadPaymentSlip} onRefresh={refreshOrderStatus} busy={slipBusy} error={orderError} sentViaLiff={orderSentViaLiff} onBack={() => navigate('home')} />}

      <div className="bottom-spacer" />
      <BottomNav active={activeNav} cartCount={cartCount} favoriteCount={favorites.length} onNavigate={navigate} />
      {menuOpen && <div className="drawer-backdrop" onClick={() => setMenuOpen(false)}><aside className="drawer" onClick={event => event.stopPropagation()}><div className="drawer-heading"><Brand /><button onClick={() => setMenuOpen(false)}>×</button></div>{CATEGORIES.map(item => <button key={item.id} onClick={() => { setCategory(item.id); setPage('home'); setMenuOpen(false); }}>{item.title}</button>)}<button onClick={openLine}>สอบถาม / สั่งซื้อผ่าน LINE OA ↗</button></aside></div>}
      {toast && <div className="toast" role="status">{toast}</div>}
      {LINE_OA_URL && <a className="line-float" href={LINE_OA_URL} target="_blank" rel="noreferrer" aria-label="เพิ่มเพื่อน LINE OA">LINE</a>}
    </div>
  );
}

function ProductGrid({ products, favorites, onFavorite, onOpen, removable = false }) {
  return <div className="products-grid">{products.map(product => <ProductCard key={product.id} product={product} favorite={favorites.includes(product.id)} onFavorite={onFavorite} onOpen={onOpen} removable={removable} />)}</div>;
}

function PageHeader({ title, onBack, onSearch }) {
  return <header className="flow-header"><button onClick={onBack} aria-label="ย้อนกลับ">‹</button><strong>{title}</strong><button onClick={onSearch} aria-label="ค้นหา">⌕</button></header>;
}

function ProductDetail({ product, image, onImage, favorite, onFavorite, shape, setShape, size, setSize, quantity, setQuantity, onBack, onSearch, onAdd }) {
  const gallery = [product.image, '/assets/product2.jpg', '/assets/product3.jpg', '/assets/product4.jpg'];
  return (
    <section className="detail-page">
      <PageHeader title={<Brand />} onBack={onBack} onSearch={onSearch} />
      <div className="detail-content">
        <div className="detail-media">
        <div className="detail-hero"><img src={image || product.image} alt={product.name} /><span>1/4</span>{product.oldPrice && <b className="sale-badge">SALE</b>}</div>
        <div className="detail-gallery">{gallery.map((src, i) => <button key={`${src}-${i}`} className={image === src ? 'chosen' : ''} onClick={() => onImage(src)}><img src={src} alt={`${product.name} ภาพที่ ${i + 1}`} />{i === 1 && <span>SALE</span>}</button>)}</div>
        </div>
        <div className="detail-info">
        <div className="detail-name"><span className="sku">#{product.sku}</span><strong>{product.name}</strong></div>
        <div className="detail-price">฿{money(product.price)} {product.oldPrice && <><del>฿{money(product.oldPrice)}</del><span className="sale-pill">Sale</span></>}</div>
        <label className="field-label" htmlFor="shape">เลือกทรงเล็บ</label>
        <select className="shape-select" id="shape" value={shape} onChange={event => setShape(event.target.value)}>{SHAPES.map(item => <option key={item}>{item}</option>)}</select>
        <span className="field-label">เลือกไซซ์</span>
        <div className="size-picker">{SIZES.map(item => <button key={item} className={size === item ? 'chosen' : ''} onClick={() => setSize(item)}>{item}</button>)}</div>
        <label className="field-label" htmlFor="custom-size">กำหนดขนาดเล็บเองได้ ตั้งแต่ไซซ์นิ้วก้อย</label>
        <input id="custom-size" className="custom-size" placeholder="วัดขนาดเล็บของคุณ (มม.)" />
        <span className="field-label">จำนวน</span>
        <div className="quantity-picker"><button onClick={() => setQuantity(value => Math.max(1, value - 1))}>−</button><span>{quantity}</span><button onClick={() => setQuantity(value => value + 1)}>+</button></div>
        </div>
      </div>
      <div className="detail-actions"><button className="add-cart-button" onClick={onAdd}>▣ &nbsp; เพิ่มลงตะกร้า</button><button className={`detail-favorite ${favorite ? 'active' : ''}`} onClick={onFavorite} aria-label={favorite ? 'นำออกจากรายการโปรด' : 'เพิ่มในรายการโปรด'}>{favorite ? '♥' : '♡'}</button></div>
    </section>
  );
}

function CartPage({ cart, onBack, onSearch, onChange, onRemove, onCheckout, subtotal, shipping }) {
  return (
    <section className="cart-page">
      <PageHeader title={<Brand />} onBack={onBack} onSearch={onSearch} />
      <h1 className="cart-heading">ตะกร้าสินค้า ({cart.reduce((sum, item) => sum + item.qty, 0)} ชิ้น)</h1>
      <div className="cart-items">{cart.length ? cart.map((item, index) => {
        const product = PRODUCTS.find(candidate => candidate.id === item.id);
        if (!product) return null;
        return <article className="cart-item" key={item.key || `${item.id}-${item.size}-${index}`}><img src={product.image} alt={product.name} /><div className="cart-item-info"><strong>[#{product.sku}] {product.name}</strong><span>ทรงเล็บ : {item.shape}</span><span>ขนาดเล็บ : {item.size}</span><div className="cart-item-bottom"><div className="mini-quantity"><button onClick={() => onChange(index, -1)}>−</button><span>{item.qty}</span><button onClick={() => onChange(index, 1)}>+</button></div><b>{money(product.price * item.qty)} บาท</b></div></div><button className="remove-cart" onClick={() => onRemove(index)} aria-label="ลบสินค้า">♧</button></article>;
      }) : <EmptyState icon="🛒" text="ยังไม่มีสินค้าในตะกร้า" />}</div>
      <div className="cart-summary"><div className="summary-row"><strong>รวมทั้งหมด ({cart.reduce((sum, item) => sum + item.qty, 0)} ชิ้น)</strong><b>{money(subtotal)} บาท</b></div>{cart.length > 0 && <><button className="primary-button" onClick={onCheckout}>▣ &nbsp; สั่งซื้อสินค้า</button><p className="delivery-note">▱ &nbsp; ค่าส่ง {shipping} บาท &nbsp; | &nbsp; จัดส่งภายใน 7–45 วัน</p></>}</div>
    </section>
  );
}

function CheckoutPage({ cart, buyer, setBuyer, payment, setPayment, coupon, couponInput, setCouponInput, couponMessage, onApplyCoupon, subtotal, shipping, discount, total, onBack, onSubmit, busy, error }) {
  return (
    <section className="checkout-page">
      <PageHeader title="ยืนยันคำสั่งซื้อ" onBack={onBack} onSearch={() => {}} />
      <form className="checkout-layout" onSubmit={onSubmit}>
        <div className="checkout-main">
          <h1 className="cart-heading">ที่อยู่จัดส่ง</h1>
          <div className="checkout-card address-fields">
            <label>ชื่อ-นามสกุล<input required value={buyer.name} onChange={event => setBuyer({ ...buyer, name: event.target.value })} placeholder="ชื่อ-นามสกุล" /></label>
            <label>เบอร์โทรศัพท์<input required inputMode="tel" value={buyer.phone} onChange={event => setBuyer({ ...buyer, phone: event.target.value })} placeholder="089-000-0000" /></label>
            <label>ที่อยู่จัดส่ง<textarea required value={buyer.address} onChange={event => setBuyer({ ...buyer, address: event.target.value })} placeholder="บ้านเลขที่ ถนน แขวง/ตำบล เขต/อำเภอ จังหวัด รหัสไปรษณีย์" /></label>
          </div>
          <h2 className="cart-heading">รายการสินค้า</h2>
          <div className="checkout-card">
            {cart.map((item, index) => { const product = PRODUCTS.find(candidate => candidate.id === item.id); return product && <div className="checkout-product" key={item.key || index}><img src={product.image} alt="" /><div><strong>[#{product.sku}] {product.name}</strong><span>ทรงเล็บ: {item.shape} · ไซซ์ {item.size}</span></div><b>{item.qty} ชิ้น<br />{money(product.price * item.qty)} บาท</b></div>; })}
          </div>
        </div>
        <aside className="checkout-side">
          <div className="checkout-card checkout-totals">
            <div><span>ยอดสินค้า</span><span>{money(subtotal)} บาท</span></div><div><span>ค่าจัดส่ง</span><span>{money(shipping)} บาท</span></div>
            <div className="coupon-row"><input value={couponInput} onChange={event => setCouponInput(event.target.value)} placeholder="กรอกโค้ดส่วนลด" /><button type="button" onClick={onApplyCoupon}>ใช้โค้ด</button></div>
            <p className={`coupon-message ${couponMessage ? 'visible' : ''}`}>{couponMessage || (coupon ? `ใช้โค้ด ${coupon} แล้ว` : 'ทดลองโค้ด MEOW10 หรือ NAIL50')}</p>
            <div><span>ส่วนลด</span><span>−{money(discount)} บาท</span></div><div className="grand-total"><strong>รวมทั้งหมด</strong><strong>{money(total)} บาท</strong></div>
          </div>
          <h2 className="cart-heading">วิธีการชำระเงิน</h2>
          <div className="payment-picker">{[['transfer', 'โอนเงิน'], ['promptpay', 'พร้อมเพย์']].map(([value, label]) => <label key={value} className={payment === value ? 'chosen' : ''}><input type="radio" name="payment" value={value} checked={payment === value} onChange={() => setPayment(value)} /> {label}</label>)}</div>
          {error && <p className="order-error" role="alert">{error}</p>}
          <button className="primary-button confirm-order" type="submit" disabled={busy}>{busy ? 'กำลังบันทึกคำสั่งซื้อ…' : 'ยืนยันคำสั่งซื้อ'}</button>
        </aside>
      </form>
    </section>
  );
}

function OrderSuccessPage({ order, status, qrUrl, slipFile, setSlipFile, onUploadSlip, onRefresh, busy, error, sentViaLiff, onBack }) {
  if (!order) return <SimplePage title="คำสั่งซื้อ" onBack={onBack} text="ไม่พบรายละเอียดคำสั่งซื้อนี้" />;
  const paid = status === 'ชำระแล้ว';
  const awaitingCheck = status === 'รอตรวจสอบการชำระ';
  const items = order.items.map(item => {
    const product = PRODUCTS.find(candidate => candidate.id === item.id);
    return product ? `${product.name} × ${item.qty} (${item.shape}, ไซซ์ ${item.size})` : item.id;
  });
  return (
    <section className="simple-page order-success-page">
      <PageHeader title="สั่งซื้อสำเร็จ" onBack={onBack} onSearch={() => {}} />
      <div className="order-receipt">
        <div className={`payment-status ${paid ? 'paid' : ''}`}>{paid ? '✓ ชำระเงินแล้ว' : awaitingCheck ? '◷ ร้านกำลังตรวจสอบสลิป' : '◷ กรุณาชำระเงิน'}</div>
        <h1>ขอบคุณที่สั่งซื้อค่ะ</h1>
        <p className="order-number">เลขที่คำสั่งซื้อ <strong>{order.orderNumber}</strong></p>
        {sentViaLiff && <p className="line-confirm-note">ส่งรายละเอียดออเดอร์เข้าแชต LINE แล้วค่ะ</p>}
        <div className="receipt-lines">{items.map((item, index) => <p key={index}>{item}</p>)}<p>ยอดสินค้า <b>{money(order.subtotal)} บาท</b></p><p>ค่าจัดส่ง <b>{money(order.shipping)} บาท</b></p>{Number(order.discount) > 0 && <p>ส่วนลด <b>−{money(order.discount)} บาท</b></p>}<p className="receipt-total">ยอดชำระ <strong>{money(order.total)} บาท</strong></p></div>
        {paid ? <div className="queue-confirmation">ยืนยันการชำระแล้ว · คิวที่ <strong>{order.queueNumber || 'ร้านกำลังจัดคิวให้'}</strong></div> : <>
          <h2>ชำระผ่าน {order.payment === 'promptpay' ? 'พร้อมเพย์' : 'การโอนเงิน'}</h2>
          {qrUrl ? <img className="payment-qr" src={qrUrl} alt="QR code สำหรับชำระเงิน" /> : <div className="qr-placeholder">ร้านกำลังตั้งค่าภาพ QR รับชำระเงิน</div>}
          <p className="payment-instruction">โอนยอด <strong>{money(order.total)} บาท</strong> แล้วแนบสลิปด้านล่างค่ะ</p>
          {awaitingCheck ? <p className="slip-received">ได้รับสลิปแล้ว ร้านกำลังตรวจสอบรายการชำระเงิน</p> : <div className="slip-upload"><label htmlFor="payment-slip">เลือกรูปสลิป (JPG, PNG, WEBP หรือ PDF ไม่เกิน 3 MB)</label><input id="payment-slip" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={event => { const file = event.target.files?.[0] || null; if (file && file.size > 3 * 1024 * 1024) { setSlipFile(null); event.target.value = ''; } else setSlipFile(file); }} /><button className="primary-button" type="button" disabled={!slipFile || busy} onClick={onUploadSlip}>{busy ? 'กำลังส่งสลิป…' : 'ส่งสลิปให้ร้านตรวจสอบ'}</button></div>}
        </>}
        {error && <p className="order-error" role="alert">{error}</p>}
        <button className="refresh-order" type="button" onClick={onRefresh}>ตรวจสอบสถานะ / คิวล่าสุด</button>
        <p className="order-privacy-note">ใช้เลขออเดอร์และเบอร์โทรที่สั่งซื้อเพื่อตรวจสถานะค่ะ</p>
      </div>
    </section>
  );
}

function SearchPage({ query, setQuery, products, favorites, onFavorite, onOpen, onBack }) {
  return <section className="search-page"><PageHeader title="ค้นหาสินค้า" onBack={onBack} onSearch={() => {}} /><div className="search-field"><span className="search-icon" /><input autoFocus value={query} onChange={event => setQuery(event.target.value)} placeholder="ค้นหาชื่อสินค้า หรือรหัสสินค้า" /></div>{query.trim() ? products.length ? <><p className="result-count">พบ {products.length} รายการ</p><ProductGrid products={products} favorites={favorites} onFavorite={onFavorite} onOpen={product => onOpen(product, 'search')} /></> : <EmptyState icon="⌕" text="ไม่พบสินค้าที่ค้นหา" /> : <EmptyState icon="⌕" text="พิมพ์ชื่อหรือรหัสสินค้า เช่น MM001" />}</section>;
}

function EmptyState({ icon, text }) {
  return <div className="empty-state"><b>{icon}</b><span>{text}</span></div>;
}

function SimplePage({ title, onBack, text, actionLabel, onAction }) {
  return <section className="simple-page"><PageHeader title={title} onBack={onBack} onSearch={() => {}} /><EmptyState icon="♡" text={text} />{actionLabel && <button className="primary-button line-login" onClick={onAction}>{actionLabel}</button>}</section>;
}
