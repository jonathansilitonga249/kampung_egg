import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bird, Check, CircleHelp, Egg, Eye, EyeOff, Languages, Leaf, LocateFixed,
  LogIn, LogOut, MapPin, Minus, PackageCheck, Plus, Search, ShieldCheck, ShoppingBasket, ShoppingCart,
  Sprout, Store, UserRound, X,
} from "lucide-react";
import MapPanel from "./MapPanel.jsx";
import CartDrawer from "./CartDrawer.jsx";
import FarmLocationPicker from "./FarmLocationPicker.jsx";
import ModalFarmBackdrop from "./ModalFarmBackdrop.jsx";
import { api, queryString } from "./api.js";
import { getRemainingCartStock, groupCartLinesByFarm } from "./cartUtils.js";
import { idr } from "./format.js";
import { getFarmerImpactMetrics } from "./farmerMetrics.js";
import { getProductBannerImage } from "./productImage.js";

const translations = {
  ID: {
    navMap: "Jelajahi peta", navProducts: "Produk segar", navOrders: "Pesanan saya", navFarmer: "Dashboard peternak",
    login: "Masuk", logout: "Keluar", heroKicker: "DARI KANDANG LOKAL, UNTUK MEJA ANDA",
    heroTitle: "Segar dari peternak, dekat dari rumah.", heroBody: "Temukan telur pilihan dan unggas lokal Pangkalpinang. Langsung dari kandang, dengan jarak dan kesegaran yang jelas.",
    chipLocal: "Peternak lokal", chipFresh: "Stok & panen terpantau", chipPromo: "Promo telur hemat",
    mapTitle: "Temukan peternak terdekat", mapSub: "Pilih titik awal untuk menghitung jarak perjalanan Anda.",
    mapLoading: "Memuat peta...", locationLabel: "Titik lokasi Anda", useGps: "Gunakan GPS saya",
    locationUnset: "Klik di peta untuk memilih titik lokasi, atau gunakan GPS.",
    locationSet: "Titik lokasi dipilih. Jarak dihitung dari posisi ini.",
    category: "Kategori", allCategories: "Semua kategori", radius: "Radius pencarian", radiusOf: "km dari titik Anda",
    mapHint: "Tip: klik titik mana pun di peta untuk mengatur lokasi pembeli dan melihat peternak dalam radius pilihan.",
    buyerAddress: "Alamat lengkap", buyerLocation: "Titik lokasi pembeli",
    buyerLocationHint: "Lokasi tersimpan sebagai titik awal. Klik peta atau gunakan GPS untuk memilih titik pencarian sementara.",
    savedLocation: "Lokasi tersimpan", searchLocation: "Titik pencarian", useSavedLocation: "Gunakan Lokasi Tersimpan",
    productsTitle: "Hasil panen & ternak lokal", productsSub: "Harga dan ketersediaan diperbarui langsung dari peternak.",
    available: "tersedia", noProductsTitle: "Belum ada produk di area ini", noProductsBody: "Coba perluas radius pencarian atau pilih kategori lain.",
    noGps: "Browser tidak mendukung GPS.", gpsError: "Lokasi tidak dapat diakses. Periksa izin lokasi browser.",
    distance: "Jarak", stock: "Stok", harvest: "Panen", day: "hari lalu", days: "hari lalu", freshness: "Kesegaran",
    fresh: "Segar", promo: "Promo hemat", expired: "Lewat masa jual", today: "Hari ini",
    chooseBatch: "Pilih batch panen", add: "Tambah", cart: "Keranjang Belanja", checkout: "Buat pesanan",
    quantityDialogTitle: "Tentukan jumlah pesanan", availableToAdd: "Stok tersisa untuk ditambahkan",
    unitPrice: "Harga satuan", subtotal: "Subtotal", quickAdd: "Tambah cepat",
    confirmAdd: "Tambahkan ke keranjang", cartFarms: "peternakan", farmSubtotal: "Subtotal toko",
    partialCheckout: "Sebagian pesanan berhasil dibuat. Item dari toko yang belum berhasil diproses tetap ada di keranjang.",
    livePoultry: "Unggas hidup", stockCheckError: "Stok belum dapat diperiksa. Periksa koneksi lalu coba lagi.",
    cartLines: "jenis produk", cartEmptyTitle: "Keranjang masih kosong", continueShopping: "Lanjut belanja",
    increase: "Tambah jumlah", decrease: "Kurangi jumlah", remove: "Hapus", close: "Tutup",
    outOfStock: "Stok habis", staleStock: "Stok berubah sejak produk ditambahkan.",
    adjustCartBeforeCheckout: "Sesuaikan jumlah atau hapus item yang stoknya tidak cukup sebelum checkout.",
    checkingStock: "Memeriksa stok...", stockLimitReached: "Batas stok untuk item ini sudah tercapai.",
    buyerMode: "Mode Pembeli", farmerMode: "Mode Peternak", buyerCardTitle: "Saya ingin berbelanja",
    buyerCardBody: "Jelajahi peternak dan pesan hasil panen lokal.", farmerCardTitle: "Saya seorang peternak",
    farmerCardBody: "Kelola kandang, stok, dan pesanan di satu tempat.", loginRoleNote: "Akun akan membuka mode yang sesuai dengan peran Anda.",
    viewFarmProducts: "Lihat Produk Toko", farmProductsTitle: "Produk dari peternakan ini",
    farmProductsEmpty: "Peternakan ini belum memiliki produk yang tersedia.", productsAvailable: "produk tersedia",
    distanceUnavailable: "Jarak tersedia setelah memilih lokasi pembeli.",
    cartEmpty: "Pilih produk untuk mengisi keranjang.",
    orderSuccess: "Pesanan berhasil dibuat. Stok telah diperbarui.", orderHistory: "Riwayat pesanan",
    statusPENDING: "Menunggu konfirmasi", statusPAID: "Dikonfirmasi peternak", statusDELIVERED: "Selesai", statusCANCELLED: "Dibatalkan",
    cancel: "Batalkan", markPaid: "Konfirmasi pesanan", markDelivered: "Tandai selesai", orderNo: "Pesanan",
    farmer: "Peternak", buyer: "Pembeli", amount: "Total", items: "Item pesanan", loginTitle: "Selamat datang kembali",
    registerTitle: "Bergabung dengan KampungEgg", phone: "Nomor telepon", password: "Kata sandi",
    fullName: "Nama lengkap", role: "Daftar sebagai", buyerRole: "Pembeli", farmerRole: "Peternak",
    showPassword: "Tampilkan kata sandi", hidePassword: "Sembunyikan kata sandi",
    farmName: "Nama peternakan", address: "Alamat peternakan", accountSubmit: "Masuk", registerSubmit: "Buat akun",
    switchRegister: "Belum punya akun?", switchLogin: "Sudah punya akun?", register: "Daftar", loginAction: "Masuk",
    dashboard: "Dashboard Mitra Peternak", farmerDashboardTitle: "Dashboard Mitra Peternak", farmProfile: "Profil peternakan", productManagement: "Produk & stok",
    impactSummaryTitle: "Evaluasi Dampak & Penjualan", impactRevenueTitle: "Total pendapatan",
    impactRevenueBasis: "pesanan PAID/DELIVERED", impactEggTitle: "Telur diskon terselamatkan",
    impactEggBasis: "butir batch telur usia 10–14 hari saat terjual", impactBuyerTitle: "Jangkauan pembeli",
    impactBuyerBasis: "pembeli unik dengan pesanan non-batal", metricsLoading: "Memuat ringkasan...",
    newProduct: "Tambah produk", productName: "Nama produk", price: "Harga satuan (Rp)", startStock: "Stok awal",
    weight: "Bobot (kg)", save: "Simpan", create: "Tambah produk", batch: "Batch panen", harvestDate: "Tanggal panen",
    quantity: "Jumlah", discount: "Diskon (%)", addBatch: "Tambah batch", currentStock: "Stok tersedia",
    noBatches: "Belum ada batch panen.", manageOrders: "Pesanan masuk", products: "Produk aktif",
    saveProfile: "Simpan profil", openOrders: "Lihat pesanan", authRequired: "Masuk sebagai pembeli untuk membuat pesanan.",
    stockUpdated: "Stok dan batch berhasil diperbarui.", productSaved: "Produk berhasil disimpan.",
    profileSaved: "Profil peternakan berhasil diperbarui.", discountTag: "HEMAT", freshnessTip: "Usia telur dihitung otomatis dari tanggal panen.",
    signInToOrder: "Masuk untuk memesan", backToMarket: "Kembali ke katalog", language: "Bahasa",
  },
  EN: {
    navMap: "Explore map", navProducts: "Fresh products", navOrders: "My orders", navFarmer: "Farmer dashboard",
    login: "Sign in", logout: "Sign out", heroKicker: "FROM LOCAL FARMS TO YOUR TABLE",
    heroTitle: "Fresh from farmers, close to home.", heroBody: "Find local eggs and poultry in Pangkalpinang. Straight from the farm, with clear distance and freshness details.",
    chipLocal: "Local farmers", chipFresh: "Fresh stock & harvest", chipPromo: "Fresh egg deals",
    mapTitle: "Find nearby farmers", mapSub: "Choose a starting point to calculate your distance.",
    mapLoading: "Loading map...", locationLabel: "Your location point", useGps: "Use my GPS",
    locationUnset: "Click the map to choose a location, or use GPS.",
    locationSet: "Location selected. Distances are calculated from this point.",
    category: "Category", allCategories: "All categories", radius: "Search radius", radiusOf: "km from your point",
    mapHint: "Tip: click anywhere on the map to set your location and find farms within your selected radius.",
    buyerAddress: "Full address", buyerLocation: "Buyer location point",
    buyerLocationHint: "Your saved location is the starting point. Click the map or use GPS to choose a temporary search point.",
    savedLocation: "Saved location", searchLocation: "Search point", useSavedLocation: "Use Saved Location",
    productsTitle: "Local harvest & poultry", productsSub: "Prices and availability come directly from farmers.",
    available: "available", noProductsTitle: "No products in this area yet", noProductsBody: "Try a wider radius or another category.",
    noGps: "This browser does not support GPS.", gpsError: "Location is unavailable. Check your browser location permission.",
    distance: "Distance", stock: "Stock", harvest: "Harvested", day: "day ago", days: "days ago", freshness: "Freshness",
    fresh: "Fresh", promo: "Save today", expired: "Past sell-by date", today: "Today",
    chooseBatch: "Choose harvest batch", add: "Add", cart: "Shopping cart", checkout: "Place order",
    quantityDialogTitle: "Choose order quantity", availableToAdd: "Stock available to add",
    unitPrice: "Unit price", subtotal: "Subtotal", quickAdd: "Quick add",
    confirmAdd: "Add to cart", cartFarms: "farms", farmSubtotal: "Farm subtotal",
    partialCheckout: "Some orders were placed. Items from stores not completed remain in your cart.",
    livePoultry: "Live poultry", stockCheckError: "Stock could not be checked. Check your connection and try again.",
    cartLines: "product types", cartEmptyTitle: "Your cart is empty", continueShopping: "Continue shopping",
    increase: "Increase quantity", decrease: "Decrease quantity", remove: "Remove", close: "Close",
    outOfStock: "Out of stock", staleStock: "Stock changed since this item was added.",
    adjustCartBeforeCheckout: "Adjust quantities or remove items with insufficient stock before checkout.",
    checkingStock: "Checking stock...", stockLimitReached: "You have reached the stock limit for this item.",
    buyerMode: "Buyer mode", farmerMode: "Farmer mode", buyerCardTitle: "I want to shop",
    buyerCardBody: "Explore local farmers and order their harvest.", farmerCardTitle: "I am a farmer",
    farmerCardBody: "Manage your farm, stock, and orders in one place.", loginRoleNote: "Your account opens the workspace for its assigned role.",
    viewFarmProducts: "View farm products", farmProductsTitle: "Products from this farm",
    farmProductsEmpty: "This farm has no available products yet.", productsAvailable: "products available",
    distanceUnavailable: "Distance appears after choosing your location.",
    cartEmpty: "Add a product to your cart first.",
    orderSuccess: "Order placed. Stock has been updated.", orderHistory: "Order history",
    statusPENDING: "Awaiting confirmation", statusPAID: "Confirmed by farmer", statusDELIVERED: "Completed", statusCANCELLED: "Cancelled",
    cancel: "Cancel", markPaid: "Confirm order", markDelivered: "Mark completed", orderNo: "Order",
    farmer: "Farmer", buyer: "Buyer", amount: "Total", items: "Order items", loginTitle: "Welcome back",
    registerTitle: "Join KampungEgg", phone: "Phone number", password: "Password",
    fullName: "Full name", role: "Register as", buyerRole: "Buyer", farmerRole: "Farmer",
    showPassword: "Show password", hidePassword: "Hide password",
    farmName: "Farm name", address: "Farm address", accountSubmit: "Sign in", registerSubmit: "Create account",
    switchRegister: "New here?", switchLogin: "Already have an account?", register: "Register", loginAction: "Sign in",
    dashboard: "Farmer Partner Dashboard", farmerDashboardTitle: "Farmer Partner Dashboard", farmProfile: "Farm profile", productManagement: "Products & stock",
    impactSummaryTitle: "Sales & Impact Overview", impactRevenueTitle: "Total revenue",
    impactRevenueBasis: "PAID/DELIVERED orders", impactEggTitle: "Discounted eggs saved",
    impactEggBasis: "units from egg batches aged 10–14 days when sold", impactBuyerTitle: "Buyer reach",
    impactBuyerBasis: "unique buyers with non-cancelled orders", metricsLoading: "Loading summary...",
    newProduct: "Add a product", productName: "Product name", price: "Unit price (IDR)", startStock: "Initial stock",
    weight: "Weight (kg)", save: "Save", create: "Add product", batch: "Harvest batch", harvestDate: "Harvest date",
    quantity: "Quantity", discount: "Discount (%)", addBatch: "Add batch", currentStock: "Available stock",
    noBatches: "No harvest batches yet.", manageOrders: "Incoming orders", products: "Active products",
    saveProfile: "Save profile", openOrders: "View orders", authRequired: "Sign in as a buyer to place an order.",
    stockUpdated: "Stock and batch updated.", productSaved: "Product saved.",
    profileSaved: "Farm profile updated.", discountTag: "SAVE", freshnessTip: "Egg age is calculated automatically from its harvest date.",
    signInToOrder: "Sign in to order", backToMarket: "Back to catalog", language: "Language",
  },
};

