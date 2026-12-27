---
title: Keep UI, Widget, and Page Ownership Separate
titleKo: 의존 대상에 따른 컴포넌트의 `ui`, `widget`, `page` 구분
impact: CRITICAL
impactDescription: 공용 책임과 화면 전용 책임이 같은 레이어에 섞이지 않습니다
appliesWhen:
  - 컴포넌트를 `ui`, `widget`, `page` 중 어느 소유 레이어에 둘지 정할 때
  - 컴포넌트를 레이어 사이에서 옮기거나 공용화할 때
  - `ui`나 `widget` 컴포넌트가 쿼리, 뮤테이션, 라우터 훅, 화면 스토어를 새로 호출하거나 화면 타입을 참조할 때
reviewWith: ownership-place-owner-files-in-role-folders
tags: ownership, widget, naming
---

## Keep UI, Widget, and Page Ownership Separate

**Impact: CRITICAL (공용 책임과 화면 전용 책임이 같은 레이어에 섞이지 않습니다)**

컴포넌트의 레이어는 사용 횟수나 조립 규모가 아니라 **무엇에 의존하는지**로 나눕니다.

### 판단 기준

```mermaid
flowchart LR
	q1{"화면의 데이터, 흐름,<br>모양에 의존하는가?"} -- 아니요 --> q2{"도메인에<br>의존하는가?"} -- 아니요 --> r3("ui")
	q1 -- 예 --> r1("page")
	q2 -- 예 --> r2("widget")
```

아래 표의 첫 네 조건 중 하나라도 걸리면 `page`입니다.

| 조건 | 레이어 |
| --- | --- |
| 화면의 응답, 화면 전용 가공 타입이나 라우트 search 파라미터를 프롭스 타입에서 참조함 | `page` |
| 쿼리, 뮤테이션, 라우터 훅, 화면 스토어를 직접 호출함 | `page` |
| 해당 화면의 `Suspense` 경계, 폼 프로바이더, 모달을 여는 조건을 소유함 | `page` |
| 그 화면 내용물의 모양을 따르는 대체 화면(스켈레톤)이거나 그 화면의 새 창 내용임 | `page` |
| 위 네 조건에 하나도 걸리지 않고 도메인에 의존함 | `widget` |
| 위 네 조건에 하나도 걸리지 않고 도메인에 의존하지 않음 | `ui` |

### 유의 사항

- 도메인에 의존한다는 말은 도메인 타입(`Product`, `ProductStatus`)을 프롭스로 받거나 도메인 낱말을 렌더한다는 뜻입니다.
- 좌표 배열처럼 도메인이 정해지지 않은 입력만 받으면 도메인에 의존하지 않습니다.
- 여러 `ui` 부품을 조립해도 도메인에 의존하지 않으면 `ui`입니다.
- 범용 틀이거나 한 화면에서만 쓴다는 사실은 `page`의 근거가 아닙니다.
- 파일 이름과 심볼에는 `ownership-name-component-files-after-their-symbols`를 적용합니다.

참고: [TkDodo: React Query와 컴포넌트 계층의 관심사
분리](https://tkdodo.eu/blog/react-query-as-a-state-manager#a-note-on-separation-of-concerns),
[Feature-Sliced Design: 레이어 정의](https://feature-sliced.design/docs/reference/layers#layer-definitions).

**Incorrect 1 (라우터 훅을 부르는 화면 전용 로직이 `widget`에 남아 있습니다):**

<<< ../examples/ownership-layer-component-boundaries/01-incorrect.tsx

**Correct 1 (라우터 훅을 호출하는 코드는 화면 레이어에 둡니다):**

<<< ../examples/ownership-layer-component-boundaries/02-correct.tsx

**Incorrect 2 (화면 타입, 훅과 무관한 부품을 사용 횟수만으로 화면 레이어에 둡니다):**

<<< ../examples/ownership-layer-component-boundaries/03-incorrect.tsx

**Correct 2 (화면 타입, 훅과 무관한 도메인 부품은 `widget`에 둡니다):**

<<< ../examples/ownership-layer-component-boundaries/04-correct.tsx

**Incorrect 3 (도메인에 의존하지 않는 그래프 그리기를 조립 규모만 보고 `widget`에 둡니다):**

<<< ../examples/ownership-layer-component-boundaries/05-incorrect.tsx

**Correct 3 (도메인에 의존하지 않는 조합은 `ui`에 둡니다):**

<<< ../examples/ownership-layer-component-boundaries/06-correct.tsx

**Correct (도메인에 의존하는 조립은 `widget`에 두고 `ui` 부품을 씁니다):**

<<< ../examples/ownership-layer-component-boundaries/07-correct.tsx
