// normalizeTitle("  초록   셔츠 ") → "초록 셔츠"
// normalizeTitle("초록\n셔츠") → "초록 셔츠"
// normalizeTitle("   ") → ""
// [!code ++]
export const normalizeTitle = (rawTitle: string): string => rawTitle.trim().replace(/\s+/g, " ");
