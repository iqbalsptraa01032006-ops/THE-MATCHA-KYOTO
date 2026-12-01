/* =========================================
   HELPER PENYIMPANAN AMAN (ANTI-CRASH)
   ========================================= */
function ambilDataLocal(kunci, nilaiDefault = []) {
    try {
        const mentah = localStorage.getItem(kunci);
        if (!mentah) return nilaiDefault;
        const hasil = JSON.parse(mentah);
        return Array.isArray(hasil) ? hasil : nilaiDefault;
    } catch (err) {
        console.warn(`Gagal membaca ${kunci}, mereset ke default.`, err);
        return nilaiDefault;
    }
}

function simpanDataLocal(kunci, data) {
    try {
        localStorage.setItem(kunci, JSON.stringify(data));
    } catch (err) {
        console.warn(`Gagal menyimpan ${kunci} ke localStorage.`, err);
    }
}

/* =========================================
   STATE & UTILITAS UMUM
   ========================================= */
let keranjang = ambilDataLocal('matchaKyotoCart', []);
let riwayatPenjualan = ambilDataLocal('matchaKyotoSales', []);
let toastTimer = null;

function escapeHTML(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatRupiah(angka) {
    const num = Number(angka) || 0;
    return 'Rp ' + num.toLocaleString('id-ID');
}

function tampilkanToast(pesan) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = pesan;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.classList.remove('show');
    }, 2600);
}

