const express = require("express");

console.log("SERVER.JS BERHASIL DIBACA!");

const cors = require("cors");

const { getHarga } = require("./harga");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    pesan: "API Harga Pangan Kelompok 11 berjalan.",
    sumber: "WFP/HDX",
    periodeData: "Januari 2020 - Mei 2024 (sesuai subset acuan)"
  });
});

app.get("/api/harga", async (req, res) => {
  try {
    const { komoditas, provinsi, periode } = req.query;

    const daftarKomoditas = ["beras", "gula", "minyak"];

    if (
      komoditas &&
      !daftarKomoditas.includes(komoditas.toLowerCase())
    ) {
      return res.status(400).json({
        pesan: "Komoditas tidak valid.",
        pilihan: daftarKomoditas
      });
    }

    if (periode && !/^\d{4}-\d{2}$/.test(periode)) {
      return res.status(400).json({
        pesan: "Format periode harus YYYY-MM."
      });
    }

    const data = await getHarga({
      komoditas: komoditas?.toLowerCase(),
      provinsi,
      periode
    });

    res.json({
      sukses: true,
      jumlahData: data.length,
      data
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      sukses: false,
      pesan: "Gagal mengambil data harga.",
      detail: error.message
    });
  }
});

app.use((req, res) => {
  res.status(404).json({
    pesan: "Endpoint tidak ditemukan."
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server berjalan di http://localhost:${PORT}`);
  });
}

module.exports = app;
