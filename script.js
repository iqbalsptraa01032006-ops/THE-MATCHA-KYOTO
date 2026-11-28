/* =========================================
   STATE & INISIALISASI DATA
   ========================================= */
let keranjang = JSON.parse(localStorage.getItem('matchaKyotoCart')) || [];
let riwayatPenjualan = JSON.parse(localStorage.getItem('matchaKyotoSales')) || [];

function simpanKeranjangLocal() {
    localStorage.setItem('matchaKyotoCart', JSON.stringify(keranjang));
}

function escapeHTML(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function formatRupiah(angka) {
    return 'Rp ' + angka.toLocaleString('id-ID');
}

function tampilkanToast(pesan) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.innerText = pesan;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2500);
}

function scrollToSection(id) {
    const target = document.getElementById(id);
    if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
    }
}

/* =========================================
   NAVIGASI MOBILE
   ========================================= */
function toggleMenuMobile() {
    document.getElementById('nav-links').classList.toggle('active');
}

function tutupMenuMobile() {
    document.getElementById('nav-links').classList.remove('active');
}

/* =========================================
   FILTER KATEGORI MENU
   ========================================= */
function filterMenu(kategori, btn) {
    document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
    btn.classList.add('active');

    document.querySelectorAll('.menu-card').forEach(card => {
        if (kategori === 'all' || card.dataset.category === kategori) {
            card.style.display = 'flex';
        } else {
            card.style.display = 'none';
        }
    });
}

/* =========================================
   LOGIKA KERANJANG & PEMESANAN ONLINE
   ========================================= */
function tambahKeKeranjang(nama, harga) {
    const existing = keranjang.find(item => item.nama === nama);
    if (existing) {
        existing.qty += 1;
    } else {
        keranjang.push({ nama, harga, qty: 1 });
    }
    simpanKeranjangLocal();
    renderKeranjang();
    tampilkanToast(`✅ ${nama} masuk ke keranjang`);
}

function ubahQty(index, delta) {
    keranjang[index].qty += delta;
    if (keranjang[index].qty <= 0) {
        keranjang.splice(index, 1);
    }
    simpanKeranjangLocal();
    renderKeranjang();
}

function kosongkanKeranjang() {
    keranjang = [];
    simpanKeranjangLocal();
    renderKeranjang();
}

function renderKeranjang() {
    const container = document.getElementById('cart-items-container');
    let totalQty = 0;
    let totalPrice = 0;

    if (keranjang.length === 0) {
        container.innerHTML = '<p class="empty-state">Keranjang masih kosong. Silakan pilih menu di atas.</p>';
    } else {
        container.innerHTML = '';
        keranjang.forEach((item, index) => {
            const subtotal = item.harga * item.qty;
            totalQty += item.qty;
            totalPrice += subtotal;

            container.innerHTML += `
                <div class="cart-item">
                    <div>
                        <strong>${escapeHTML(item.nama)}</strong>
                        <div class="cart-item-price">${formatRupiah(item.harga)} / item</div>
                    </div>
                    <div class="qty-controls">
                        <button type="button" onclick="ubahQty(${index}, -1)">-</button>
                        <span>${item.qty}</span>
                        <button type="button" onclick="ubahQty(${index}, 1)">+</button>
                    </div>
                </div>
            `;
        });
    }

    document.getElementById('nav-cart-count').innerText = totalQty;
    document.getElementById('cart-total-qty').innerText = `${totalQty} Item`;
    document.getElementById('cart-total-price').innerText = formatRupiah(totalPrice);
}

function prosesPesanOnline(event) {
    event.preventDefault();
    if (keranjang.length === 0) {
        tampilkanToast('⚠️ Pilih minimal 1 menu sebelum mengirim pesanan.');
        return;
    }

    const namaPemesan = document.getElementById('customer-name').value.trim();
    const sugar = document.getElementById('sugar-level').value;
    const metode = document.getElementById('pickup-method').value;
    const catatan = document.getElementById('order-note').value.trim() || '-';

    let rincianMenu = [];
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
    window.open(urlWA, '_blank');

    kosongkanKeranjang();
    document.getElementById('order-form').reset();
}

/* =========================================
   LOGIKA PENCATATAN PENJUALAN HARIAN (POS)
   ========================================= */
function catatPenjualanLangsung(namaMenu, harga) {
    simpanTransaksiPOS(`${namaMenu} (1x)`, 1, harga, 'Booth Langsung');
    tampilkanToast(`💰 Tercatat: ${namaMenu} (+${formatRupiah(harga)})`);
}

