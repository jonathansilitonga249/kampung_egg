export function getProductBannerImage(categoryName, productName) {
  const searchText = `${categoryName ?? ""} ${productName ?? ""}`.toLowerCase();
  const isEgg = searchText.includes("telur");

  if (isEgg) {
    if (searchText.includes("bebek")) return "/images/telurbebek.jpg";
    if (searchText.includes("angsa")) return "/images/telurangsa.jpg";
    return "/images/telurayamkampung.jpg";
  }

  if (searchText.includes("bebek")) return "/images/bebek.jpg";
  if (searchText.includes("angsa")) return "/images/angsa.jpg";
  return "/images/ayamkampung.jpg";
}
