const API_BASE = "http://127.0.0.1:8000/api";
let currentPage = 1;
const PAGE_LIMIT = 20;

// --- UTILITAS TAMPILAN ---
function showAlert(message, type = "success") {
  const alertBox = document.getElementById("globalAlert");
  alertBox.className = `alert alert-${type}`;
  alertBox.textContent = message;
  alertBox.classList.remove("d-none");
  setTimeout(() => alertBox.classList.add("d-none"), 5000);
}

function formatRupiah(angka) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(angka || 0);
}

// --- CEK KONEKSI BACKEND & DATABASE ---
async function checkHealth() {
  const badge = document.getElementById("dbStatusBadge");
  try {
    const res = await fetch(`${API_BASE}/health`);
    const data = await res.json();
    if (res.ok && data.status === "connected") {
      badge.className = "badge bg-success";
      badge.textContent = `DB Terhubung: ${data.detail.db} (${data.detail.user})`;
    } else {
      throw new Error("Koneksi gagal");
    }
  } catch (err) {
    badge.className = "badge bg-danger";
    badge.textContent = "Backend Offline (Nyalakan Uvicorn Port 8000)";
  }
}

// --- 1. AUTENTIKASI (REGISTER & LOGIN) ---
async function handleRegister(e) {
  e.preventDefault();
  const payload = {
    nama: document.getElementById("regNama").value,
    email: document.getElementById("regEmail").value,
    no_telepon: document.getElementById("regTelp").value,
    kata_sandi: document.getElementById("regPass").value,
    role: document.getElementById("regRole").value,
  };

  try {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Gagal registrasi");

    showAlert(`Registrasi berhasil! ID Anda: ${data.data.id_pengguna}. Silakan login di panel kiri.`, "success");
    document.getElementById("loginEmail").value = payload.email;
    document.getElementById("formRegister").reset();
  } catch (err) {
    showAlert(err.message, "danger");
  }
}

async function handleLogin(e) {
  e.preventDefault();
  const payload = {
    email: document.getElementById("loginEmail").value,
    kata_sandi: document.getElementById("loginPass").value,
  };

  try {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Login gagal");

    const u = data.user;
    document.getElementById("activeUserInfo").textContent = `${u.nama} (${u.role.toUpperCase()})`;
    document.getElementById("btnLogout").classList.remove("d-none");

    document.getElementById("profId").textContent = u.id_pengguna;
    document.getElementById("profNama").textContent = u.nama;
    document.getElementById("profEmail").textContent = u.email;
    document.getElementById("profTelp").textContent = u.no_telepon;
    document.getElementById("profRole").textContent = u.role;
    document.getElementById("profileBox").classList.remove("d-none");

    if (u.role === "penyewa") {
      document.getElementById("bookPenyewa").value = u.id_pengguna;
    } else if (u.role === "pemilik") {
      document.getElementById("propPemilik").value = u.id_pengguna;
    }

    showAlert(`Selamat datang, ${u.nama}!`, "success");
  } catch (err) {
    showAlert(err.message, "danger");
  }
}

function logoutUser() {
  document.getElementById("activeUserInfo").textContent = "Belum Login (Mode Tamu)";
  document.getElementById("btnLogout").classList.add("d-none");
  document.getElementById("profileBox").classList.add("d-none");
  showAlert("Anda telah keluar dari sesi.", "info");
}