const categoryEnglish = {
  "Telur Ayam Kampung": "Free-range chicken eggs",
  "Telur Bebek": "Duck eggs",
  "Telur Angsa": "Goose eggs",
  "Unggas Hidup": "Live poultry",
};

function categoryName(name, language) {
  return language === "EN" ? categoryEnglish[name] || name : name;
}

function statusLabel(status, t) {
  return t[`status${status}`] || status;
}

function readStoredUser() {
  try { return JSON.parse(localStorage.getItem("kegg-user") || "null"); } catch { return null; }
}

function getSavedBuyerLocation(user) {
  if (user?.role !== "BUYER") return null;
  const rawLat = user.latitude ?? user.lat;
  const rawLng = user.longitude ?? user.lng;
  if (rawLat === null || rawLat === undefined || rawLng === null || rawLng === undefined) return null;
  const lat = Number(rawLat);
  const lng = Number(rawLng);
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
}

function sameLocation(first, second) {
  return Boolean(first && second &&
    Math.abs(first.lat - second.lat) < 0.000001 &&
    Math.abs(first.lng - second.lng) < 0.000001);
}

function cartStorageKey(userId) {
  return `kegg-cart-${userId || "guest"}`;
}

function withCartStockLimits(lines) {
  return lines.map((line) => {
    const quantityReservedElsewhere = lines
      .filter((other) => other.product_id === line.product_id && other.key !== line.key)
      .reduce((total, other) => total + Number(other.quantity), 0);
    const productAvailable = Math.max(0, Number(line.product_stock_limit) - quantityReservedElsewhere);
    const stockLimit = line.batch_stock_limit == null
      ? productAvailable
      : Math.min(productAvailable, Number(line.batch_stock_limit));
    return { ...line, stock_limit: stockLimit };
  });
}

function readStoredCart(userId) {
  try {
    const stored = JSON.parse(localStorage.getItem(cartStorageKey(userId)) || "[]");
    if (!Array.isArray(stored)) return [];
    return stored.filter((line) => line && Number.isInteger(Number(line.product_id)) && Number.isInteger(Number(line.quantity)) && line.quantity > 0);
  } catch {
    return [];
  }
}

function RoleChoice({ role, title, description, selected, Icon, onSelect }) {
  return (
    <button
      type="button"
      className={`role-choice role-choice--${role.toLowerCase()}${selected ? " role-choice--selected" : ""}`}
      onClick={onSelect}
      aria-pressed={selected}
    >
      <span className="role-choice__icon"><Icon size={20} /></span>
      <span><strong>{title}</strong><small>{description}</small></span>
      <span className="role-choice__radio" />
    </button>
  );
}

function AuthFieldLabel({ htmlFor, children }) {
  return (
    <label className="auth-field__label" htmlFor={htmlFor}>
      <Egg className="auth-field__egg motion-reduce:animate-none" size={13} aria-hidden="true" />
      <span>{children}</span>
    </label>
  );
}