function scrollToSection(id) {
    const target = document.getElementById(id);
    if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

/* =========================================
   NAVIGASI MOBILE
   ========================================= */
function toggleMenuMobile() {
    const navLinks = document.getElementById('nav-links');
    if (navLinks) {
        navLinks.classList.toggle('active');
    }
}

function tutupMenuMobile() {
    const navLinks = document.getElementById('nav-links');
    if (navLinks) {
        navLinks.classList.remove('active');
    }
}

/* =========================================
   FILTER KATEGORI MENU
   ========================================= */
function filterMenu(kategori, btn) {
    document.querySelectorAll('.tab-btn').forEach((el) => {
        el.classList.remove('active');
    });
    if (btn) {
        btn.classList.add('active');
    }

    document.querySelectorAll('.menu-card').forEach((card) => {
        const cocok = kategori === 'all' || card.dataset.category === kategori;
        card.style.display = cocok ? 'flex' : 'none';
    });
}

/* =========================================
   LOGIKA KERANJANG & PEMESANAN ONLINE
   ========================================= */
function tambahKeKeranjang(nama, harga) {
    const hargaValid = Number(harga) || 0;
    const existing = keranjang.find((item) => item.nama === nama);

    if (existing) {
        existing.qty += 1;
    } else {
        keranjang.push({ nama, harga: hargaValid, qty: 1 });
    }

    simpanDataLocal('matchaKyotoCart', keranjang);
    renderKeranjang();
    tampilkanToast(`✅ ${nama} ditambahkan ke keranjang`);
}

function ubahQty(index, delta) {
    if (!keranjang[index]) return;
    keranjang[index].qty += delta;

    if (keranjang[index].qty <= 0) {
        keranjang.splice(index, 1);
    }

    simpanDataLocal('matchaKyotoCart', keranjang);
    renderKeranjang();
}

function kosongkanKeranjang() {
    if (keranjang.length === 0) return;
    keranjang = [];
    simpanDataLocal('matchaKyotoCart', keranjang);
    renderKeranjang();
    tampilkanToast('🗑️ Keranjang dikosongkan');
}

function renderKeranjang() {
    const container = document.getElementById('cart-items-container');
    const navCount = document.getElementById('nav-cart-count');
    const totalQtyEl = document.getElementById('cart-total-qty');
    const totalPriceEl = document.getElementById('cart-total-price');

    let totalQty = 0;
    let totalPrice = 0;

    if (container) {
        if (keranjang.length === 0) {
            container.innerHTML =
                '<p class="empty-state">Keranjang masih kosong. Silakan pilih menu di atas.</p>';
        } else {
            container.innerHTML = keranjang
                .map((item, index) => {
                    const subtotal = item.harga * item.qty;
                    totalQty += item.qty;
                    totalPrice += subtotal;

                    return `
                        <div class="cart-item">
                            <div>
                                <strong>${escapeHTML(item.nama)}</strong>
                                <div class="cart-item-price">${formatRupiah(item.harga)} / item</div>
                            </div>
                            <div class="qty-controls">
                                <button type="button" onclick="ubahQty(${index}, -1)" aria-label="Kurangi jumlah">-</button>
                                <span>${item.qty}</span>
                                <button type="button" onclick="ubahQty(${index}, 1)" aria-label="Tambah jumlah">+</button>
                            </div>
                        </div>
                    `;
                })
                .join('');
        }
    } else {
        keranjang.forEach((item) => {
            totalQty += item.qty;
            totalPrice += item.harga * item.qty;
        });
    }

    if (navCount) navCount.textContent = totalQty;
    if (totalQtyEl) totalQtyEl.textContent = `${totalQty} Item`;
    if (totalPriceEl) totalPriceEl.textContent = formatRupiah(totalPrice);
}

function prosesPesanOnline(event) {
    if (event) event.preventDefault();

    if (keranjang.length === 0) {
        tampilkanToast('⚠️ Pilih minimal 1 menu sebelum mengirim pesanan.');
        scrollToSection('menu');
        return;
    }

    const inputNama = document.getElementById('customer-name');
    const inputSugar = document.getElementById('sugar-level');
    const inputMetode = document.getElementById('pickup-method');
    const inputNote = document.getElementById('order-note');

    const namaPemesan = inputNama ? inputNama.value.trim() : '';
    if (!namaPemesan) {
        tampilkanToast('⚠️ Mohon isi nama pemesan terlebih dahulu.');
        if (inputNama) inputNama.focus();
        return;
    }

    const sugar = inputSugar ? inputSugar.value : 'Normal Ice & Normal Sugar';
    const metode = inputMetode ? inputMetode.value : 'Ambil di Booth Gelanggang USK';
    const catatan = inputNote && inputNote.value.trim() ? inputNote.value.trim() : '-';

    const rincianMenu = [];
    let totalBayar = 0;
    let totalItem = 0;

    let pesanTeks = `Halo *THE MATCHA KYOTO* 🍵🌸, saya ingin memesan:\n\n`;
    pesanTeks += `Nama: *${namaPemesan}*\n`;
    pesanTeks += `Metode: ${metode}\n`;
    pesanTeks += `Takaran: ${sugar}\n\n`;
    pesanTeks += `*Daftar Pesanan:*\n`;

    keranjang.forEach((item, i) => {
        const sub = item.harga * item.qty;
        totalBayar += sub;
        totalItem += item.qty;
        rincianMenu.push(`${item.nama} (${item.qty}x)`);
        pesanTeks += `${i + 1}. ${item.nama} (${item.qty}x) — ${formatRupiah(sub)}\n`;
    });

    pesanTeks += `\nCatatan: ${catatan}\n`;
    pesanTeks += `*Total Pembayaran: ${formatRupiah(totalBayar)}*`;

    simpanTransaksiPOS(rincianMenu.join(', '), totalItem, totalBayar, 'Online WA');

    const nomorWA = '6289505573854';
    const urlWA = `https://wa.me/${nomorWA}?text=${encodeURIComponent(pesanTeks)}`;

    // Buka di tab baru; jika diblokir pop-up blocker HP, alihkan langsung
    const tabBaru = window.open(urlWA, '_blank', 'noopener,noreferrer');
    if (!tabBaru) {
        window.location.href = urlWA;
    }

    keranjang = [];
    simpanDataLocal('matchaKyotoCart', keranjang);
    renderKeranjang();

    const orderForm = document.getElementById('order-form');
    if (orderForm) orderForm.reset();

    tampilkanToast('📲 Mengarahkan ke WhatsApp...');
}

/* =========================================
   LOGIKA PENCATATAN PENJUALAN HARIAN (POS)
   ========================================= */
function catatPenjualanLangsung(namaMenu, harga) {
    const hargaValid = Number(harga) || 0;
    simpanTransaksiPOS(`${namaMenu} (1x)`, 1, hargaValid, 'Booth Langsung');
    tampilkanToast(`💰 Tercatat: ${namaMenu} (+${formatRupiah(hargaValid)})`);
}

function simpanTransaksiPOS(detail, jumlahItem, nominal, sumber) {
    const waktu = new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit'
    });

    riwayatPenjualan.unshift({
        id: Date.now() + Math.floor(Math.random() * 1000),
        waktu,
        detail,
        jumlahItem: Number(jumlahItem) || 1,
        nominal: Number(nominal) || 0,
        sumber
    });

    simpanDataLocal('matchaKyotoSales', riwayatPenjualan);
    renderDashboardPenjualan();
}

function hapusTransaksiPOS(id) {
    riwayatPenjualan = riwayatPenjualan.filter((trx) => trx.id !== id);
    simpanDataLocal('matchaKyotoSales', riwayatPenjualan);
    renderDashboardPenjualan();
    tampilkanToast('🗑️ Transaksi dihapus');
}

function resetPenjualanHarian() {
    if (riwayatPenjualan.length === 0) {
        tampilkanToast('ℹ️ Belum ada data penjualan untuk di-reset.');
        return;
    }

    if (confirm('Apakah Anda yakin ingin menutup buku dan mereset catatan penjualan hari ini menjadi Rp 0?')) {
        riwayatPenjualan = [];
        simpanDataLocal('matchaKyotoSales', riwayatPenjualan);
        renderDashboardPenjualan();
        tampilkanToast('🗑️ Catatan penjualan hari ini telah di-reset.');
    }
}