// --- 2A. CRUD PROPERTI ---
async function loadProperti() {
  const tbody = document.getElementById("tbodyProperti");
  try {
    const res = await fetch(`${API_BASE}/properti?limit=50`);
    const result = await res.json();
    tbody.innerHTML = "";
    result.data.forEach((p) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><code>${p.id_properti}</code></td>
        <td>${p.id_pemilik}</td>
        <td class="fw-semibold">${p.nama_properti}</td>
        <td>${p.alamat}</td>
        <td><span class="badge bg-secondary">${p.tipe}</span></td>
        <td><span class="badge bg-success">${p.status}</span></td>
        <td>
          <button class="btn btn-xs btn-warning btn-sm py-0 px-2" onclick='editProperti(${JSON.stringify(p)})'>Edit</button>
          <button class="btn btn-xs btn-danger btn-sm py-0 px-2" onclick="deleteProperti('${p.id_properti}')">Hapus</button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-danger text-center">Gagal memuat properti</td></tr>`;
  }
}

function editProperti(p) {
  document.getElementById("editPropId").value = p.id_properti;
  document.getElementById("propPemilik").value = p.id_pemilik;
  document.getElementById("propNama").value = p.nama_properti;
  document.getElementById("propAlamat").value = p.alamat;
  document.getElementById("propTipe").value = p.tipe;
  document.getElementById("btnSaveProp").textContent = "Update";
  document.getElementById("btnSaveProp").className = "btn btn-sm btn-warning w-100";
  document.getElementById("btnCancelProp").classList.remove("d-none");
}

function resetPropertiForm() {
  document.getElementById("editPropId").value = "";
  document.getElementById("propNama").value = "";
  document.getElementById("propAlamat").value = "";
  document.getElementById("btnSaveProp").textContent = "Tambah";
  document.getElementById("btnSaveProp").className = "btn btn-sm btn-primary w-100";
  document.getElementById("btnCancelProp").classList.add("d-none");
}

async function saveProperti(e) {
  e.preventDefault();
  const editId = document.getElementById("editPropId").value;
  const payload = {
    id_pemilik: document.getElementById("propPemilik").value,
    nama_properti: document.getElementById("propNama").value,
    alamat: document.getElementById("propAlamat").value,
    tipe: document.getElementById("propTipe").value,
    status: "Aktif",
  };

  const url = editId ? `${API_BASE}/properti/${editId}` : `${API_BASE}/properti`;
  const method = editId ? "PUT" : "POST";

  try {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Gagal menyimpan properti");

    showAlert(data.pesan, "success");
    resetPropertiForm();
    loadProperti();
  } catch (err) {
    showAlert(err.message, "danger");
  }
}

async function deleteProperti(id) {
  if (!confirm(`Yakin ingin menghapus properti ${id}?`)) return;
  try {
    const res = await fetch(`${API_BASE}/properti/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Gagal menghapus properti");
    showAlert(data.pesan, "warning");
    loadProperti();
  } catch (err) {
    showAlert(err.message, "danger");
  }
}

// --- 2B. CRUD UNIT KAMAR ---
async function loadUnitKamar() {
  const tbody = document.getElementById("tbodyUnit");
  try {
    const res = await fetch(`${API_BASE}/unit-kamar?limit=50`);
    const result = await res.json();
    tbody.innerHTML = "";
    result.data.forEach((u) => {
      const badgeColor = u.status_unit === "Tersedia" ? "bg-success" : "bg-danger";
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><code>${u.id_unit}</code></td>
        <td>${u.nama_properti} (${u.id_properti})</td>
        <td class="fw-semibold">${u.nama_unit}</td>
        <td>${formatRupiah(u.harga_sewa)}</td>
        <td><span class="badge ${badgeColor}">${u.status_unit}</span></td>
        <td>${u.deskripsi_tambahan || "-"}</td>
        <td>
          <button class="btn btn-warning btn-sm py-0 px-2" onclick='editUnit(${JSON.stringify(u)})'>Edit</button>
          <button class="btn btn-danger btn-sm py-0 px-2" onclick="deleteUnit('${u.id_unit}')">Hapus</button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-danger text-center">Gagal memuat unit kamar</td></tr>`;
  }
}

function editUnit(u) {
  document.getElementById("editUnitId").value = u.id_unit;
  document.getElementById("unitPropId").value = u.id_properti;
  document.getElementById("unitNama").value = u.nama_unit;
  document.getElementById("unitHarga").value = u.harga_sewa;
  document.getElementById("unitStatus").value = u.status_unit;
  document.getElementById("unitDeskripsi").value = u.deskripsi_tambahan || "";
  document.getElementById("btnSaveUnit").textContent = "Update";
  document.getElementById("btnSaveUnit").className = "btn btn-sm btn-warning w-100";
  document.getElementById("btnCancelUnit").classList.remove("d-none");
}

function resetUnitForm() {
  document.getElementById("editUnitId").value = "";
  document.getElementById("unitNama").value = "";
  document.getElementById("unitHarga").value = "";
  document.getElementById("unitDeskripsi").value = "";
  document.getElementById("btnSaveUnit").textContent = "Tambah";
  document.getElementById("btnSaveUnit").className = "btn btn-sm btn-primary w-100";
  document.getElementById("btnCancelUnit").classList.add("d-none");
}

async function saveUnitKamar(e) {
  e.preventDefault();
  const editId = document.getElementById("editUnitId").value;
  const payload = {
    id_properti: document.getElementById("unitPropId").value,
    nama_unit: document.getElementById("unitNama").value,
    harga_sewa: parseFloat(document.getElementById("unitHarga").value),
    status_unit: document.getElementById("unitStatus").value,
    deskripsi_tambahan: document.getElementById("unitDeskripsi").value || null,
  };

  const url = editId ? `${API_BASE}/unit-kamar/${editId}` : `${API_BASE}/unit-kamar`;
  const method = editId ? "PUT" : "POST";

  try {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Gagal menyimpan unit kamar");

    showAlert(data.pesan, "success");
    resetUnitForm();
    loadUnitKamar();
  } catch (err) {
    showAlert(err.message, "danger");
  }
}

async function deleteUnit(id) {
  if (!confirm(`Yakin ingin menghapus unit kamar ${id}?`)) return;
  try {
    const res = await fetch(`${API_BASE}/unit-kamar/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Gagal menghapus unit kamar");
    showAlert(data.pesan, "warning");
    loadUnitKamar();
  } catch (err) {
    showAlert(err.message, "danger");
  }
}

// --- 3. PENCARIAN & PAGINASI TABEL BESAR (>= 1 JUTA BARIS) ---
async function searchPembayaran(page = 1) {
  currentPage = page;
  const tbody = document.getElementById("tbodyPembayaran");
  const params = new URLSearchParams({ page: currentPage, limit: PAGE_LIMIT });

  const status = document.getElementById("filterStatusBayar").value;
  const metode = document.getElementById("filterMetodeBayar").value;
  const minNom = document.getElementById("filterMinNominal").value;
  const maxNom = document.getElementById("filterMaxNominal").value;
  const tgl = document.getElementById("filterTanggalBayar").value;

  if (status) params.append("status_bayar", status);
  if (metode) params.append("metode_bayar", metode);
  if (minNom) params.append("min_nominal", minNom);
  if (maxNom) params.append("max_nominal", maxNom);
  if (tgl) params.append("tanggal_pembayaran", tgl);

  const t0 = performance.now();
  try {
    const res = await fetch(`${API_BASE}/pembayaran?${params.toString()}`);
    const result = await res.json();
    const elapsed = (performance.now() - t0).toFixed(1);

    document.getElementById("queryTimerBadge").textContent = `Waktu Kueri: ${elapsed} ms`;
    document.getElementById("paginationInfo").textContent = `Halaman ${currentPage} — Menampilkan ${result.jumlah_ditampilkan} baris (Limit ${PAGE_LIMIT})`;
    document.getElementById("btnPrevPage").disabled = currentPage <= 1;
    document.getElementById("btnNextPage").disabled = result.jumlah_ditampilkan < PAGE_LIMIT;

    tbody.innerHTML = "";
    if (result.data.length === 0) {
      tbody.innerHTML = `<tr><td colspan="9" class="text-center text-muted">Tidak ada data transaksi yang cocok.</td></tr>`;
      return;
    }

    result.data.forEach((row) => {
      const badge = row.status_bayar === "Lunas" ? "bg-success" : "bg-warning text-dark";
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><code>${row.id_pembayaran}</code></td>
        <td><code>${row.id_penyewaan}</code></td>
        <td>${row.id_penyewa}</td>
        <td>${row.id_unit}</td>
        <td>${row.tanggal_pembayaran || "-"}</td>
        <td class="fw-semibold">${formatRupiah(row.nominal)}</td>
        <td>${row.metode_bayar || "-"}</td>
        <td><span class="badge ${badge}">${row.status_bayar}</span></td>
        <td>${row.tenggat_waktu}</td>
      `;
      tbody.appendChild(tr);
    });
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="9" class="text-danger text-center">Gagal memuat data pembayaran</td></tr>`;
  }
}

function changePage(delta) {
  if (currentPage + delta >= 1) {
    searchPembayaran(currentPage + delta);
  }
}

function resetSearchFilter() {
  document.getElementById("filterStatusBayar").value = "";
  document.getElementById("filterMetodeBayar").value = "";
  document.getElementById("filterMinNominal").value = "";
  document.getElementById("filterMaxNominal").value = "";
  document.getElementById("filterTanggalBayar").value = "";
  searchPembayaran(1);
}

// --- 4. TRANSAKSI LINTAS-TABEL (BOOKING ACID) ---
async function loadAvailableUnitsForBooking() {
  const tbody = document.getElementById("tbodyAvailableUnits");
  try {
    const res = await fetch(`${API_BASE}/unit-kamar?status_unit=Tersedia&limit=20`);
    const result = await res.json();
    tbody.innerHTML = "";
    result.data.forEach((u) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><code>${u.id_unit}</code></td>
        <td>${u.nama_properti}</td>
        <td>${u.nama_unit}</td>
        <td>${formatRupiah(u.harga_sewa)}</td>
        <td><span class="badge bg-success">${u.status_unit}</span></td>
        <td><button class="btn btn-sm btn-outline-primary py-0" onclick="selectUnitForBooking('${u.id_unit}')">Pilih</button></td>
      `;
      tbody.appendChild(tr);
    });
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-danger text-center">Gagal memuat unit tersedia</td></tr>`;
  }
}

