#!/usr/bin/env bash
# CRITICAL 규칙을 마무리 때 다시 대조하는 Claude Code의 Stop 훅입니다.
# 작업 트리에서 HEAD 대비 추가된 줄과 추적하지 않는 새 파일만 검사합니다. 위반이 있으면 stderr에 목록을 쓰고 2로 끝냅니다.
# Claude는 그 목록을 받아 고친 뒤 다시 마무리합니다. 같은 이유로 이어 가는 중(stop_hook_active)이면 한 번만 막고 0으로 끝냅니다.
#
# grep으로 잡히는 CRITICAL만 다룹니다.
#   typescript/05-01  ??, || 오른쪽의 리터럴 폴백
#   typescript/02-05  ../ 상대경로와 같은 폴더 심볼 가져오기(./ 는 심볼 없는 css 같은 파일만 허용)
#   react/01-04       레이어 역방향 가져오기(ui→widget, page. widget→page. 루트 레이어→component, page)
#   server/02-02      서버의 층을 거스르는 가져오기(route→query. service→HTTP, SQL. query→service. function, util→위층)
#   server/03-05      createApiRoute를 거치지 않고 createRoute로 만든 HTTP 계약
#   server/04-03      service가 아닌 route와 query에서 여는 트랜잭션
#   css/02-01         한 블록 이름을 두 파일 이상이 쓰는 것. 트리 전체 검사, 추적하지 않는 새 CSS 파일 포함
#   css/07-02         블록__동작 형식이 아닌 @keyframes 이름
# 응답 필드 이름 바꿔치기(react/02-04)나 래퍼 프롭 공개 범위(react/03-02)는 grep으로 못 잡아 문장으로만 남습니다.
# MEDIUM 이름 규칙의 바닥도 함께 검사합니다.
#   react/01-02       새로 만들거나 옮긴 컴포넌트 파일 이름이 진입 파일이 아닌데 역할 낱말 하나(header.tsx)인 것
set -u

input=$(cat 2>/dev/null || true)
if printf '%s' "$input" | grep -Eq '"stop_hook_active"[[:space:]]*:[[:space:]]*true'; then
	exit 0
fi
git rev-parse --is-inside-work-tree >/dev/null 2>&1 || exit 0

# 추가된 줄을 "파일<TAB>줄<TAB>내용"으로 모읍니다.
added_lines() {
	git diff -U0 HEAD -- . 2>/dev/null | awk '
		/^\+\+\+ b\// { file = substr($0, 7); next }
		/^@@/ { split($3, hunk, ","); line = substr(hunk[1], 2) + 0; next }
		/^\+/ && !/^\+\+\+/ { print file "\t" line "\t" substr($0, 2); line++ }'
	git ls-files --others --exclude-standard 2>/dev/null | grep -E '\.(ts|tsx|css)$' | while IFS= read -r file; do
		awk -v file="$file" '{ print file "\t" NR "\t" $0 }' "$file"
	done
}

lines=$(added_lines | grep -Ev $'\t[[:space:]]*(//|/?\\*)')

# $1 규칙 라벨, $2 파일 경로 정규식, $3 내용 정규식
report() {
	printf '%s\n' "$lines" | awk -F'\t' -v path_re="$2" '$1 ~ path_re' | grep -E "$3" | awk -F'\t' -v label="$1" '{ printf "[%s] %s:%s  %s\n", label, $1, $2, $3 }'
}

