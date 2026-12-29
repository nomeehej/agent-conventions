---
name: convention-css
description: Use when editing CSS files, TSX className composition, wrapper-based third-party DOM styling, selector depth, design tokens, or deciding between plain CSS and CSS Modules.
metadata:
  author: agent-conventions
  version: "1.0.0"
---

# CSS Convention Router

## 1. 변경 범위 판정

요청, 계획, diff에서 아래를 가릅니다.

**범위에 드는 것**

- 스타일시트, 선택자, 토큰, CSS 변수, `className`, 시각 스타일의 실제 변경
- 추가, 삭제, 이동, 이름 변경, 재선언

**범위에 들지 않는 것**

- read-only 문맥
- TSX 소유자 이동에 그대로 딸려 온 클래스, 스타일, 스타일시트
- 이름, 형태, 동작이 같은 이동.
  diff에 삭제+추가로 보여도 변경으로 다시 세지 않습니다.

적용되지 않는 규칙의 선택 사항을 새로 들여와 스스로 범위를 넓히지 않습니다.

`convention-comment`를 항상 함께 활성화합니다.
TSX 컴포넌트의 `className`, `style`이 바뀌면 `convention-typescript`를 함께 활성화합니다.
그쪽에서 걸리는 규칙이 없더라도 활성화는 유지합니다.
같은 변경은 `convention-react`의 범위이기도 하지만 아래 계층인 이 skill이 위 계층을 켜지는 않습니다.
순수 CSS 변경이면 `convention-comment`만 켭니다.
TypeScript 타입, 가져오기, 보조 함수, 래퍼 프롭스는 `convention-typescript`가,
React 상태, 핸들러는 `convention-react`가 담당합니다.

## 2. 인덱스 훑기

[RULES_INDEX.md](./RULES_INDEX.md)를 끝까지 훑어 각 규칙의 `appliesWhen`을 변경 범위와 대조합니다.
함께 활성화한 companion skill도 그 `SKILL.md`의 로드 계약을 따라 인덱스를 끝까지 훑습니다.
첫 match에서 멈추지 않습니다.
애매하면 적용되는 쪽으로 봅니다.

## 3. 규칙 읽고 구현

걸리는 규칙의 `contracts/<id>.md`를 읽습니다.
등급이 읽는 범위를 정합니다.
그 범위는 contract 첫머리에 있습니다.

| 등급 | 읽는 범위 |
| --- | --- |
| `CRITICAL` | `rules/NN-MM-<id>.md` 원문을 설명과 예제까지 전부 읽습니다. 마무리 전에 결과 코드를 원문의 `Correct` 예제와 다시 대조합니다 |
| `HIGH` | 원문을 설명과 예제까지 전부 읽습니다 |
| `MEDIUM` | contract에 실린 규범과 첫 `Incorrect`, `Correct` 짝을 읽습니다. 판단이 모호하면 원문을 읽습니다 |

정확한 원문 경로는 contract의 full rule 링크가 가리킵니다.

- `requiresSelected` 대상은 함께 적용합니다.
  다른 skill의 규칙이면 그 companion도 활성화합니다.
- `reviewWith` 대상은 변경 범위에 비춰 다시 판단합니다.
  자동으로 적용하지는 않습니다.
- `completionGate` 규칙은 마무리 시 항상 적용합니다.
  인덱스가 그 표시를 달아 줍니다.

걸린 규칙은 등급과 무관하게 전부 지킵니다.
등급은 지킬지 말지가 아니라 얼마나 깊이 읽는지를 정합니다.

규칙이나 companion이 새로 걸리면 인덱스를 다시 훑습니다.
더 걸리는 게 없으면 멈춥니다.

## 4. 범위 변경

작업 중 범위가 늘거나 바뀌면 1번부터 다시 판정하고 인덱스를 다시 훑습니다.
conditional companion도 다시 판정합니다.

## 5. 마무리

변경 diff를 적용한 규칙에 비춰 다시 훑습니다.
위반이 있으면 file/line과 수정안으로 보고합니다.
lint, build, 브라우저 확인 통과는 컨벤션을 지켰다는 근거가 아닙니다.

전체 검토를 명시적으로 요청받거나 index, contract가 손상됐을 때만 `rules/*.md`를 번호 순서로 읽습니다.
