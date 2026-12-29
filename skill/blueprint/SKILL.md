---
name: convention-blueprint
description: Use when writing or revising a Markdown design document for a project or a screen (`project.md`, `<screen>.md`), when turning requirements, a demo, Figma or an API spec into decisions and questions, or when reporting a blueprint stage as done.
metadata:
  author: agent-conventions
  version: "3.0.0"
---

# Blueprint Convention Router

## 1. 변경 범위 판정

요청, 계획, diff에서 아래를 가릅니다.

**범위에 드는 것**

- 프로젝트 설계서 `project.md`와 화면 설계서 `<화면>.md`를 새로 쓰거나 고치는 것
- 전달문, 기획 데모, Figma, API spec을 읽어 결정과 질의로 옮기는 분석
- 설계서의 단계를 구현하고 완료로 보고하는 것
- 사용자가 요청해 설계서의 단계와 질의를 ascada 보드로 옮기는 것

**범위에 들지 않는 것**

- 설계서 없이 코드만 바꾸는 작업
- 설계서를 읽기만 하는 문맥
- 설계서가 아닌 일반 문서와 저장소 루트 README

적용되지 않는 규칙의 선택 사항을 새로 들여와 스스로 범위를 넓히지 않습니다.

Figma 파일이나 노드를 근거 자료로 읽을 때만 `convention-figma`를 함께 활성화합니다.
`convention-testing`은 아래 경우에만 함께 활성화합니다.

- 설계서의 상태 표나 Scenarios 표에서 테스트 케이스나 story를 뽑을 때
- Scenarios 표를 쓰거나 고칠 때
- 단계별 검사 명령을 케이스 ID로 채울 때

코드 변경은 이 skill의 범위가 아니므로 코드 skill을 켜지 않습니다.
구현 단계에서 코드가 바뀌면 그 코드가 해당 skill을 켭니다.

## 2. 인덱스 훑기

활성화한 skill마다 그 `SKILL.md`의 로드 계약을 따릅니다.
이 skill과 companion 각각의 `RULES_INDEX.md`를 끝까지 훑습니다.
이 skill의 인덱스는 [RULES_INDEX.md](./RULES_INDEX.md)입니다.
각 규칙의 `appliesWhen`을 변경 범위와 대조하고 첫 match에서 멈추지 않습니다.
애매하면 적용되는 쪽으로 봅니다.

설계서를 쓰기 전에 `material` 섹션 규칙부터 읽습니다.
무엇이 기준인지 거기서 정해집니다.
설계서를 쓰거나 고칠 때는 `writing` 섹션의 제목과 이름 줄 규칙, 표 규칙이 늘 걸립니다.

## 3. 규칙 읽고 구현

걸리는 규칙의 `contracts/<id>.md`를 읽습니다.
등급이 읽는 범위를 정합니다.
그 범위는 contract 첫머리에 있습니다.

| 등급 | 읽는 범위 |
| --- | --- |
| `CRITICAL` | `rules/NN-MM-<id>.md` 원문을 설명과 예제까지 전부 읽습니다. 마무리 전에 결과 설계서를 원문의 `Correct` 예제와 다시 대조합니다 |
| `HIGH` | 원문을 설명과 예제까지 전부 읽습니다 |
| `MEDIUM` | contract에 실린 규범과 첫 `Incorrect`, `Correct` 짝을 읽습니다. 판단이 모호하면 원문을 읽습니다 |

정확한 원문 경로는 contract의 full rule 링크가 가리킵니다.
`Correct` 예제의 Markdown 조각은 그대로 복사해 시작합니다.
완성된 설계서 한 벌이 필요하면 [sample/](./sample/README.md)를 선택해 훑습니다.
로드 경로에는 들지 않습니다.
설계서는 GitHub Flavored Markdown입니다. HTML 태그와 글자로 그린 상자, 격자 표는 쓰지 않습니다.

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

작업 중 범위가 늘거나 바뀌면 1번부터 다시 판정하고 활성 인덱스를 다시 훑습니다.
conditional companion도 다시 판정합니다.
질의에 답이 와서 설계서가 바뀌어도 다시 판정합니다.

## 5. 마무리

바뀐 설계서를 적용한 규칙에 비춰 다시 훑습니다.
위반이 있으면 파일과 줄, 수정안으로 보고합니다.
`completionGate` 규칙의 검사 결과와 보고 항목을 마무리 보고에 싣습니다.
검사 스크립트 [check.mjs](./check.mjs)를 쓸 수 있으면 설계 폴더에 돌려 그 결과를 싣습니다.
검사가 통과했다는 것은 링크와 꼴이 멀쩡하다는 뜻이지 사실이 맞다는 근거가 아닙니다.

전체 검토를 명시적으로 요청받거나 index, contract가 손상됐을 때만 `rules/*.md`를 번호 순서로 읽습니다.
