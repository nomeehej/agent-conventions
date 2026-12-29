# Justify Convention Exceptions With a Checkable Reason Comment

**Impact: MEDIUM (예외가 취향인지 근거가 있는지 코드에서 바로 드러납니다)**

규칙이 허용한 예외에는 다른 사람이 확인할 수 있는 근거를 주석으로 남깁니다.
“성능을 위해”, “안전하게”, “필요해서”처럼 확인할 수 없는 말은 예외의 근거가 되지 않습니다.

### 확인할 수 있는 근거

| 근거 | 적을 내용 |
| --- | --- |
| 외부 패키지, API 제약 | 어떤 API가 무엇을 요구하는지 |
| 측정 결과 | 측정 대상과 수치 |
| 제품 명세, 티켓 | 결정이 기록된 위치 |
| 상수 | 파일 위쪽이나 `constant`, `_constant` 폴더에 선언된 이름 |

### 주석 위치

예외 이유는 고정 항목 `예외`로 적습니다.
주석 언어가 영어면 `Exception`입니다.

```mermaid
flowchart LR
	q1{"예외가 걸린 줄이<br>상자 바로 아래인가?"} -- 아니요 --> q2{"JSX 요소인가?"} -- 아니요 --> r3("그 줄 바로 위<br>// 예외: 한 줄")
	q1 -- 예 --> r1("상자의<br>예외 항목")
	q2 -- 예 --> r2("프레임워크 규칙이<br>정한 자리")
```

| 예외가 걸린 줄 | 적는 위치 |
| --- | --- |
| 상자 바로 아래의 줄 | 상자와 코드 사이에 끼우지 않고 상자에 `예외` 항목으로 적습니다 |
| 상자 바로 아래가 아닌 JSX 요소 | 프레임워크 규칙이 정한 자리에 적습니다 |
| 그 밖의 줄 | 그 줄 바로 위에 `// 예외: …` 한 줄로 적습니다 |

어투와 상자 모양은 `docs-write-comments-about-purpose-and-constraints`를 따릅니다.

참고: [Biome 문서: 억제 주석 형식 `biome-ignore 규칙: 설명`](https://biomejs.dev/analyzer/suppressions/),
[typescript-eslint 문서: ban-ts-comment(지시 주석에 설명 요구)](https://typescript-eslint.io/rules/ban-ts-comment/).

**Incorrect 1 (확인할 수 없는 말로 예외를 정당화합니다):**

```ts
// 예외: 성능을 위해 메모이제이션합니다.
const columns = useMemo(() => {
	return buildTableColumns(responseTableColumnsSuspense.data.columns);
}, [responseTableColumnsSuspense.data.columns]);
```

**Correct 1 (외부 패키지의 제약을 가리킵니다):**

```ts
// 예외: MUI Data Grid는 columns 참조가 바뀌면 열 너비와 순서를 잃을 수 있습니다.
const columns = useMemo(() => buildTableColumns(responseTableColumnsSuspense.data.columns), [responseTableColumnsSuspense.data.columns]);
```

> 나머지 예시와 예외는 [full rule](../rules/06-04-docs-justify-convention-exceptions-with-a-reason-comment.md)에 있습니다.