function AuthModal({ mode, initialRole, onClose, onAuthenticated, language, t }) {
  const [registering, setRegistering] = useState(mode === "register");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [role, setRole] = useState(initialRole || "BUYER");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [form, setForm] = useState({ full_name: "", phone_number: "", password: "", farm_name: "", address: "" });
  const [buyerLocation, setBuyerLocation] = useState({ lat: -2.1291, lng: 106.1096 });
  const update = (key) => (event) => setForm((old) => ({ ...old, [key]: event.target.value }));

  function useBuyerGps() {
    if (!navigator.geolocation) {
      setError(t.noGps);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setBuyerLocation({ lat: position.coords.latitude, lng: position.coords.longitude });
        setError("");
      },
      () => setError(t.gpsError),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const path = registering ? "/auth/register" : "/auth/login";
      const body = registering
        ? role === "BUYER"
          ? { ...form, role, latitude: buyerLocation.lat, longitude: buyerLocation.lng }
          : { ...form, role, lat: -2.1291, lng: 106.1096 }
        : { phone_number: form.phone_number, password: form.password };
      const result = await api(path, { method: "POST", body: JSON.stringify(body) });
      onAuthenticated(result);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <ModalFarmBackdrop />
        <div className="modal-head">
          <div>
            <span className="eyebrow" style={{ color: "#00916e" }}>KAMPUNGEGG FINDER</span>
            <h2 id="auth-title">{registering ? t.registerTitle : t.loginTitle}</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label={t.close}><X size={17} /></button>
        </div>
        <form className="form-stack" onSubmit={submit}>
          {registering && <>
            <div className="form-field auth-field">
              <AuthFieldLabel htmlFor="auth-full-name">{t.fullName}</AuthFieldLabel>
              <input id="auth-full-name" className="field" required autoComplete="name" value={form.full_name} onChange={update("full_name")} />
            </div>
            <div className="form-field"><label>{t.role}</label>
              <div className="role-choice-list">
                <RoleChoice role="BUYER" title={t.buyerRole} description={t.buyerCardBody} Icon={ShoppingBasket} selected={role === "BUYER"} onSelect={() => setRole("BUYER")} />
                <RoleChoice role="FARMER" title={t.farmerRole} description={t.farmerCardBody} Icon={Bird} selected={role === "FARMER"} onSelect={() => setRole("FARMER")} />
              </div>
            </div>
            {role === "FARMER" && <>
              <div className="form-field auth-field">
                <AuthFieldLabel htmlFor="auth-farm-name">{t.farmName}</AuthFieldLabel>
                <input id="auth-farm-name" className="field" required value={form.farm_name} onChange={update("farm_name")} />
              </div>
              <div className="form-field auth-field">
                <AuthFieldLabel htmlFor="auth-address">{t.address}</AuthFieldLabel>
                <input id="auth-address" className="field" required value={form.address} onChange={update("address")} />
              </div>
              <p className="location-status">{language === "ID" ? "Lokasi awal peternakan menggunakan pusat Pangkalpinang. Peternak dapat mengubah koordinat pada profil setelah masuk." : "Your farm starts at central Pangkalpinang. Update its coordinates in your profile after signing in."}</p>
            </>}
            {role === "BUYER" && <>
              <div className="form-field auth-field">
                <AuthFieldLabel htmlFor="buyer-address">{t.buyerAddress}</AuthFieldLabel>
                <input id="buyer-address" className="field" autoComplete="street-address" required value={form.address} onChange={update("address")} />
              </div>
              <div className="form-field">
                <label>{t.buyerLocation}</label>
                <FarmLocationPicker
                  location={buyerLocation}
                  onSelect={setBuyerLocation}
                  language={language}
                  pointLabel={t.buyerLocation}
                />
                <div className="location-actions">
                  <button className="button button--outline button--small" type="button" onClick={useBuyerGps}>
                    <LocateFixed size={14} />{t.useGps}
                  </button>
                </div>
                <div className="field-row buyer-location-coordinates">
                  <input className="field" aria-label="Latitude" type="number" step="any" value={buyerLocation.lat} readOnly />
                  <input className="field" aria-label="Longitude" type="number" step="any" value={buyerLocation.lng} readOnly />
                </div>
                <p className="location-status">{t.buyerLocationHint}</p>
              </div>
            </>}
          </>}
          {!registering && <div className="role-login-note">
            <div className="role-login-note__icons"><ShoppingBasket size={19} /><Bird size={19} /></div>
            <p>{t.loginRoleNote}</p>
          </div>}
          <div className="form-field auth-field">
            <AuthFieldLabel htmlFor="auth-phone">{t.phone}</AuthFieldLabel>
            <input id="auth-phone" className="field" type="tel" inputMode="tel" autoComplete="tel" required value={form.phone_number} onChange={update("phone_number")} />
          </div>
          <div className="form-field auth-field">
            <AuthFieldLabel htmlFor="auth-password">{t.password}</AuthFieldLabel>
            <div className="password-field">
              <input
                id="auth-password"
                className="field password-field__input"
                type={passwordVisible ? "text" : "password"}
                autoComplete={registering ? "new-password" : "current-password"}
                minLength={registering ? 8 : undefined}
                required
                value={form.password}
                onChange={update("password")}
              />
              <button
                className="password-field__toggle"
                type="button"
                aria-label={passwordVisible ? t.hidePassword : t.showPassword}
                aria-pressed={passwordVisible}
                onClick={() => setPasswordVisible((visible) => !visible)}
              >
                {passwordVisible ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>
          {error && <div className="alert" role="alert">{error}</div>}
          <button className={`button auth-submit${busy ? " auth-submit--busy" : ""}`} type="submit" disabled={busy}>
            <Egg className="auth-submit__egg motion-reduce:animate-none" size={15} aria-hidden="true" />
            {busy ? "…" : registering ? t.registerSubmit : t.accountSubmit}
          </button>
        </form>
        <p className="form-foot">
          {registering ? t.switchLogin : t.switchRegister}{" "}
          <button className="link-button" onClick={() => { setRegistering(!registering); setPasswordVisible(false); setError(""); }}>
            {registering ? t.loginAction : t.register}
          </button>
        </p>
      </section>
    </div>
  );
}

function ProductCard({ product, cart, language, t, onAdd }) {
  const [batchId, setBatchId] = useState(product.batches[0]?.batch_id ?? null);
  const [imageFailed, setImageFailed] = useState(false);
  const selectedBatch = product.batches.find((batch) => String(batch.batch_id) === String(batchId));
  const remainingStock = getRemainingCartStock(cart, product, selectedBatch);
  const isLivePoultry = Number(product.category_id) === 4;
  const bannerImage = getProductBannerImage(product.category_name, product.product_name);
  const hasPromo = selectedBatch?.status === "DISCOUNTED";
  const price = selectedBatch?.unit_price ?? product.price;
  const harvestDate = selectedBatch ? String(selectedBatch.harvest_date).slice(0, 10) : "";
  const freshnessText = selectedBatch
    ? selectedBatch.ageDays === 0
      ? t.today
      : `${selectedBatch.age_days ?? selectedBatch.ageDays} ${(selectedBatch.age_days ?? selectedBatch.ageDays) === 1 ? t.day : t.days}`
    : null;
  return (
    <article className="product-card">
      <div className={`product-art ${isLivePoultry ? "product-art--bird" : "product-art--egg"}${imageFailed ? " product-art--fallback" : ""}`}>
        {!imageFailed && <img className="product-art__image" src={bannerImage} alt="" aria-hidden="true" onError={() => setImageFailed(true)} />}
        <div className="product-art__overlay" aria-hidden="true" />
        <div className={`product-art__icon${isLivePoultry ? "" : " product-art__icon--egg"}`}>
          {isLivePoultry ? <Bird size={27} /> : <Egg size={27} />}
        </div>
        {selectedBatch && <span className={hasPromo ? "promo-badge" : "fresh-badge"}>{hasPromo ? `${t.discountTag} ${selectedBatch.discount_rate}%` : t.fresh}</span>}
      </div>
      <div className="product-card__body">
        <div className="product-category">{categoryName(product.category_name, language)}</div>
        <h3>{product.product_name}</h3>
        <div className="farm-label"><MapPin size={11} style={{ verticalAlign: "middle", marginRight: 3 }} />{product.farm_name}
          {product.distance_m != null && <> · {(product.distance_m / 1000).toFixed(1)} km</>}
        </div>
        <div className="price-row"><span className="price">{idr(price, language)}</span>
          {hasPromo && <span className="old-price">{idr(product.price, language)}</span>}
        </div>
        {product.batches.length > 0 && (
          <div className="batch-select">
            <label className="small-label">{t.chooseBatch}</label>
            <select className="field" value={batchId ?? ""} onChange={(event) => setBatchId(Number(event.target.value))}>
              {product.batches.map((batch) => (
                <option key={batch.batch_id} value={batch.batch_id}>
                  {String(batch.harvest_date).slice(0, 10)} · {batch.current_quantity} {language === "ID" ? "butir" : "eggs"} · {batch.age_days ?? batch.ageDays} {(batch.age_days ?? batch.ageDays) === 1 ? t.day : t.days}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="detail-row">
          <span>{t.stock}</span><strong>{selectedBatch ? Math.min(Number(product.stock_quantity), Number(selectedBatch.current_quantity)) : product.available_quantity}</strong>
        </div>
        {product.weight_kg && <div className="detail-row"><span>{t.weight}</span><strong>{Number(product.weight_kg).toFixed(2)} kg</strong></div>}
        <button className="button button--small" style={{ width: "100%", marginTop: 10 }} disabled={remainingStock <= 0 || !product.available_quantity || (product.batches.length > 0 && (!selectedBatch || selectedBatch.current_quantity <= 0))} onClick={() => onAdd(product, selectedBatch)}>
          <ShoppingCart size={14} /> {t.add}
        </button>
      </div>
    </article>
  );
}

function EggLoading({ label }) {
  return (
    <div className="egg-loading" role="status" aria-live="polite">
      <div className="egg-loading__scene">
        <svg className="egg-loading__egg motion-reduce:animate-none" viewBox="0 0 48 56" aria-hidden="true">
          <path d="M24 3C14 3 6 22 6 35a18 18 0 0 0 36 0C42 22 34 3 24 3Z" fill="#ffcf00" stroke="#00916e" strokeWidth="2.5" />
          <path d="M16 34c2 4 5 6 9 6" fill="none" stroke="#fff9dc" strokeLinecap="round" strokeWidth="2" />
        </svg>
        <span className="egg-loading__shadow motion-reduce:animate-none" />
      </div>
      <span className="egg-loading__label">{label}</span>
    </div>
  );
}

function AddToCartModal({ product, batch, availableStock, language, t, onClose, onConfirm }) {
  const [quantity, setQuantity] = useState(1);
  const unitPrice = Number(batch?.unit_price ?? product.price);
  const batchAge = batch?.age_days ?? batch?.ageDays;
  const batchDescription = batch
    ? `${String(batch.harvest_date).slice(0, 10)} · ${batchAge} ${batchAge === 1 ? t.day : t.days}`
    : t.livePoultry;
  const setClampedQuantity = (value) => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return;
    setQuantity(Math.max(1, Math.min(availableStock, Math.floor(parsed))));
  };

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal quantity-modal" role="dialog" aria-modal="true" aria-labelledby="quantity-modal-title">
        <ModalFarmBackdrop />
        <div className="modal-head">
          <div>
            <span className="eyebrow" style={{ color: "#00916e" }}>{t.quantityDialogTitle}</span>
            <h2 id="quantity-modal-title">{product.product_name}</h2>
            <p className="quantity-modal__farm"><Store size={13} />{product.farm_name}</p>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label={t.close}><X size={17} /></button>
        </div>
        <div className="quantity-modal__details">
          <div><span>{t.batch}</span><strong>{batchDescription}</strong></div>
          {batch?.status === "DISCOUNTED" && <span className="promo-badge">{t.discountTag} {batch.discount_rate}%</span>}
          <div><span>{t.availableToAdd}</span><strong>{availableStock}</strong></div>
          <div><span>{t.unitPrice}</span><strong>{idr(unitPrice, language)}</strong></div>
        </div>
        <div className="quantity-modal__control">
          <label htmlFor="bulk-order-quantity">{t.quantity}</label>
          <div className="quantity-control">
            <button type="button" onClick={() => setQuantity((current) => Math.max(1, current - 1))} disabled={quantity <= 1} aria-label={t.decrease}>
              <Minus size={14} />
            </button>
            <input id="bulk-order-quantity" type="number" min="1" max={availableStock} step="1" value={quantity} onChange={(event) => setClampedQuantity(event.target.value)} />
            <button type="button" onClick={() => setQuantity((current) => Math.min(availableStock, current + 1))} disabled={quantity >= availableStock} aria-label={t.increase}>
              <Plus size={14} />
            </button>
          </div>
        </div>
        <div className="quantity-modal__quick-add">
          <span>{t.quickAdd}</span>
          {[5, 10, 30].map((amount) => (
            <button key={amount} type="button" className="button button--outline button--small" disabled={quantity >= availableStock} onClick={() => setQuantity((current) => Math.min(availableStock, current + amount))}>
              +{amount}
            </button>
          ))}
        </div>
        <div className="quantity-modal__subtotal"><span>{t.subtotal}</span><strong>{idr(quantity * unitPrice, language)}</strong></div>
        <div className="quantity-modal__actions">
          <button type="button" className="button button--outline" onClick={onClose}>{t.close}</button>
          <button type="button" className="button" disabled={quantity > availableStock || availableStock < 1} onClick={() => onConfirm(quantity)}>
            <ShoppingBasket size={15} />{t.confirmAdd}
          </button>
        </div>
      </section>
    </div>
  );
}

function FarmDetailsModal({ farm, products, cart, loading, language, t, onClose, onAdd }) {
  const distance = farm.distance_m == null ? null : `${(farm.distance_m / 1000).toFixed(1)} km`;
  return (
    <div className="modal-backdrop farm-detail-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal farm-detail-modal" role="dialog" aria-modal="true" aria-labelledby="farm-detail-title">
        <ModalFarmBackdrop />
        <div className="modal-head">
          <div>
            <span className="eyebrow" style={{ color: "#00916e" }}>{t.farmProductsTitle}</span>
            <h2 id="farm-detail-title">{farm.farm_name}</h2>
            <p className="farm-detail-address">{farm.address}</p>
            <div className="farm-detail-meta">
              <span><MapPin size={14} />{distance || t.distanceUnavailable}</span>
              <span><ShoppingBasket size={14} />{farm.product_count} {t.productsAvailable}</span>
            </div>
          </div>
          <button className="icon-button" onClick={onClose} aria-label={t.close}><X size={17} /></button>
        </div>
        {loading ?         <EggLoading label={t.mapLoading} /> :
          products.length ? <div className="product-grid farm-detail-grid">
            {products.map((product) => <ProductCard key={product.product_id} product={product} cart={cart} language={language} t={t} onAdd={onAdd} />)}
          </div> : <div className="empty-state"><Store size={27} /><h3>{t.farmProductsEmpty}</h3></div>}
      </section>
    </div>
  );
}

function OrdersPanel({ token, user, language, t, notify, onRefreshCatalog, onOrdersLoaded, heading = t.orderHistory }) {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const [busyOrder, setBusyOrder] = useState(null);
  const reload = useCallback(async () => {
    try {
      const loadedOrders = await api("/orders", { token });
      setOrders(loadedOrders);
      onOrdersLoaded?.(loadedOrders);
      setError("");
    }
    catch (requestError) { setError(requestError.message); }
  }, [token, onOrdersLoaded]);
  useEffect(() => { reload(); }, [reload]);

  async function updateStatus(order, order_status) {
    setBusyOrder(order.order_id);
    try {
      await api(`/orders/${order.order_id}/status`, { token, method: "PATCH", body: JSON.stringify({ order_status }) });
      await reload();
      if (order_status === "CANCELLED") onRefreshCatalog();
      notify(order_status === "CANCELLED" ? (language === "ID" ? "Pesanan dibatalkan dan stok dikembalikan." : "Order cancelled and stock restored.") : (language === "ID" ? "Status pesanan diperbarui." : "Order status updated."));
    } catch (requestError) {
      setError(requestError.message);
    } finally { setBusyOrder(null); }
  }

  const date = (value) => new Intl.DateTimeFormat(language === "ID" ? "id-ID" : "en-US", { dateStyle: "medium" }).format(new Date(value));
  return (
    <section>
      <div className="section-heading">
        <div><h2>{heading}</h2><p>{language === "ID" ? "Pantau setiap pesanan dari awal hingga selesai." : "Track each order from start to completion."}</p></div>
        <span className="count-pill">{orders.length} {language === "ID" ? "pesanan" : "orders"}</span>
      </div>
      {error && <div className="alert" style={{ marginBottom: 12 }}>{error}</div>}
      {!orders.length && !error ? <div className="empty-state"><PackageCheck size={30} /><h3>{language === "ID" ? "Belum ada pesanan" : "No orders yet"}</h3><p>{language === "ID" ? "Pesanan Anda akan muncul di sini." : "Your orders will appear here."}</p></div> : null}
      <div className="order-list">
        {orders.map((order) => (
          <article className="panel order-card" key={order.order_id}>
            <div className="order-card__head">
              <div><h3>{t.orderNo} #{order.order_id} · {user.role === "BUYER" ? order.farm_name : order.buyer_name}</h3><div className="order-meta">{date(order.created_at)}</div></div>
              <span className={`status-chip${order.order_status === "PAID" ? " status-chip--paid" : order.order_status === "DELIVERED" ? " status-chip--delivered" : order.order_status === "CANCELLED" ? " status-chip--cancelled" : ""}`}>{statusLabel(order.order_status, t)}</span>
            </div>
            <div className="order-items">
              {order.items.map((item) => <div className="order-item" key={`${item.product_id}-${item.batch_id}`}>
                <span>{item.product_name} × {item.quantity}{item.harvest_date && ` · ${String(item.harvest_date).slice(0, 10)}`}</span><strong>{idr(item.subtotal, language)}</strong>
              </div>)}
            </div>
            <div className="order-card__foot">
              <strong>{t.amount}: {idr(order.total_amount, language)}</strong>
              <div className="order-actions">
                {user.role === "BUYER" && order.order_status === "PENDING" && <button className="button button--danger button--small" disabled={busyOrder === order.order_id} onClick={() => updateStatus(order, "CANCELLED")}>{t.cancel}</button>}
                {user.role === "FARMER" && order.order_status === "PENDING" && <button className="button button--small" disabled={busyOrder === order.order_id} onClick={() => updateStatus(order, "PAID")}>{t.markPaid}</button>}
                {user.role === "FARMER" && order.order_status === "PAID" && <button className="button button--small" disabled={busyOrder === order.order_id} onClick={() => updateStatus(order, "DELIVERED")}>{t.markDelivered}</button>}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function FarmerDashboard({ token, user, language, t, notify, onOrders, onRefreshCatalog }) {
  const [farm, setFarm] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [ordersLoaded, setOrdersLoaded] = useState(false);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState("");
  const [newProduct, setNewProduct] = useState({ product_name: "", category_id: "1", price: "", stock_quantity: "0", weight_kg: "" });

  const reload = useCallback(async () => {
    try {
      const [farmData, productData, categoryData] = await Promise.all([
        api("/farmer/farm", { token }), api("/farmer/products", { token }), api("/categories"),
      ]);
      setFarm(farmData);
      setProducts(productData);
      setCategories(categoryData);
      setError("");
    } catch (requestError) { setError(requestError.message); }
  }, [token]);
  useEffect(() => { reload(); }, [reload]);

  async function saveFarm(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const body = Object.fromEntries(formData.entries());
    try {
      await api("/farmer/farm", { token, method: "PUT", body: JSON.stringify(body) });
      await reload();
      notify(t.profileSaved);
    } catch (requestError) { setError(requestError.message); }
  }

  async function createProduct(event) {
    event.preventDefault();
    try {
      await api("/farmer/products", { token, method: "POST", body: JSON.stringify(newProduct) });
      setNewProduct({ product_name: "", category_id: "1", price: "", stock_quantity: "0", weight_kg: "" });
      await reload();
      notify(t.productSaved);
    } catch (requestError) { setError(requestError.message); }
  }

  async function saveProduct(productId, body) {
    try {
      await api(`/farmer/products/${productId}`, { token, method: "PATCH", body: JSON.stringify(body) });
      await reload();
      notify(t.productSaved);
    } catch (requestError) { setError(requestError.message); }
  }

  async function createBatch(productId, body, form) {
    try {
      await api(`/farmer/products/${productId}/batches`, { token, method: "POST", body: JSON.stringify(body) });
      form.reset();
      await reload();
      notify(t.stockUpdated);
    } catch (requestError) { setError(requestError.message); }
  }

  async function updateBatch(batchId, body) {
    try {
      await api(`/farmer/batches/${batchId}`, { token, method: "PATCH", body: JSON.stringify(body) });
      await reload();
      notify(t.stockUpdated);
    } catch (requestError) { setError(requestError.message); }
  }

  const eggCategory = (categoryId) => [1, 2, 3].includes(Number(categoryId));
  const productCount = products.length;
  const totalStock = products.reduce((sum, product) => sum + Number(product.stock_quantity), 0);
  const activeBatches = products.reduce((sum, product) => sum + product.batches.filter((batch) => batch.status !== "EXPIRED").length, 0);
  const impactMetrics = useMemo(() => getFarmerImpactMetrics(orders), [orders]);
  const formatMetricCount = (value) => Number(value).toLocaleString(language === "ID" ? "id-ID" : "en-US");
  const handleOrdersLoaded = useCallback((loadedOrders) => {
    setOrders(loadedOrders);
    setOrdersLoaded(true);
  }, []);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="dashboard-layout">
      <aside className="panel dashboard-sidebar">
        <div className="sidebar-kicker">{t.farmerRole}</div>
        <div className="sidebar-title">{t.farmerDashboardTitle}</div>
        <button className="button button--outline button--small" style={{ width: "100%" }} onClick={onOrders}><PackageCheck size={14} />{t.openOrders}</button>
        <p className="location-status" style={{ marginTop: 13 }}>{t.freshnessTip}</p>
      </aside>
      <main className="dashboard-main">
        {error && <div className="alert" style={{ marginBottom: 12 }}>{error}</div>}
        <section className="impact-summary" aria-labelledby="impact-summary-title">
          <h2 id="impact-summary-title">{t.impactSummaryTitle}</h2>
          <div className="impact-grid">
            <article className="panel impact-card">
              <span className="impact-card__icon impact-card__icon--revenue"><PackageCheck size={19} /></span>
              <div className="impact-card__content">
                <h3>{t.impactRevenueTitle}</h3>
                <strong>{ordersLoaded ? idr(impactMetrics.completedRevenue, language) : "—"}</strong>
                <p>{ordersLoaded ? `${formatMetricCount(impactMetrics.completedOrders)} ${t.impactRevenueBasis}` : t.metricsLoading}</p>
              </div>
            </article>
            <article className="panel impact-card">
              <span className="impact-card__icon impact-card__icon--eggs"><Egg size={19} /></span>
              <div className="impact-card__content">
                <h3>{t.impactEggTitle}</h3>
                <strong>{ordersLoaded ? formatMetricCount(impactMetrics.rescuedDiscountEggUnits) : "—"}</strong>
                <p>{t.impactEggBasis}</p>
              </div>
            </article>
            <article className="panel impact-card">
              <span className="impact-card__icon impact-card__icon--buyers"><UserRound size={19} /></span>
              <div className="impact-card__content">
                <h3>{t.impactBuyerTitle}</h3>
                <strong>{ordersLoaded ? formatMetricCount(impactMetrics.uniqueBuyers) : "—"}</strong>
                <p>{t.impactBuyerBasis}</p>
              </div>
            </article>
          </div>
        </section>
        <div className="stat-grid">
          <div className="panel stat-card"><div className="stat-label">{t.products}</div><div className="stat-value">{productCount}</div></div>
          <div className="panel stat-card"><div className="stat-label">{t.currentStock}</div><div className="stat-value">{totalStock}</div></div>
          <div className="panel stat-card"><div className="stat-label">{t.batch}</div><div className="stat-value">{activeBatches}</div></div>
        </div>
        <section className="panel manager-card">
          <h3>{t.farmProfile}</h3>
          {farm && <>
            <FarmLocationPicker location={{ lat: Number(farm.lat), lng: Number(farm.lng) }} onSelect={(point) => setFarm((old) => ({ ...old, ...point }))} language={language} />
            <form className="profile-grid" onSubmit={saveFarm}>
              <input className="field" name="farm_name" aria-label={t.farmName} required defaultValue={farm.farm_name} />
              <input className="field" name="address" aria-label={t.address} required defaultValue={farm.address} />
              <input className="field" name="lat" aria-label="Latitude" type="number" step="any" min="-90" max="90" required value={farm.lat} onChange={(event) => setFarm((old) => ({ ...old, lat: Number(event.target.value) }))} />
              <input className="field" name="lng" aria-label="Longitude" type="number" step="any" min="-180" max="180" required value={farm.lng} onChange={(event) => setFarm((old) => ({ ...old, lng: Number(event.target.value) }))} />
              <button className="button button--small full-width" type="submit">{t.saveProfile}</button>
            </form>
          </>}
        </section>
        <section className="panel manager-card" style={{ marginTop: 13 }}>
          <h3>{t.newProduct}</h3>
          <form className="inline-form" onSubmit={createProduct}>
            <input className="field" placeholder={t.productName} required value={newProduct.product_name} onChange={(event) => setNewProduct({ ...newProduct, product_name: event.target.value })} />
            <select className="field" aria-label={t.category} value={newProduct.category_id} onChange={(event) => setNewProduct({ ...newProduct, category_id: event.target.value })}>
              {categories.map((category) => <option key={category.category_id} value={category.category_id}>{categoryName(category.category_name, language)}</option>)}
            </select>
            <input className="field" placeholder={t.price} type="number" min="1" step="1" required value={newProduct.price} onChange={(event) => setNewProduct({ ...newProduct, price: event.target.value })} />
            {Number(newProduct.category_id) === 4 && <>
              <input className="field" placeholder={t.weight} type="number" min="0.01" step="0.01" required value={newProduct.weight_kg} onChange={(event) => setNewProduct({ ...newProduct, weight_kg: event.target.value })} />
              <input className="field" placeholder={t.startStock} type="number" min="0" step="1" required value={newProduct.stock_quantity} onChange={(event) => setNewProduct({ ...newProduct, stock_quantity: event.target.value })} />
            </>}
            <button className="button button--small" type="submit">{t.create}</button>
          </form>
          <p className="location-status">{t.freshnessTip}</p>
        </section>
        <h2 className="subsection-title">{t.productManagement}</h2>
        <div className="manager-grid">
          {products.map((product) => <ProductEditor key={product.product_id} product={product} language={language} t={t} isEgg={eggCategory(product.category_id)} today={today} onSave={saveProduct} onCreateBatch={createBatch} onUpdateBatch={updateBatch} />)}
          {!products.length && <div className="empty-state"><Store size={26} /><h3>{language === "ID" ? "Belum ada produk" : "No products yet"}</h3><p>{language === "ID" ? "Tambahkan produk untuk mulai menawarkan stok." : "Add a product to start listing your stock."}</p></div>}
        </div>
        <section id="incoming-orders" className="farmer-orders">
          <OrdersPanel token={token} user={user} language={language} t={t} notify={notify} onRefreshCatalog={onRefreshCatalog} onOrdersLoaded={handleOrdersLoaded} heading={t.manageOrders} />
        </section>
      </main>
    </div>
  );
}

function ProductEditor({ product, language, t, isEgg, today, onSave, onCreateBatch, onUpdateBatch }) {
  const [name, setName] = useState(product.product_name);
  const [price, setPrice] = useState(product.price);
  const [stock, setStock] = useState(product.stock_quantity);
  const batchLabel = (batch) => batch.status === "FRESH" ? t.fresh : batch.status === "DISCOUNTED" ? t.promo : batch.status === "EXPIRED" ? t.expired : batch.status;
  return (
    <article className="panel manager-card">
      <div className="manager-card__top">
        <div><h3>{product.product_name}</h3><p>{categoryName(product.category_name, language)} · {t.currentStock}: {product.stock_quantity}{product.weight_kg ? ` · ${Number(product.weight_kg).toFixed(2)} kg` : ""}</p></div>
        {isEgg && <span className="fresh-badge">{product.batches.length} {t.batch}</span>}
      </div>
      <form className="inline-form" onSubmit={(event) => { event.preventDefault(); onSave(product.product_id, { product_name: name, price: Number(price), ...(isEgg ? {} : { stock_quantity: Number(stock) }) }); }}>
        <input className="field" aria-label={t.productName} value={name} onChange={(event) => setName(event.target.value)} />
        <input className="field" aria-label={t.price} type="number" min="1" step="1" value={price} onChange={(event) => setPrice(event.target.value)} />
        {!isEgg && <input className="field" aria-label={t.currentStock} type="number" min="0" step="1" value={stock} onChange={(event) => setStock(event.target.value)} />}
        <button className="button button--outline button--small" type="submit">{t.save}</button>
      </form>
      {isEgg && <>
        <div className="batch-list">
          {product.batches.map((batch) => <BatchEditor key={batch.batch_id} batch={batch} label={batchLabel(batch)} t={t} onSave={(body) => onUpdateBatch(batch.batch_id, body)} />)}
          {!product.batches.length && <div className="location-status">{t.noBatches}</div>}
        </div>
        <form className="inline-form" onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const data = new FormData(form);
          onCreateBatch(product.product_id, {
            harvest_date: data.get("harvest_date"),
            quantity: Number(data.get("quantity")),
            discount_rate: Number(data.get("discount_rate")),
          }, form);
        }}>
          <input className="field" aria-label={t.harvestDate} type="date" name="harvest_date" required max={today} defaultValue={today} />
          <input className="field" aria-label={t.quantity} type="number" name="quantity" min="1" step="1" placeholder={t.quantity} required />
          <input className="field" aria-label={t.discount} type="number" name="discount_rate" min="0" max="100" step="1" placeholder={`${t.discount} 0–100`} defaultValue="15" required />
          <button className="button button--small" type="submit">{t.addBatch}</button>
        </form>
      </>}
    </article>
  );
}

function BatchEditor({ batch, label, t, onSave }) {
  const [quantity, setQuantity] = useState(batch.current_quantity);
  const [initial, setInitial] = useState(batch.initial_quantity);
  const [discount, setDiscount] = useState(batch.discount_rate);
  return (
    <form className="batch-row" onSubmit={(event) => { event.preventDefault(); onSave({ current_quantity: Number(quantity), initial_quantity: Number(initial), discount_rate: Number(discount) }); }}>
      <div className="batch-row__info">
        <strong>{String(batch.harvest_date).slice(0, 10)}</strong> · {label}<br />{batch.age_days} {t.days}
      </div>
      <input className="field" type="number" aria-label={`${t.currentStock} ${batch.batch_id}`} min="0" value={quantity} onChange={(event) => setQuantity(event.target.value)} />
      <input className="field" type="number" aria-label={`${t.startStock} ${batch.batch_id}`} min={quantity} value={initial} onChange={(event) => setInitial(event.target.value)} />
      <input className="field" type="number" aria-label={`${t.discount} ${batch.batch_id}`} min="0" max="100" value={discount} onChange={(event) => setDiscount(event.target.value)} />
      <button className="button button--outline button--small" type="submit"><Check size={13} />{t.save}</button>
    </form>
  );
}

export default function App() {
  const [language, setLanguage] = useState(() => localStorage.getItem("kegg-language") || "ID");
  const t = translations[language] || translations.ID;
  const [token, setToken] = useState(() => localStorage.getItem("kegg-token"));
  const [user, setUser] = useState(readStoredUser);
  const [authMode, setAuthMode] = useState(null);
  const [authInitialRole, setAuthInitialRole] = useState("BUYER");
  const [view, setView] = useState(() => readStoredUser()?.role === "FARMER" ? "farmer" : "market");
  const [farms, setFarms] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [savedBuyerLocation, setSavedBuyerLocation] = useState(() => getSavedBuyerLocation(readStoredUser()));
  const [location, setLocation] = useState(() => getSavedBuyerLocation(readStoredUser()));
  const [radiusKm, setRadiusKm] = useState(10);
  const [categoryId, setCategoryId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [cart, setCart] = useState(() => readStoredCart(readStoredUser()?.user_id));
  const [cartOpen, setCartOpen] = useState(false);
  const [cartStockError, setCartStockError] = useState("");
  const [cartStockChecking, setCartStockChecking] = useState(false);
  const [selectedFarm, setSelectedFarm] = useState(null);
  const [selectedFarmId, setSelectedFarmId] = useState(null);
  const [pendingAdd, setPendingAdd] = useState(null);
  const [toast, setToast] = useState("");
  const [placingOrder, setPlacingOrder] = useState(false);
  const [cartBounceKey, setCartBounceKey] = useState(0);

  useEffect(() => { localStorage.setItem("kegg-language", language); document.documentElement.lang = language.toLowerCase(); }, [language]);
  useEffect(() => {
    localStorage.setItem(cartStorageKey(user?.user_id), JSON.stringify(cart));
  }, [cart, user?.user_id]);
  useEffect(() => {
    if (!token || user?.role !== "BUYER") return undefined;
    let active = true;
    const storedLocation = getSavedBuyerLocation(readStoredUser());
    if (storedLocation) {
      setSavedBuyerLocation(storedLocation);
      setLocation((current) => current || storedLocation);
      return () => { active = false; };
    }

    api("/auth/me", { token }).then(({ user: profile }) => {
      if (!active) return;
      localStorage.setItem("kegg-user", JSON.stringify(profile));
      setUser(profile);
      const profileLocation = getSavedBuyerLocation(profile);
      setSavedBuyerLocation(profileLocation);
      if (profileLocation) setLocation((current) => current || profileLocation);
    }).catch((requestError) => {
      if (active) setError(requestError.message);
    });
    return () => { active = false; };
  }, [token, user?.role]);
  const notify = useCallback((message) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 3200);
  }, []);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError("");
    const params = {
      ...(location ? { lat: location.lat, lng: location.lng, radiusKm } : {}),
      ...(categoryId ? { categoryId } : {}),
    };
    const query = queryString(params);
    const productQuery = queryString({ ...params, ...(selectedFarmId ? { farmId: selectedFarmId } : {}) });
    try {
      const [farmRows, productRows, categoryRows] = await Promise.all([
        api(`/farms${query ? `?${query}` : ""}`),
        api(`/products${productQuery ? `?${productQuery}` : ""}`),
        api("/categories"),
      ]);
      setFarms(farmRows);
      setProducts(productRows);
      setCategories(categoryRows);
    } catch (requestError) {
      setError(requestError.message);
    } finally { setLoading(false); }
  }, [location, radiusKm, categoryId, selectedFarmId]);
  useEffect(() => { loadCatalog(); }, [loadCatalog]);

  function authenticated(result) {
    const buyerLocation = getSavedBuyerLocation(result.user);
    localStorage.setItem("kegg-token", result.token);
    localStorage.setItem("kegg-user", JSON.stringify(result.user));
    setToken(result.token);
    setCart(result.user.role === "BUYER" ? readStoredCart(result.user.user_id) : []);
    setUser(result.user);
    setSavedBuyerLocation(buyerLocation);
    setLocation(buyerLocation);
    setView(result.user.role === "FARMER" ? "farmer" : "market");
    setAuthMode(null);
    notify(language === "ID" ? `Selamat datang, ${result.user.full_name}.` : `Welcome, ${result.user.full_name}.`);
  }

  function signOut() {
    localStorage.removeItem("kegg-token");
    localStorage.removeItem("kegg-user");
    setToken(null);
    setUser(null);
    setLocation(null);
    setSavedBuyerLocation(null);
    setCart([]);
    setCartOpen(false);
    setSelectedFarm(null);
    setSelectedFarmId(null);
    setView("market");
  }

  function openRegistration(role) {
    setAuthInitialRole(role);
    setAuthMode("register");
  }

  function openFarmDetails(farm) {
    setSelectedFarm(farm);
    setSelectedFarmId(farm.farm_id);
    setCategoryId("");
    setView("market");
  }

  function closeFarmDetails() {
    setSelectedFarm(null);
    setSelectedFarmId(null);
  }

  function requestGps() {
    if (!navigator.geolocation) { notify(t.noGps); return; }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({ lat: position.coords.latitude, lng: position.coords.longitude });
        notify(language === "ID" ? "Lokasi GPS berhasil digunakan." : "GPS location selected.");
      },
      () => notify(t.gpsError),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );
  }

  function restoreSavedBuyerLocation() {
    if (savedBuyerLocation) setLocation(savedBuyerLocation);
  }

  function openAddQuantity(product, batch) {
    if (!user || user.role !== "BUYER") {
      notify(t.authRequired);
      if (!token) setAuthMode("login");
      return;
    }
    if (getRemainingCartStock(cart, product, batch) <= 0) {
      notify(t.stockLimitReached);
      return;
    }
    setPendingAdd({ product, batch });
  }

  function addToCart(product, batch, quantity) {
    const availableStock = getRemainingCartStock(cart, product, batch);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > availableStock) {
      notify(t.stockLimitReached);
      return;
    }
    const key = `${product.product_id}:${batch?.batch_id ?? "live"}`;
    const productStockLimit = Number(product.stock_quantity ?? product.available_quantity);
    const batchAge = batch?.age_days ?? batch?.ageDays;
    const batchLabel = batch
      ? `${String(batch.harvest_date).slice(0, 10)} · ${batchAge} ${(batchAge === 1 ? t.day : t.days)}`
      : t.livePoultry;
    setCart((old) => {
      const existing = old.find((line) => line.key === key);
      const nextLines = existing
        ? old.map((line) => line.key === key
          ? {
            ...line, quantity: line.quantity + quantity, product_stock_limit: productStockLimit,
            batch_stock_limit: batch ? Number(batch.current_quantity) : null,
            product_name: product.product_name, farm_name: product.farm_name,
            unit_price: batch?.unit_price ?? product.price, batch_label: batchLabel,
          }
          : line)
        : [...old, {
        key, farm_id: product.farm_id, product_id: product.product_id,
        batch_id: batch?.batch_id ?? null, quantity,
        product_stock_limit: productStockLimit,
        batch_stock_limit: batch ? Number(batch.current_quantity) : null,
        product_name: product.product_name, farm_name: product.farm_name,
        unit_price: batch?.unit_price ?? product.price,
        batch_label: batchLabel,
      }];
      return withCartStockLimits(nextLines);
    });
    setCartBounceKey((key) => key + 1);
    setPendingAdd(null);
    notify(language === "ID" ? "Ditambahkan ke keranjang." : "Added to cart.");
  }

  function changeCartQuantity(key, quantity) {
    const requested = Number(quantity);
    if (!Number.isInteger(requested) || requested < 1) return;
    setCart((old) => withCartStockLimits(old.map((line) => {
      if (line.key !== key) return line;
      const nextQuantity = requested < line.quantity
        ? requested
        : Math.min(requested, line.stock_limit);
      return { ...line, quantity: nextQuantity };
    })));
  }

  function removeCartItem(key) {
    setCart((old) => old.filter((line) => line.key !== key));
  }

  async function refreshCartAvailability(lines = cart) {
    if (!lines.length) return true;
    const farmIds = [...new Set(lines.map((line) => line.farm_id))];
    const productRows = await Promise.all(farmIds.map((farmId) => api(`/products?${queryString({ farmId })}`)));
    const productsById = new Map(productRows.flat().map((product) => [product.product_id, product]));
    const freshCart = lines.map((line) => {
      const product = productsById.get(line.product_id);
      const batch = line.batch_id == null
        ? null
        : product?.batches.find((row) => row.batch_id === line.batch_id);
      const batchAge = batch?.age_days ?? batch?.ageDays;
      return {
        ...line,
        product_stock_limit: product ? Number(product.stock_quantity) : 0,
        batch_stock_limit: line.batch_id == null ? null : batch ? Number(batch.current_quantity) : 0,
        product_name: product?.product_name || line.product_name,
        farm_name: product?.farm_name || line.farm_name,
        unit_price: batch?.unit_price ?? product?.price ?? line.unit_price,
        batch_label: batch
          ? `${String(batch.harvest_date).slice(0, 10)} · ${batchAge} ${batchAge === 1 ? t.day : t.days}`
          : line.batch_id == null ? t.livePoultry : line.batch_label,
      };
    });
    const cartWithCurrentStock = withCartStockLimits(freshCart);
    setCart(cartWithCurrentStock);
    setCartStockError("");
    return cartWithCurrentStock.every((line) => line.stock_limit > 0 && line.quantity <= line.stock_limit);
  }

  async function openCart() {
    setCartOpen(true);
    setCartStockError("");
    if (!cart.length) return;
    setCartStockChecking(true);
    try {
      await refreshCartAvailability();
    } catch (requestError) {
      setCartStockError(requestError.message);
    } finally {
      setCartStockChecking(false);
    }
  }

  const cartTotal = useMemo(() => cart.reduce((sum, line) => sum + line.quantity * line.unit_price, 0), [cart]);
  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0);

  async function placeOrder() {
    if (!cart.length) { notify(t.cartEmpty); return; }
    if (!token || user?.role !== "BUYER") { setAuthMode("login"); return; }
    setPlacingOrder(true);
    try {
      const available = await refreshCartAvailability();
      if (!available) {
        notify(t.staleStock);
        return;
      }
      const farmGroups = groupCartLinesByFarm(cart);
      const completedFarmIds = new Set();
      for (const { farm_id: farmId, lines } of farmGroups) {
        try {
          await api("/orders", {
            token, method: "POST",
            body: JSON.stringify({
              farm_id: farmId,
              items: lines.map(({ product_id, batch_id, quantity }) => ({ product_id, batch_id, quantity })),
            }),
          });
          completedFarmIds.add(String(farmId));
        } catch (orderError) {
          const remainingLines = cart.filter((line) => !completedFarmIds.has(String(line.farm_id)));
          setCart(remainingLines);
          setCartOpen(true);
          if (remainingLines.length) {
            try {
              await refreshCartAvailability(remainingLines);
            } catch (stockError) {
              setCartStockError(stockError.message);
            }
          }
          if (completedFarmIds.size) {
            notify(`${t.partialCheckout} ${orderError.message}`);
          } else if (orderError.status === 409) {
            notify(t.staleStock);
          } else {
            notify(orderError.message);
          }
          return;
        }
      }
      setCart([]);
      setCartOpen(false);
      notify(t.orderSuccess);
      await loadCatalog();
      setView("orders");
    } catch (requestError) {
      if (requestError.status === 409) {
        try {
          await refreshCartAvailability();
        } catch (stockError) {
          setCartStockError(stockError.message);
        }
        setCartOpen(true);
        notify(t.staleStock);
      } else {
        notify(requestError.message);
      }
    } finally { setPlacingOrder(false); }
  }

  const isFarmer = user?.role === "FARMER";
  const isBuyer = user?.role === "BUYER";
  return (
    <div className={`app-shell${isFarmer ? " app-shell--farmer" : ""}`}>
      <header className={`topbar${isFarmer ? " topbar--farmer" : ""}`}>
        <div className="topbar__inner">
          <a className="brand" href="#" onClick={(event) => { event.preventDefault(); setView("market"); }}>
            <span className="brand-mark"><Egg className="brand-mark__egg motion-reduce:animate-none" size={22} fill="#ffcf00" strokeWidth={1.8} /></span>
            <span><span className="brand-name">KampungEgg Finder</span><br /><span className="brand-subtitle">Local farm · fresh table</span></span>
          </a>
          <nav className="nav-links" aria-label="Primary">
            {!isFarmer && <>
              <a href="#map" onClick={() => setView("market")}>{t.navMap}</a>
              <a href="#products" onClick={() => setView("market")}>{t.navProducts}</a>
            </>}
            {isBuyer && <button className="nav-action" onClick={() => setView("orders")}>{t.navOrders}</button>}
            {isFarmer && <>
              <button className="nav-action" onClick={() => setView("farmer")}>{t.navFarmer}</button>
              <button className="nav-action" onClick={() => document.getElementById("incoming-orders")?.scrollIntoView({ behavior: "smooth" })}>{t.manageOrders}</button>
            </>}
          </nav>
          <div className="nav-right">
            <div className="lang-toggle" aria-label={t.language}>
              <Languages size={14} /><button className={language === "ID" ? "active" : ""} onClick={() => setLanguage("ID")}>ID</button>
              <span>|</span><button className={language === "EN" ? "active" : ""} onClick={() => setLanguage("EN")}>EN</button>
            </div>
            {user ? <>
              <span className={`role-badge${isFarmer ? " role-badge--farmer" : " role-badge--buyer"}`}>
                {isFarmer ? <Bird size={13} /> : <ShoppingBasket size={13} />}{isFarmer ? t.farmerMode : t.buyerMode}
              </span>
              {isBuyer && <button className="button button--outline button--small cart-nav-button" onClick={openCart} aria-label={`${t.cart} (${cartCount})`}>
                <span key={`cart-icon-${cartBounceKey}`} className={`cart-nav-bounce${cartBounceKey ? " cart-bounce" : ""}`}>
                  <ShoppingBasket size={15} />
                </span>
                <span>{t.cart}</span>
                <b key={`cart-count-${cartBounceKey}`} className={`cart-count${cartBounceKey ? " cart-bounce cart-bounce--delay" : ""}`}>{cartCount}</b>
              </button>}
              <button className="button button--outline button--small" title={user.full_name} onClick={signOut}><LogOut size={14} />{t.logout}</button>
            </> : <button className="button button--small" onClick={() => { setAuthMode("login"); }}><LogIn size={14} />{t.login}</button>}
          </div>
        </div>
      </header>

      <main className="page-container">
        {view === "market" && <>
          <section className="hero">
            <div className="hero-decorations" aria-hidden="true">
              <svg className="hero-decoration hero-decoration--egg float-slow opacity-10 motion-reduce:animate-none" viewBox="0 0 48 56">
                <path d="M24 3C14 3 6 22 6 35a18 18 0 0 0 36 0C42 22 34 3 24 3Z" fill="none" stroke="currentColor" strokeWidth="2" />
                <path d="M16 34c2 4 5 6 9 6" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
              </svg>
              <svg className="hero-decoration hero-decoration--leaf float-slow opacity-10 motion-reduce:animate-none" viewBox="0 0 64 64">
                <path d="M53 10C31 10 12 17 10 37c-1 10 6 17 16 16 20-2 27-21 27-43Z" fill="none" stroke="currentColor" strokeWidth="2.5" />
                <path d="M13 51 46 18M26 38l-1-12m12 1 11-1" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
              </svg>
              <svg className="hero-decoration hero-decoration--feather float-slow opacity-15 motion-reduce:animate-none" viewBox="0 0 64 64">
                <path d="M52 9C31 10 14 22 13 41c0 8 5 13 13 11 19-4 26-23 26-43Z" fill="none" stroke="currentColor" strokeWidth="2.5" />
                <path d="m9 56 34-36M23 41l-8-7m19-1 10-7m-19 20 1 9" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
              </svg>
              <svg className="hero-decoration hero-decoration--small-egg float-slow opacity-10 motion-reduce:animate-none" viewBox="0 0 48 56">
                <path d="M24 3C14 3 6 22 6 35a18 18 0 0 0 36 0C42 22 34 3 24 3Z" fill="none" stroke="currentColor" strokeWidth="2" />
              </svg>
            </div>
            <div className="hero__content">
              <div className="eyebrow">{t.heroKicker}</div>
              <h1>{t.heroTitle}</h1>
              <p>{t.heroBody}</p>
              <div className="hero-points">
                <span className="hero-pill"><Sprout size={14} />{t.chipLocal}</span>
                <span className="hero-pill"><ShieldCheck size={14} />{t.chipFresh}</span>
                <span className="hero-pill"><Leaf size={14} />{t.chipPromo}</span>
              </div>
              {!user && <div className="hero-role-cards">
                <RoleChoice role="BUYER" title={t.buyerCardTitle} description={t.buyerCardBody} Icon={ShoppingBasket} onSelect={() => openRegistration("BUYER")} />
                <RoleChoice role="FARMER" title={t.farmerCardTitle} description={t.farmerCardBody} Icon={Bird} onSelect={() => openRegistration("FARMER")} />
              </div>}
            </div>
          </section>

          <section id="map">
            <div className="section-heading"><div><h2>{t.mapTitle}</h2><p>{t.mapSub}</p></div><span className="count-pill">{farms.length} {language === "ID" ? "peternak" : "farms"}</span></div>
            <div className="content-grid">
              <div className="panel map-panel"><MapPanel farms={farms} location={location} savedLocation={savedBuyerLocation} onSelect={setLocation} language={language} t={t} selectedFarmId={selectedFarmId} onOpenFarm={openFarmDetails} /></div>
              <div className="panel search-panel">
                <div className="search-panel__head"><h3>{t.locationLabel}</h3><LocateFixed size={18} color="#00916e" /></div>
                <label className="small-label">{language === "ID" ? "Koordinat" : "Coordinates"}</label>
                <div className="field-row">
                  <input className="field" aria-label="Latitude" placeholder="Latitude" type="number" step="any" value={location?.lat ?? ""} onChange={(event) => setLocation((old) => ({ lat: Number(event.target.value), lng: old?.lng ?? 106.1096 }))} />
                  <input className="field" aria-label="Longitude" placeholder="Longitude" type="number" step="any" value={location?.lng ?? ""} onChange={(event) => setLocation((old) => ({ lat: old?.lat ?? -2.1291, lng: Number(event.target.value) }))} />
                </div>
                <div className="location-actions"><button className="button button--outline button--small" onClick={requestGps}><LocateFixed size={14} />{t.useGps}</button>
                  {location && <button className="button button--outline button--small" onClick={() => setLocation(null)}><X size={14} />{language === "ID" ? "Hapus titik" : "Clear point"}</button>}
                  {savedBuyerLocation && !sameLocation(location, savedBuyerLocation) && (
                    <button className="button button--small" onClick={restoreSavedBuyerLocation}>
                      <MapPin size={14} />{t.useSavedLocation}
                    </button>
                  )}
                </div>
                {savedBuyerLocation && <p className="saved-location-note"><ShieldCheck size={14} />{t.savedLocation}: {savedBuyerLocation.lat.toFixed(5)}, {savedBuyerLocation.lng.toFixed(5)}</p>}
                <p className={`location-status${location ? " location-status--active" : ""}`}>{location ? `${t.locationSet} (${location.lat.toFixed(5)}, ${location.lng.toFixed(5)})` : t.locationUnset}</p>
                <div className="filter-row">
                  <div><label className="small-label">{t.category}</label>
                    <select className="field" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
                      <option value="">{t.allCategories}</option>
                      {categories.map((category) => <option key={category.category_id} value={category.category_id}>{categoryName(category.category_name, language)}</option>)}
                    </select>
                  </div>
                  <div><label className="small-label">{t.radius}</label>
                    <div className="radius-row"><input type="range" min="1" max="50" step="1" value={radiusKm} disabled={!location} onChange={(event) => setRadiusKm(Number(event.target.value))} /><span className="radius-value">{radiusKm} km</span></div>
                  </div>
                </div>
                <div className="map-hint"><CircleHelp size={15} />{t.mapHint}</div>
              </div>
            </div>
          </section>

          <section id="products">
            <div className="section-heading">
              <div><h2>{t.productsTitle}</h2><p>{t.productsSub}</p></div>
              <span className="count-pill">{products.length} {t.available}</span>
            </div>
            {error && <div className="alert" style={{ marginBottom: 13 }}>{error}</div>}
            {loading ? <EggLoading label={t.mapLoading} /> :
              products.length ? <div className="product-grid">
                {products.map((product) => <ProductCard key={product.product_id} product={product} cart={cart} language={language} t={t} onAdd={openAddQuantity} />)}
              </div> : <div className="empty-state"><Search size={28} /><h3>{t.noProductsTitle}</h3><p>{t.noProductsBody}</p></div>}
          </section>
        </>}

        {view === "orders" && isBuyer && token && <OrdersPanel token={token} user={user} language={language} t={t} notify={notify} onRefreshCatalog={loadCatalog} />}
        {view === "farmer" && isFarmer && token && <FarmerDashboard token={token} user={user} language={language} t={t} notify={notify} onOrders={() => document.getElementById("incoming-orders")?.scrollIntoView({ behavior: "smooth" })} onRefreshCatalog={loadCatalog} />}
        {view !== "market" && !user && <div className="empty-state"><UserRound size={30} /><h3>{t.loginTitle}</h3><p>{t.authRequired}</p><button className="button button--small" style={{ marginTop: 13 }} onClick={() => setAuthMode("login")}>{t.login}</button></div>}
      </main>

      <footer className="footer">
        <span>© {new Date().getFullYear()} KampungEgg Finder · Pangkalpinang</span>
        <span>{language === "ID" ? "Segar lokal, lebih dekat." : "Local freshness, closer to you."}</span>
      </footer>
      {selectedFarm && view === "market" && <FarmDetailsModal
        farm={selectedFarm}
        products={products.filter((product) => product.farm_id === selectedFarm.farm_id)}
        cart={cart}
        loading={loading}
        language={language}
        t={t}
        onClose={closeFarmDetails}
        onAdd={openAddQuantity}
      />}
      {pendingAdd && <AddToCartModal
        product={pendingAdd.product}
        batch={pendingAdd.batch}
        availableStock={getRemainingCartStock(cart, pendingAdd.product, pendingAdd.batch)}
        language={language}
        t={t}
        onClose={() => setPendingAdd(null)}
        onConfirm={(quantity) => addToCart(pendingAdd.product, pendingAdd.batch, quantity)}
      />}
      {isBuyer && <CartDrawer
        open={cartOpen}
        cart={cart}
        stockCheckError={cartStockError}
        stockCheckBusy={cartStockChecking}
        language={language}
        t={t}
        busy={placingOrder || cartStockChecking}
        onClose={() => setCartOpen(false)}
        onChangeQuantity={changeCartQuantity}
        onRemove={removeCartItem}
        onCheckout={placeOrder}
      />}
      {authMode && <AuthModal mode={authMode} initialRole={authInitialRole} language={language} t={t} onClose={() => setAuthMode(null)} onAuthenticated={authenticated} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
