// ----------------------------------------------------------------------------------------
// 검색어와 비교하려고 공백을 한 칸으로 줄인 제목
//
// normalizeTitle("  초록   셔츠 ") → "초록 셔츠"
// normalizeTitle("초록\n셔츠") → "초록 셔츠"
// normalizeTitle("   ") → ""
// ----------------------------------------------------------------------------------------
// [!code error]
export function normalizeTitle(rawTitle: string): string {
	return rawTitle.trim().replace(/\s+/g, " ");
// [!code error]
}
