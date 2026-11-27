export function packageReference(quoteNumber?: string) {
  return quoteNumber?.startsWith("EB-Q-") ? quoteNumber.replace("EB-Q-", "EB-PKG-") : "";
}
