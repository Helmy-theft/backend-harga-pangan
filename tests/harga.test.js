
const test = require("node:test");
const assert = require("node:assert/strict");

const { hitungPerubahan } = require("../src/harga");

test("Harga naik dari 10.000 menjadi 12.000 = 20%", () => {
  assert.equal(hitungPerubahan(10000, 12000), 20);
});

test("Harga turun dari 12.000 menjadi 10.000", () => {
  assert.equal(hitungPerubahan(12000, 10000), -16.67);
});

test("Harga tetap menghasilkan 0%", () => {
  assert.equal(hitungPerubahan(10000, 10000), 0);
});

test("Harga awal nol tidak dapat dihitung", () => {
  assert.equal(hitungPerubahan(0, 12000), null);
});

test("Harga awal kosong tidak dapat dihitung", () => {
  assert.equal(hitungPerubahan(null, 12000), null);
});

test("Harga akhir kosong tidak dapat dihitung", () => {
  assert.equal(hitungPerubahan(10000, null), null);
});