function selectUnitForBooking(idUnit) {
  document.getElementById("bookUnit").value = idUnit;
}

async function handleBooking(e) {
  e.preventDefault();
  const payload = {
    id_penyewa: document.getElementById("bookPenyewa").value,
    id_unit: document.getElementById("bookUnit").value,
    tanggal_mulai: document.getElementById("bookTanggal").value,
    durasi_bulan: parseInt(document.getElementById("bookDurasi").value, 10),
    metode_bayar: document.getElementById("bookMetode").value,
  };

  const resultBox = document.getElementById("bookingResultBox");
  try {
    const res = await fetch(`${API_BASE}/penyewaan/booking`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Transaksi booking gagal");

    resultBox.className = "alert alert-success mt-3 small";
    resultBox.innerHTML = `
      <strong>Transaksi ACID Sukses!</strong><br/>
      ID Penyewaan: <code>${data.data.id_penyewaan}</code><br/>
      ID Tagihan: <code>${data.data.id_pembayaran}</code><br/>
      Total Biaya: <strong>${formatRupiah(data.data.total_biaya)}</strong><br/>
      Status Unit <code>${data.data.id_unit}</code> otomatis berubah menjadi <strong>${data.data.status_unit_baru}</strong>.
    `;
    resultBox.classList.remove("d-none");
    loadAvailableUnitsForBooking();
  } catch (err) {
    resultBox.className = "alert alert-danger mt-3 small";
    resultBox.textContent = `Transaksi Dibatalkan (ROLLBACK): ${err.message}`;
    resultBox.classList.remove("d-none");
  }
}

// --- 5. LAPORAN & AGREGASI ---
async function loadLaporan() {
  try {
    const res = await fetch(`${API_BASE}/laporan/ringkasan`);
    const data = await res.json();

    const tbodyBayar = document.getElementById("tbodyRekapBayar");
    tbodyBayar.innerHTML = data.rekap_pembayaran
      .map(
        (r) => `
        <tr>
          <td><span class="badge bg-info text-dark">${r.status_bayar}</span></td>
          <td>${r.metode_bayar}</td>
          <td>${r.jumlah_transaksi}</td>
          <td class="fw-semibold">${formatRupiah(r.total_nominal)}</td>
        </tr>`
      )
      .join("");

    const tbodyKamar = document.getElementById("tbodyRekapKamar");
    tbodyKamar.innerHTML = data.rekap_kamar
      .map(
        (k) => `
        <tr>
          <td>${k.status_unit}</td>
          <td class="fw-bold">${k.total_kamar}</td>
        </tr>`
      )
      .join("");

    const tbodyTop = document.getElementById("tbodyTopProperti");
    tbodyTop.innerHTML = data.top_10_properti
      .map(
        (t, idx) => `
        <tr>
          <td><strong>#${idx + 1}</strong></td>
          <td><code>${t.id_properti}</code></td>
          <td>${t.nama_properti}</td>
          <td>${t.tipe}</td>
          <td>${t.total_penyewaan} transaksi</td>
          <td class="fw-semibold text-success">${formatRupiah(t.total_pendapatan)}</td>
        </tr>`
      )
      .join("");
  } catch (err) {
    showAlert("Gagal memuat laporan agregasi.", "danger");
  }
}

// Inisialisasi saat halaman pertama kali dibuka
window.addEventListener("DOMContentLoaded", () => {
  checkHealth();
});