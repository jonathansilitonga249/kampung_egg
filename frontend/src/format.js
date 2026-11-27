export const idr = (amount, language) => new Intl.NumberFormat(language === "ID" ? "id-ID" : "en-US", {
  style: "currency", currency: "IDR", maximumFractionDigits: 0,
}).format(Number(amount || 0));
