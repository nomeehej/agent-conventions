---
name: convention-comment
description: Use when writing, changing or reviewing code comments, or adding and changing functions, components, hooks, types, constants and CSS classes that a comment box describes.
metadata:
  author: agent-conventions
  version: "1.0.0"
---

# Comment Convention Router

## 1. 변경 범위 판정

요청, 계획, diff에서 아래를 가릅니다.

**범위에 드는 것**

- 주석의 추가, 삭제, 이동, 수정
- 함수, 컴포넌트, 훅, service, 쿼리, 타입, 스키마, 상수의 추가, 이름 변경, 하는 일의 변경
- 컴포넌트와 훅 안의 상태, 조회, 핸들러, 화면 구역의 추가와 변경
- 트랜잭션이 있는 긴 service의 본문 변경
- CSS 클래스의 추가, 삭제, 이름 변경
- 주석 검사를 스크립트, 커밋 훅, CI에 추가하는 변경

**범위에 들지 않는 것**

- read-only 문맥
- 이름, 형태, 동작이 그대로인 이동
- 상자가 설명하지 않는 본문의 변경

적용되지 않는 규칙의 선택 사항을 새로 들여와 스스로 범위를 넓히지 않습니다.

이 skill은 가장 아래 계층이라 companion을 선언하지 않습니다.
코드를 다루는 skill이 이 skill을 companion으로 활성화합니다.
다른 skill의 예제는 그 규칙과 관계없는 상자를 생략합니다.
실제 코드에서는 생략하지 않습니다.
예제의 첫 줄에 있는 파일 경로, 줄 표시 `[!code …]`, 생략 표시 `…`는 문서에만 둡니다.
코드에 옮길 때는 지웁니다.

## 2. 인덱스 훑기

[RULES_INDEX.md](./RULES_INDEX.md)를 끝까지 훑어 각 규칙의 `appliesWhen`을 변경 범위와 대조합니다.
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

규칙이 새로 걸리면 인덱스를 다시 훑습니다.
더 걸리는 게 없으면 멈춥니다.

## 4. 범위 변경

작업 중 범위가 늘거나 바뀌면 1번부터 다시 판정하고 인덱스를 다시 훑습니다.

## 5. 마무리

변경 diff를 적용한 규칙에 비춰 다시 훑습니다.
위반이 있으면 file/line과 수정안으로 보고합니다.
`check.mjs` 통과는 컨벤션을 지켰다는 근거가 아닙니다.
문장은 도구가 확인하지 못하므로 소리 내어 읽어 봅니다.

전체 검토를 명시적으로 요청받거나 index, contract가 손상됐을 때만 `rules/*.md`를 번호 순서로 읽습니다.
