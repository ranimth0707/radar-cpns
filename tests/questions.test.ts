import assert from "node:assert/strict";
import { test } from "node:test";
import { copiesFrom, parseDraft, readCheck } from "../src/lib/question-check.ts";

const pilihan = (skor: number[]) => skor.map((s, i) => ({ teks: `Pilihan ${i}`, skor: s }));
const base = {
  topik: "deret angka",
  soal: "Deret 2, 5, 11, 23, ... Angka berikutnya adalah berapa?",
  pembahasan: "Setiap suku dikali dua lalu ditambah satu.",
  pilihan: pilihan([0, 5, 0, 0, 0]),
};

test("soal yang rapi diterima, skor yang salah ditolak", () => {
  assert.ok("draft" in parseDraft("TIU", base, []));
  assert.ok("error" in parseDraft("TIU", { ...base, pilihan: pilihan([5, 5, 0, 0, 0]) }, []));
  assert.ok("error" in parseDraft("TIU", { ...base, pilihan: pilihan([0, 5, 0, 0]) }, []));
  assert.ok("error" in parseDraft("TKP", base, []));
  assert.ok("draft" in parseDraft("TKP", { ...base, pilihan: pilihan([3, 5, 1, 2, 4]) }, []));
  assert.ok("error" in parseDraft("TIU", null, []));
});

test("soal yang menyalin unggahan ditolak", () => {
  const post = "Coba jawab guys! Sebuah toko memberi diskon dua puluh persen untuk semua barang elektronik #cpns";
  assert.equal(copiesFrom("Sebuah toko memberi diskon dua puluh persen untuk semua buku", [post]), true);
  assert.equal(copiesFrom("Harga sebuah buku setelah diskon dua puluh persen adalah Rp40.000", [post]), false);
});

test("pembahasan yang menyebut huruf pilihan ditolak karena urutan diacak", () => {
  assert.ok("error" in parseDraft("TIU", { ...base, pembahasan: "Jadi jawaban B yang paling benar." }, []));
  assert.ok("error" in parseDraft("TIU", { ...base, pembahasan: "Pilihan 5 paling baik karena transparan." }, []));
  assert.ok("error" in parseDraft("TIU", { ...base, pembahasan: "Karena itu pilihan terakhir salah." }, []));
  assert.ok("draft" in parseDraft("TIU", { ...base, pembahasan: "Selisihnya 24, jadi jawaban 47 yang benar." }, []));
  assert.ok("draft" in parseDraft("TIU", { ...base, pembahasan: "Dihitung bersama, jawaban 4,5 jam benar." }, []));
});

test("uji ulang hanya lolos kalau penguji setuju tanpa catatan", () => {
  const choices = [{ score: 0 }, { score: 5 }];
  assert.equal(readCheck('{"jawaban":"B","masalah":""}', choices).ok, true);
  assert.equal(readCheck('```json\n{"jawaban":"A","masalah":""}\n```', choices).ok, false);
  assert.equal(readCheck('{"jawaban":"B","masalah":"Ambigu"}', choices).ok, false);
  assert.equal(readCheck("maaf", choices).ok, false);
  assert.equal(readCheck(null, choices).ok, false);
});
