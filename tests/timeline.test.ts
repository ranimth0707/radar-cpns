import assert from "node:assert/strict";
import { test } from "node:test";
import { countdownTarget, formatDate, formatRange, scheduleBrief, STAGES } from "../src/lib/timeline.ts";

const daftar = STAGES[0];

test("pendaftaran dihitung sampai akhir 27 Desember WIB", () => {
  const now = new Date("2026-12-23T17:46:00+07:00");
  const hours = (countdownTarget(daftar, now).getTime() - now.getTime()) / 3_600_000;
  assert.equal(Math.floor(hours / 24), 4);
  assert.equal(Math.floor(hours % 24), 6);
});

test("di hari terakhir masih ada sisa waktu", () => {
  const now = new Date("2026-12-27T20:00:00+07:00");
  assert.equal(countdownTarget(daftar, now).getTime() - now.getTime(), 4 * 3_600_000);
});

test("tahap yang belum mulai dihitung ke awal hari pertama", () => {
  const now = new Date("2026-12-28T00:00:00+07:00");
  assert.equal(countdownTarget(STAGES[1], now).toISOString(), "2027-01-04T17:00:00.000Z");
});

test("tanggal dibaca manusia", () => {
  assert.equal(formatDate("2026-12-22T01:00:00Z"), "22 Des 2026");
  assert.equal(formatDate("2 jam lalu"), "2 jam lalu");
  assert.equal(formatRange("2027-01-05", "2027-01-08"), "5–8 Jan 2027");
  assert.equal(formatRange("2026-11-27", "2026-12-27"), "27 Nov – 27 Des 2026");
});

test("acuan AI memuat tanggal hari ini dan batas pendaftaran terbaru", () => {
  const brief = scheduleBrief(new Date("2026-12-23T18:00:00+07:00"));
  assert.match(brief, /Hari ini 23 Desember 2026/);
  assert.match(brief, /Pendaftaran SSCASN: 27 Nov – 27 Des 2026 \(berjalan\)/);
  assert.doesNotMatch(brief, /21 Des/);
});
