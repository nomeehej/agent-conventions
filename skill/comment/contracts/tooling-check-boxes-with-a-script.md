# Check Boxes With a Script

**Impact: MEDIUM (리뷰에서는 문장과 내용만 확인합니다)**

상자의 위치와 모양은 이 스킬 폴더의 `check.mjs`로 검사합니다.
사람은 문장과 내용만 확인합니다.

### 구성

| 명령 | 하는 일 |
| --- | --- |
| `node <스킬 폴더>/check.mjs src` | 위반을 출력하고, 위반이 있으면 종료 코드 1을 반환합니다 |
| `node <스킬 폴더>/check.mjs --fix src` | 선의 길이, 열, 빈 줄, 태그의 차례, CSS의 오른쪽 끝을 맞춥니다 |

### 판단 기준

| 확인하는 내용 | 확인하는 곳 |
| --- | --- |
| 내보낸 함수와 타입의 상자, 함수의 `@desc` | 스크립트 |
| 코드 줄 사이의 주석, 블록 주석, 컴포넌트 안의 여섯 번째 상자, 테스트 위의 상자, 상자 위의 빈 줄 | 스크립트 |
| 컴포넌트, 훅, 긴 service가 아닌 함수 안의 상자, service 안의 다섯 번째 상자 | 스크립트 |
| 한국어로 쓴 service 구획의 이름과 차례, service의 구획에서 선언하지 않은 이름 | 스크립트 |
| 제목의 꼴, 이름의 차례, 다른 상자의 구획에서 선언한 이름, 한 줄에 묶은 두 이름, 140열 | 스크립트 |
| 정하지 않은 태그, 한 태그 줄의 두 문장, `@ref` 밖의 ID, 표기의 형식, 키, 단위 | 스크립트 |
| 문장의 어색함, 의인화, 제목을 되풀이한 `@desc` | 리뷰 |
| 스키마, 상수, CSS 파일의 빠진 상자, 상자가 둘 이상인 상수 | 리뷰 |
| 상자가 없는 구획에서 선언한 이름, 상자 하나에 섞인 두 구획, 구획이 하나뿐인 service의 상자 | 리뷰 |
| 적지 않아도 되는 내용, 빠진 구역과 주의 사항 | 리뷰 |

### 유의 사항

- `oxc-parser`를 개발 의존성으로 설치합니다.
- 탭의 너비는 `biome.json`의 `indentWidth`를 읽습니다. 없으면 2열로 계산합니다.
- 생성된 파일, `node_modules`, 빌드 결과는 검사하지 않습니다.
- `--fix`는 문장을 고치지 않습니다. 글에 위반이 있는 상자는 그대로 둡니다.
- 스크립트를 프로젝트에 복사하지 않습니다. 복사본은 규칙이 바뀌어도 그대로 남습니다.
- CI처럼 스킬 폴더가 없는 환경에서는 이 저장소를 받아 같은 파일을 실행합니다.

**Correct (검사와 자동 고침을 스크립트로 등록합니다):**

```json
{
	"scripts": {
		"comment:lint": "node ~/.agents/skills/conventions/comment/check.mjs src",
		"comment:fix": "node ~/.agents/skills/conventions/comment/check.mjs --fix src"
	},
	"devDependencies": {
		"oxc-parser": "^0.127.0"
	}
}
```

> 나머지 예시와 예외는 [full rule](../rules/09-01-tooling-check-boxes-with-a-script.md)에 있습니다.