function simpanTransaksiPOS(detail, jumlahItem, nominal, sumber) {
    const waktu = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    riwayatPenjualan.unshift({
        id: Date.now(),
        waktu,
        detail,
        jumlahItem,
        nominal,
        sumber
    });
    localStorage.setItem('matchaKyotoSales', JSON.stringify(riwayatPenjualan));
    renderDashboardPenjualan();
}

function hapusTransaksiPOS(id) {
    riwayatPenjualan = riwayatPenjualan.filter(trx => trx.id !== id);
    localStorage.setItem('matchaKyotoSales', JSON.stringify(riwayatPenjualan));
    renderDashboardPenjualan();
}

function resetPenjualanHarian() {
    if (confirm('Apakah Anda yakin ingin menutup buku dan mereset catatan penjualan hari ini menjadi Rp 0?')) {
        riwayatPenjualan = [];
        localStorage.setItem('matchaKyotoSales', JSON.stringify(riwayatPenjualan));
        renderDashboardPenjualan();
        tampilkanToast('🗑️ Catatan penjualan hari ini telah di-reset.');
    }
}

function renderDashboardPenjualan() {
    const tbody = document.getElementById('sales-log-body');
    let totalPendapatan = 0;
    let totalItem = 0;

    if (riwayatPenjualan.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center muted">Belum ada transaksi tercatat hari ini.</td></tr>';
    } else {
        tbody.innerHTML = '';
        riwayatPenjualan.forEach(trx => {
            totalPendapatan += trx.nominal;
            totalItem += trx.jumlahItem;

            const badgeClass = trx.sumber === 'Online WA' ? 'badge-wa' : 'badge-booth';
            tbody.innerHTML += `
                <tr>
                    <td>${trx.waktu}</td>
                    <td><strong>${escapeHTML(trx.detail)}</strong></td>
                    <td><span class="source-badge ${badgeClass}">${trx.sumber}</span></td>
                    <td><strong>${formatRupiah(trx.nominal)}</strong></td>
                    <td><button class="btn-del-row" onclick="hapusTransaksiPOS(${trx.id})">Hapus</button></td>
                </tr>
            `;
        });
    }

    document.getElementById('kpi-revenue').innerText = formatRupiah(totalPendapatan);
    document.getElementById('kpi-transactions').innerText = riwayatPenjualan.length;
    document.getElementById('kpi-cups').innerText = `${totalItem} Item`;
}

function exportLaporanCSV() {
    if (riwayatPenjualan.length === 0) {
        tampilkanToast('⚠️ Belum ada data penjualan untuk diunduh.');
        return;
    }

    let csvRows = ['Waktu,Detail Pesanan,Jumlah Item,Sumber,Nominal'];
    riwayatPenjualan.forEach(row => {
        const detailAman = row.detail.replace(/"/g, '""');
        csvRows.push(`"${row.waktu}","${detailAman}",${row.jumlahItem},"${row.sumber}",${row.nominal}`);
    });

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Laporan_TheMatchaKyoto_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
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

    errorMsg.style.display = 'none';
    inputPass.value = '';
    modal.classList.add('show');
    setTimeout(() => inputPass.focus(), 100);
}

function tutupModalAdmin() {
    document.getElementById('admin-modal').classList.remove('show');
}

function verifikasiAdmin(event) {
    event.preventDefault();
    const inputPass = document.getElementById('admin-password').value;
    const errorMsg = document.getElementById('login-error');

    if (inputPass === PASSWORD_ADMIN) {
        isAdminLoggedIn = true;
        document.getElementById('owner-pos').classList.remove('pos-hidden');
        tutupModalAdmin();
        tampilkanToast('🔓 Akses Admin dibuka');
        scrollToSection('owner-pos');
    } else {
        errorMsg.innerText = 'Password salah. Silakan coba lagi.';
        errorMsg.style.display = 'block';
    }
}

function kunciDashboardPOS() {
    isAdminLoggedIn = false;
    document.getElementById('owner-pos').classList.add('pos-hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    tampilkanToast('🔒 Dashboard Penjualan dikunci');
}

window.addEventListener('click', (e) => {
    const modal = document.getElementById('admin-modal');
    if (e.target === modal) {
        tutupModalAdmin();
    }
});

/* =========================================
   INISIALISASI SAAT HALAMAN DIMUAT
   ========================================= */
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('current-date-display').innerText = new Date().toLocaleDateString('id-ID', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });
    renderKeranjang();
    renderDashboardPenjualan();
});