literal='(["'"'"'`]|[0-9]|\[\]|\{\}|true|false)'
out=$(
	report "typescript/05-01 리터럴 폴백" '\.(ts|tsx)$' "(\?\?|\|\|)[[:space:]]*$literal"
	report "typescript/02-05 상대경로" '\.(ts|tsx)$' "from[[:space:]]+['\"]\.\./"
	report "typescript/02-05 같은 폴더 심볼 가져오기" '\.(ts|tsx)$' "import[[:space:]]+[{*A-Za-z].*from[[:space:]]+['\"]\./"
	report "react/01-04 ui 가 위 레이어를 가져옴" '^src/component/ui/' "from[[:space:]]+['\"]@/(component/widget|page)/"
	report "react/01-04 widget 이 page 를 가져옴" '^src/component/widget/' "from[[:space:]]+['\"]@/page/"
	report "react/01-04 루트 레이어가 컴포넌트를 가져옴" '^src/(util|constant|type|hook|store|service|config|asset)/' "from[[:space:]]+['\"]@/(component|page)/"
	# 테스트 파일은 어느 층이든 가져오므로 이름에 점이 하나뿐인 파일만 봅니다.
	# 앱이 여럿인 저장소에서는 서버가 app/server/src처럼 안쪽에 있어서 src 앞의 폴더를 막지 않습니다.
	report "server/02-02 route 가 query 나 SQL 을 가져옴" '(^|/)src/module/[^/]+/[^/.]+[.]route[.]ts$' "from[[:space:]]+['\"](drizzle-orm|@/database/(table|_sql)/|@/module/[^/]+/_query/)"
	report "server/02-02 service 가 HTTP 나 SQL 을 가져옴" '(^|/)src/module/[^/]+/_service/[^/.]+[.]ts$' "from[[:space:]]+['\"](hono|@/http/|drizzle-orm|@/database/(table|_sql)/|@/module/[^/]+/[^/]+[.]route)"
	report "server/02-02 query 가 위층을 가져옴" '(^|/)src/module/[^/]+/_query/[^/.]+[.]ts$' "from[[:space:]]+['\"](hono|@/http/|@/module/[^/]+/_service/)"
	report "server/02-02 function 이 위층을 가져옴" '(^|/)src/(module/[^/]+/_function|util(/[^/]+)?)/[^/.]+[.]ts$' "from[[:space:]]+['\"](hono|@/http/|drizzle-orm|@/database/(table|_sql)/|@/module/[^/]+/(_service|_query)/)"
	report "server/03-05 access 없는 계약" '(^|/)src/module/[^/]+/[^/.]+[.]route[.]ts$' "import.*[{ ,]createRoute[ ,}].*from[[:space:]]+['\"]@hono/zod-openapi"
	report "server/04-03 service 밖의 트랜잭션" '(^|/)src/module/[^/]+/(_query/[^/.]+|[^/.]+[.]route)[.]ts$' "[.]transaction[(]"
	# 새로 만들거나 옮긴 컴포넌트 파일 이름이 낱말 하나인데 폴더 이름(진입 파일)과 다르면 무엇의 컴포넌트인지 알 수 없습니다.
	{ git diff --name-status HEAD -- . 2>/dev/null | awk '$1 ~ /^(A|R)/ { print $NF }'; git ls-files --others --exclude-standard 2>/dev/null; } |
		grep -E '^src/(page|component)/.*/[a-z0-9]+\.(tsx|css)$' |
		awk -F/ '{ name = $NF; sub(/\.(tsx|css)$/, "", name); if (name != $(NF-1)) printf "[react/01-02 역할 낱말 하나] %s  컴포넌트 이름은 무엇의 것인지 말하는 낱말을 앞에 둡니다\n", $0 }'
	# 같은 블록 이름을 두 파일이 쓰면 css/02-01 위반입니다.
	{ git ls-files -z -- '*.css' 2>/dev/null; git ls-files -z --others --exclude-standard -- '*.css' 2>/dev/null; } | xargs -0 grep -HoE '^\.[a-z][A-Za-z0-9]*__' 2>/dev/null | sed -E 's#^([^:]+):\.([A-Za-z0-9]+)__$#\1 \2#' | sort -u |
		awk '{ count[$2]++; files[$2] = files[$2] " " $1 } END { for (block in count) if (count[block] > 1) printf "[css/02-01 블록 이름 중복] %s  %s\n", block, files[block] }'
	printf '%s\n' "$lines" | awk -F'\t' '$1 ~ /\.css$/ && match($3, /@keyframes[[:space:]]+[A-Za-z0-9_-]+/) {
		name = substr($3, RSTART, RLENGTH); sub(/@keyframes[[:space:]]+/, "", name)
		if (name !~ /^[a-z][A-Za-z0-9]*__[A-Za-z0-9]+$/) printf "[css/07-02 keyframes 블록 이름] %s:%s  %s\n", $1, $2, $3
	}'
)

if [ -z "$out" ]; then
	exit 0
fi

count=$(printf '%s\n' "$out" | grep -c .)
{
	echo "CRITICAL 규칙 마무리 재대조에서 위반 ${count}건. 고친 뒤 다시 마무리합니다."
	printf '%s\n' "$out"
	echo "원문은 설치한 컨벤션 skill 폴더의 <skill>/rules/ 에서 해당 번호 파일입니다. 예외가 맞다면 선언의 상자에 @exception으로 근거를 적고 사용자에게 알립니다."
} >&2
exit 2
