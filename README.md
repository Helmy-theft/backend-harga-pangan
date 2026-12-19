
# Backend Harga Pangan Daerah
Kelompok 11 - Jalur B

## Deskripsi
Backend aplikasi pemantauan harga pangan daerah
berdasarkan dataset WFP/HDX Indonesia.

## Teknologi
- Node.js
- Express.js
- CSV Parser
- Postman

## Komoditas
- Rice (medium quality)
- Sugar (local)
- Oil (vegetable)

## Ketentuan Data
- Retail
- IDR
- KG
- priceflag = aggregate
- National Average dikeluarkan
- Seri actual tidak dicampurkan

## Endpoint

GET /api/harga

Parameter:
- komoditas
- provinsi
- periode

Contoh:
GET /api/harga?komoditas=beras

## Cara Menjalankan

1. npm install
2. npm run dev
3. Buka http://localhost:3000

## Pengujian

npm test

## Sumber Data
World Food Programme (WFP)
Humanitarian Data Exchange (HDX)

https://data.humdata.org/dataset/wfp-food-prices-for-indonesia

## Batasan
Data merupakan data historis sesuai periode dataset,
bukan harga toko atau harga real-time.
Rata-rata merupakan rata-rata tak berbobot dari pasar
yang memiliki data.
