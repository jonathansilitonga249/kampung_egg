import test from "node:test";
import assert from "node:assert/strict";
import { getProductBannerImage } from "./productImage.js";

test("selects egg images using category or product keywords case-insensitively", () => {
  assert.equal(getProductBannerImage("Telur Bebek", "Telur Bebek"), "/images/telurbebek.jpg");
  assert.equal(getProductBannerImage("Telur", "TELUR ANGSA"), "/images/telurangsa.jpg");
  assert.equal(getProductBannerImage("Unggas Hidup", "Telur Ayam Kampung"), "/images/telurayamkampung.jpg");
  assert.equal(getProductBannerImage("Telur Ayam Kampung", "Telur umum"), "/images/telurayamkampung.jpg");
});

test("selects non-egg poultry images by species with chicken as the default", () => {
  assert.equal(getProductBannerImage("Unggas Hidup", "BEBEK"), "/images/bebek.jpg");
  assert.equal(getProductBannerImage("Daging", "Angsa"), "/images/angsa.jpg");
  assert.equal(getProductBannerImage("Unggas Hidup", "Ayam Kampung"), "/images/ayamkampung.jpg");
});
