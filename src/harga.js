
const fs = require("fs");
const path = require("path");
const csv = require("csv-parser");

const FILE_CSV = path.join(__dirname, "../data/harga.csv");

const KOMODITAS = {
  beras: "Rice (medium quality)",
  gula: "Sugar (local)",
  minyak: "Oil (vegetable)"
};

function normalisasi(value) {
  return String(value ?? "").trim().toLowerCase();
}

function bacaCSV() {
  return new Promise((resolve, reject) => {
    const hasil = [];

    if (!fs.existsSync(FILE_CSV)) {
      return reject(new Error("File data/harga.csv tidak ditemukan."));
    }

    fs.createReadStream(FILE_CSV)
      .pipe(csv())
      .on("data", (row) => hasil.push(row))
      .on("end", () => resolve(hasil))
      .on("error", reject);
  });
}

function ambil(row, nama) {
  const key = Object.keys(row).find(
    (k) => normalisasi(k) === normalisasi(nama)
  );
  return key ? row[key] : "";
}

function bulanDariTanggal(value) {
  const teks = String(value ?? "").trim();

  // Format ISO: YYYY-MM-DD
  if (/^\d{4}-\d{2}/.test(teks)) {
    return teks.slice(0, 7);
  }

  // Format DD/MM/YYYY
  const cocok = teks.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);

  if (cocok) {
    return `${cocok[3]}-${cocok[2].padStart(2, "0")}`;
  }

  return null;
}

function jenisKomoditas(value) {
  const nama = normalisasi(value);

  if (nama.includes("rice") && nama.includes("medium")) {
    return "beras";
  }

  if (nama.includes("sugar") && nama.includes("local")) {
    return "gula";
  }

  if (nama.includes("oil") && nama.includes("vegetable")) {
    return "minyak";
  }

  return null;
}

function bersihkanData(rows) {
  return rows.filter((row) => {
    const flag = normalisasi(ambil(row, "priceflag"));
    const tipe = normalisasi(ambil(row, "pricetype"));
    const mataUang = normalisasi(ambil(row, "currency"));
    const satuan = normalisasi(ambil(row, "unit"));

    const lokasi = [
      ambil(row, "admin1"),
      ambil(row, "admin2"),
      ambil(row, "market")
    ].join(" ");

    return (
      flag === "aggregate" &&
      tipe === "retail" &&
      mataUang === "idr" &&
      satuan === "kg" &&
      !normalisasi(lokasi).includes("national average") &&
      jenisKomoditas(ambil(row, "commodity")) !== null
    );
  }).map((row) => ({
    tanggal: ambil(row, "date"),
    bulan: bulanDariTanggal(ambil(row, "date")),
    provinsi: String(ambil(row, "admin1")).trim(),
    pasar: String(ambil(row, "market")).trim(),
    komoditas: jenisKomoditas(ambil(row, "commodity")),
    namaKomoditas: ambil(row, "commodity"),
    harga: Number(ambil(row, "price"))
  })).filter((row) =>
    row.bulan &&
    row.provinsi &&
    row.pasar &&
    Number.isFinite(row.harga) &&
    row.harga > 0
  );
}

async function ambilData() {
  const rows = await bacaCSV();

  if (rows.length === 0) {
    throw new Error("CSV tidak memiliki data.");
  }

  const wajib = [
    "date", "admin1", "market", "commodity",
    "price", "currency", "unit", "priceflag", "pricetype"
  ];

  const kolom = Object.keys(rows[0]).map(normalisasi);

  const hilang = wajib.filter((nama) => !kolom.includes(nama));

  if (hilang.length > 0) {
    throw new Error(
      "Kolom CSV tidak cocok. Kolom yang belum ditemukan: " +
      hilang.join(", ")
    );
  }

  return bersihkanData(rows);
}

