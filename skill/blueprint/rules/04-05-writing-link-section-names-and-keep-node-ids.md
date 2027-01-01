---
layer: full
readWhen: 다른 파일이나 근거 자료를 가리킬 때
---

# 절 이름 링크와 노드 id로 가리키는 참조

다른 절은 `[Filter bar](#filter-bar)`처럼 절 이름 링크로 가리키고 번호나 `여기`로 가리키지 않습니다.
Figma 노드는 링크 없이 `Figma` 칸에 id만 적습니다.

다른 절은 `[Filter bar](#filter-bar)`처럼 절 이름을 글자로 쓴 링크로 가리킵니다.
절 번호는 절을 더하거나 옮기면 바뀌고, 이름 없는 링크는 글 그대로 읽을 때 어디를 가리키는지 알 수 없기 때문입니다.

## 구성

| 대상 | 쓰는 법 |
| --- | --- |
| 같은 파일의 절 | `[Filter bar](#filter-bar)`. 글자는 제목과 같은 이름 |
| 다른 파일의 절 | 글자에 파일 이름도 적은 `[project.md Roles](project.md#roles)`. 그 절의 코드 이름은 링크 뒤에 둠 |
| 질의 카드 | `[usage-no-limit](#usage-no-limit)`. 다른 파일의 카드는 `[project.md list-state-in-url](project.md#list-state-in-url)` |
| 답을 기다리는 값 | 값 뒤에 `Fallback [usage-no-limit](#usage-no-limit)`. 다른 파일의 카드면 위 행의 링크 앞에 `Fallback` |
| 시나리오 | ID 글자 그대로 `CPL-016` |
| Figma 노드 | 표의 `Figma` 칸에 노드 id `20:112`. 링크로 만들지 않음. 노드가 둘 이상이면 행마다 하나 |
| 근거 자료 | 본문에는 `Figma 12-08`, `spec 12-01`처럼 자료 이름과 날짜. 파일, 주소, 버전은 `Sources`의 `참조 자료` 표에 한 번 |

## 앵커

링크의 앵커는 제목에서 만듭니다.
영문자는 소문자로, 빈칸은 `-`로 바꾸고 쉼표 같은 문장 부호는 지웁니다.

| 제목 | 앵커 |
| --- | --- |
| `Filter bar` | `#filter-bar` |
| `Loading, empty and errors` | `#loading-empty-and-errors` |
| `usage-no-limit` | `#usage-no-limit` |

## 관련 정의

화면 설계서에서 프로젝트 설계서의 절을 가리키는 줄은 그 절의 `관련 정의` 목록에 모읍니다.
역할, 용어, 상태 전이, 제약은 프로젝트 설계서에 한 번만 적고 화면 설계서는 가리키기만 하기 때문입니다.
목록 항목은 `- 역할의 정의: [project.md Roles](project.md#roles)`처럼 항목과 링크로 씁니다.

## 유의 사항

- `5.2절`, `두 번째 표`처럼 번호나 순서로 가리키지 않습니다.
- 링크 글자를 `여기`, `아래 참조`처럼 쓰지 않습니다.
- `[Filter bar]`처럼 주소 없는 대괄호를 남기지 않습니다. 링크가 되지 않고 글자로만 보입니다.
- 표 이름이나 구성 요소 번호를 더할 때는 `[Coupons table](#coupons-table) 3번 사용 현황`처럼 링크 뒤에 둡니다.
- 경로에 빈칸이 있으면 `[전달문](<../material/12-08 전달문.md>)`처럼 주소를 꺾쇠로 감쌉니다.

## 관련 규칙

- 3.11: 프로젝트 설계서에 한 번만 적는 정의
- 4.7: 그림의 경로와 대체 글

Figma 노드를 링크로 만들지 않는 것은 우리 선택입니다.
노드 id는 Figma 도구에 그대로 넣는 값이고, 칸마다 긴 주소를 적으면 표를 글 그대로 읽기 어렵기 때문입니다.

참고: [GitHub 문서: 글쓰기와 서식](https://docs.github.com/en/get-started/writing-on-github),
[Google 스타일 가이드: Markdown 링크](https://google.github.io/styleguide/docguide/style.html#links).

**Incorrect 1 (Figma 칸에 긴 주소와 판을 적고 규칙 칸에서 절 번호와 주소 없는 대괄호로 가리킵니다):**

```markdown
**조건 줄 구성 요소**

| 번호 | 구성 요소 | 규칙 | Figma |
| --- | --- | --- | --- |
| 1 | 상태 선택 | 전체, 초안, 진행 중, 일시 중지, 만료 | [20:112](https://figma.com/design/Ab12?node-id=20-112) |
|  |  | 기본값 = 전체. 미결 질의는 4.2절 참조 |  |
| 4 | 쿠폰 등록 | 누르면 등록 화면으로 이동 | 20:118 (Figma 12-08, 2026-12-08 판) |
|  |  | `admin` 전용. [Permissions] |  |
```

**Correct 1 (Figma 칸에는 노드 id만 두고 절과 질의는 이름 링크로 가리킵니다):**

```markdown
**조건 줄 구성 요소**

| 번호 | 구성 요소 | 규칙 | Figma |
| --- | --- | --- | --- |
| 1 | 상태 선택 | 전체, 초안, 진행 중, 일시 중지, 만료 | 20:112 |
|  |  | 기본값 = 전체. Fallback [status-default](#status-default) | 20:119 메모 |
| 4 | 쿠폰 등록 | 누르면 등록 화면으로 이동 | 20:118 |
|  |  | [project.md Navigation](project.md#navigation) `goToCouponForm` |  |
|  |  | `admin` 전용. [Permissions](#permissions) |  |
```

**Incorrect 2 (프로젝트 설계서의 절을 순서와 풀어 쓴 문장으로 가리킵니다):**

```markdown
역할의 정의는 프로젝트 설계서 세 번째 장의 첫 절을 따르고, 상태 키를 주소에 두는 이유는 [여기](project.md)에 있습니다.
```

**Correct 2 (가리키는 줄을 `관련 정의` 목록에 파일과 절 이름 링크로 모읍니다):**

```markdown
**관련 정의**

- 역할의 정의: [project.md Roles](project.md#roles)
- 상태 키를 주소에 두는 결정: [project.md list-state-in-url](project.md#list-state-in-url)
```