function renderDashboardPenjualan() {
    const tbody = document.getElementById('sales-log-body');
    const kpiRev = document.getElementById('kpi-revenue');
    const kpiTrx = document.getElementById('kpi-transactions');
    const kpiCups = document.getElementById('kpi-cups');

    let totalPendapatan = 0;
    let totalItem = 0;

    if (tbody) {
        if (riwayatPenjualan.length === 0) {
            tbody.innerHTML =
                '<tr><td colspan="5" class="text-center muted">Belum ada transaksi tercatat hari ini.</td></tr>';
        } else {
            tbody.innerHTML = riwayatPenjualan
                .map((trx) => {
                    totalPendapatan += trx.nominal;
                    totalItem += trx.jumlahItem;
                    const badgeClass = trx.sumber === 'Online WA' ? 'badge-wa' : 'badge-booth';

                    return `
                        <tr>
                            <td>${escapeHTML(trx.waktu)}</td>
                            <td><strong>${escapeHTML(trx.detail)}</strong></td>
                            <td><span class="source-badge ${badgeClass}">${escapeHTML(trx.sumber)}</span></td>
                            <td><strong>${formatRupiah(trx.nominal)}</strong></td>
                            <td><button type="button" class="btn-del-row" onclick="hapusTransaksiPOS(${trx.id})">Hapus</button></td>
                        </tr>
                    `;
                })
                .join('');
        }
    }

    if (kpiRev) kpiRev.textContent = formatRupiah(totalPendapatan);
    if (kpiTrx) kpiTrx.textContent = riwayatPenjualan.length;
    if (kpiCups) kpiCups.textContent = `${totalItem} Item`;
}

function exportLaporanCSV() {
    if (riwayatPenjualan.length === 0) {
        tampilkanToast('⚠️ Belum ada data penjualan untuk diunduh.');
        return;
    }

    const csvRows = ['Waktu,Detail Pesanan,Jumlah Item,Sumber,Nominal'];
    riwayatPenjualan.forEach((row) => {
        const detailAman = String(row.detail).replace(/"/g, '""');
        csvRows.push(`"${row.waktu}","${detailAman}",${row.jumlahItem},"${row.sumber}",${row.nominal}`);
    });

    // Tambahkan BOM UTF-8 agar rapi saat dibuka di Microsoft Excel
    const blob = new Blob(['\uFEFF' + csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Laporan_TheMatchaKyoto_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    tampilkanToast('📥 Laporan CSV berhasil diunduh');
}

/* =========================================
   LOGIN POP-UP ADMIN POS
   ========================================= */
const PASSWORD_ADMIN = '12345'; // Ganti password admin di sini
let isAdminLoggedIn = false;

function bukaAksesPOS() {
    tutupMenuMobile();

    if (isAdminLoggedIn) {
        scrollToSection('owner-pos');
        return;
    }

    const modal = document.getElementById('admin-modal');
    const inputPass = document.getElementById('admin-password');
    const errorMsg = document.getElementById('login-error');

    if (errorMsg) errorMsg.style.display = 'none';
    if (inputPass) inputPass.value = '';
    if (modal) modal.classList.add('show');

    if (inputPass) {
        setTimeout(() => inputPass.focus(), 100);
    }
}

function tutupModalAdmin() {
    const modal = document.getElementById('admin-modal');
    if (modal) modal.classList.remove('show');
}

function verifikasiAdmin(event) {
    if (event) event.preventDefault();

    const inputPass = document.getElementById('admin-password');
    const errorMsg = document.getElementById('login-error');
    const posSection = document.getElementById('owner-pos');
    const nilaiPass = inputPass ? inputPass.value : '';

    if (nilaiPass === PASSWORD_ADMIN) {
        isAdminLoggedIn = true;
        if (posSection) posSection.classList.remove('pos-hidden');
        tutupModalAdmin();
        tampilkanToast('🔓 Akses Admin dibuka');
        scrollToSection('owner-pos');
    } else if (errorMsg) {
        errorMsg.textContent = 'Password salah. Silakan coba lagi.';
        errorMsg.style.display = 'block';
    }
}

function kunciDashboardPOS() {
    isAdminLoggedIn = false;
    const posSection = document.getElementById('owner-pos');
    if (posSection) posSection.classList.add('pos-hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    tampilkanToast('🔒 Dashboard Penjualan dikunci');
}

/* =========================================
   EVENT LISTENER GLOBAL & INISIALISASI
   ========================================= */
document.addEventListener('click', (e) => {
    // Tutup modal jika klik area gelap di luar kotak modal
    const modal = document.getElementById('admin-modal');
    if (modal && e.target === modal) {
        tutupModalAdmin();
    }

    // Tutup menu mobile jika klik di luar navbar
    const navLinks = document.getElementById('nav-links');
    const menuToggle = document.getElementById('menu-toggle');
    if (
        navLinks &&
        navLinks.classList.contains('active') &&
        !navLinks.contains(e.target) &&
        (!menuToggle || !menuToggle.contains(e.target))
    ) {
        tutupMenuMobile();
    }
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        tutupModalAdmin();
        tutupMenuMobile();
    }
});

document.addEventListener('DOMContentLoaded', () => {
    const dateEl = document.getElementById('current-date-display');
    if (dateEl) {
        dateEl.textContent = new Date().toLocaleDateString('id-ID', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }
    renderKeranjang();
    renderDashboardPenjualan();
});