---
name: convention-server
description: Use when planning, writing, modifying, or explicitly reviewing server code — HTTP routes, services, database queries, transactions, table definitions, migrations, access checks, error responses, API documentation text, app assembly, or the lint that enforces server layers.
metadata:
  author: agent-conventions
  version: "1.0.0"
---

# Server Convention Router

## 1. 변경 범위 판정

요청, 계획, diff에서 서버 계약의 실제 변경과 명시적인 검토 범위를 가릅니다.

**범위에 드는 것**

- HTTP 주소와 핸들러, 요청과 응답 스키마, 접근 범위, 오류 응답
- API 문서에 나가는 제목, 설명, 예시
- 업무 동작, 트랜잭션과 잠금, 바깥 서비스 호출
- 쿼리, SQL 조각, 표 정의, migration
- 서버의 폴더와 파일 배치, 층 사이의 가져오기
- 앱 조립, 타이머, 스크립트, 오류 로그
- 서버의 층을 검사하는 린트 설정

**범위에 들지 않는 것**

- 화면에서 서버를 부르는 클라이언트 코드
- 동작이 그대로인 서버 테스트만의 변경
- 실행 명령만 설명하거나 기존 파일만 읽는 read-only 문맥

적용되지 않는 규칙으로 범위를 넓히지 않습니다.
이미 있는 서버에서 고치지 않는 파일의 층을 함께 정리하지 않습니다.
제품의 표 이름, 상태 이름, 잠그는 순서의 예외는 프로젝트 계약을 유지합니다.

`convention-typescript`는 항상 함께 활성화합니다.
서버 테스트의 층, 실제 DB, 사례의 수는 테스트 규칙이 정합니다.

## 2. 인덱스 훑기

활성화한 skill마다 그 `SKILL.md`의 로드 계약을 따릅니다.
이 skill과 companion 각각의 `RULES_INDEX.md`를 끝까지 훑습니다.
이 skill의 인덱스는 [RULES_INDEX.md](./RULES_INDEX.md)입니다.
각 규칙의 `appliesWhen`을 변경 범위와 대조하고 첫 match에서 멈추지 않습니다.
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

작업 중 범위가 늘거나 바뀌면 1번부터 다시 판정하고 활성 인덱스를 다시 훑습니다.
conditional companion도 다시 판정합니다.

## 5. 마무리

변경 diff를 적용한 규칙에 비춰 다시 훑습니다.
위반이 있으면 file/line과 수정안으로 보고합니다.
lint, typecheck, build, 테스트 통과는 컨벤션을 지켰다는 근거가 아닙니다.

전체 검토를 명시적으로 요청받거나 index, contract가 손상됐을 때만 `rules/*.md`를 번호 순서로 읽습니다.