function buatRingkasan(rows) {
  const pasar = new Map();

  // Satu nilai rata-rata untuk setiap pasar pada setiap bulan.
  for (const row of rows) {
    const key = [
      row.komoditas,
      row.provinsi,
      row.bulan,
      row.pasar
    ].join("|");

    if (!pasar.has(key)) {
      pasar.set(key, {
        komoditas: row.komoditas,
        provinsi: row.provinsi,
        bulan: row.bulan,
        pasar: row.pasar,
        total: 0,
        jumlah: 0
      });
    }

    const item = pasar.get(key);
    item.total += row.harga;
    item.jumlah++;
  }

  const pasarBulanan = [...pasar.values()].map((item) => ({
    ...item,
    harga: item.total / item.jumlah
  }));

  const kelompok = new Map();

  for (const item of pasarBulanan) {
    const key = [
      item.komoditas,
      item.provinsi,
      item.bulan
    ].join("|");

    if (!kelompok.has(key)) {
      kelompok.set(key, []);
    }

    kelompok.get(key).push(item);
  }

  return [...kelompok.entries()].map(([key, items]) => {
    const hargaRataRata =
      items.reduce((sum, item) => sum + item.harga, 0) /
      items.length;

    return {
      key,
      komoditas: items[0].komoditas,
      provinsi: items[0].provinsi,
      periode: items[0].bulan,
      harga: Math.round(hargaRataRata * 100) / 100,
      jumlahPasar: items.length,
      pasar: items.map((item) => ({
        nama: item.pasar,
        harga: item.harga
      }))
    };
  });
}

function hitungPerubahan(awal, akhir) {
  if (
    awal === null ||
    awal === undefined ||
    akhir === null ||
    akhir === undefined ||
    !Number.isFinite(awal) ||
    !Number.isFinite(akhir) ||
    awal <= 0
  ) {
    return null;
  }

  return Math.round(((akhir - awal) / awal) * 10000) / 100;
}

function bandingkanPasar(dataAwal, dataAkhir) {
  const awal = new Map(
    dataAwal.pasar.map((item) => [item.nama, item.harga])
  );

  const akhir = new Map(
    dataAkhir.pasar.map((item) => [item.nama, item.harga])
  );

  const namaPasarSama = [...awal.keys()].filter(
    (nama) => akhir.has(nama)
  );

  if (namaPasarSama.length === 0) {
    return {
      perubahanPersen: null,
      jumlahPasarSama: 0
    };
  }

  const hargaAwal =
    namaPasarSama.reduce((sum, nama) => sum + awal.get(nama), 0) /
    namaPasarSama.length;

  const hargaAkhir =
    namaPasarSama.reduce((sum, nama) => sum + akhir.get(nama), 0) /
    namaPasarSama.length;

  return {
    hargaAwal: Math.round(hargaAwal * 100) / 100,
    hargaAkhir: Math.round(hargaAkhir * 100) / 100,
    perubahanPersen: hitungPerubahan(hargaAwal, hargaAkhir),
    jumlahPasarSama: namaPasarSama.length
  };
}

async function getHarga(filter = {}) {
  const rows = await ambilData();
  const semuaRingkasan = buatRingkasan(rows);

  const tersedia = semuaRingkasan.filter((item) =>
    (!filter.komoditas || item.komoditas === filter.komoditas) &&
    (!filter.provinsi ||
      normalisasi(item.provinsi) === normalisasi(filter.provinsi))
  );

  const hasil = tersedia
    .filter((item) => !filter.periode || item.periode === filter.periode)
    .map((item) => {
      const sebelumnya = tersedia
        .filter((x) => x.periode < item.periode)
        .sort((a, b) => b.periode.localeCompare(a.periode))[0];

      const perbandingan = sebelumnya
        ? bandingkanPasar(sebelumnya, item)
        : {
            perubahanPersen: null,
            jumlahPasarSama: 0
          };

      return {
        komoditas: item.komoditas,
        namaKomoditas: KOMODITAS[item.komoditas],
        provinsi: item.provinsi,
        periode: item.periode,
        mataUang: "IDR",
        satuan: "KG",
        metode: "Rata-rata tak berbobot dari pasar yang memiliki data",
        priceflag: "aggregate",
        priceType: "Retail",
        hargaRataRata: item.harga,
        jumlahPasar: item.jumlahPasar,
        perubahanPersen: perbandingan.perubahanPersen,
        jumlahPasarSama: perbandingan.jumlahPasarSama,
        periodePembanding: sebelumnya?.periode ?? null
      };
    });

  return hasil.sort((a, b) =>
    a.periode.localeCompare(b.periode)
  );
}

module.exports = {
  ambilData,
  getHarga,
  hitungPerubahan,
  bandingkanPasar
};
