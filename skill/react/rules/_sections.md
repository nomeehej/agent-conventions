# 섹션

이 파일은 React 컨벤션 규칙의 섹션 순서, 영향도, 설명을 정의합니다.

## 1. Ownership and Boundaries (ownership)
**TitleKo:** 소유와 경계
**Lead:** 레이어 구분, 파일 이름, 평평한 폴더와 역할 폴더, 가져오기 경계, 라우트 프레임과 그룹, 화면 전용 훅과 라이브러리 생명주기
**Impact:** CRITICAL
**Description:** `ui`, `widget`, `page` 세 레이어의 소유 경계가 분명해야 코드를 예측 가능하게 배치할 수 있습니다.
폴더는 레이어와 역할에 맞춥니다.
파일 이름은 심볼을 따릅니다.
가져오기는 하위 레이어로만 향합니다.
폴더 밖에서는 진입 파일과 역할 폴더만 가져옵니다.
공통 외곽은 라우트 프레임에 두어 그룹 폴더로 묶습니다.
폴더 안은 평평하게 둡니다.
생명주기는 해당 컴포넌트가 관리합니다.
순수 계산은 훅으로 감싸지 않습니다.

## 2. Server Data Flow (data)
**TitleKo:** 서버 데이터 흐름
**Lead:** 바인딩 접두사, query.select 가공, combine, 원본 이름 유지, 실패 처리 자리, 무효화
**Impact:** HIGH
**Description:** 쿼리와 뮤테이션의 바인딩 이름에 API 출처를 드러냅니다.
응답 가공은 `query.select`처럼 출처에 가까운 곳에서 처리합니다.
실패 처리와 무효화는 호출한 곳에서 맡습니다.

## 3. Typing and Contracts (typing)
**TitleKo:** 타입과 계약
**Lead:** 핸들러와 래퍼 프롭스 타입의 출처, 공개 프롭 범위, DOM 속성을 여는 세 단계, 래퍼 형태와 전달
**Impact:** CRITICAL
**Description:** React 핸들러 타입과 래퍼가 제공하는 프롭 계약을 선언에 명시합니다.
라이브러리 래퍼는 허용할 프롭 범위를 좁히고 구조에 맞는 방법으로 전달합니다.
일반 TypeScript 타입 규칙은 동반 스킬이 다룹니다.
여기서는 React 문맥만 봅니다.

## 4. Composition Strategy (strategy)
**TitleKo:** 조립 전략
**Lead:** 단일, 합성, 변형 중 선택, 합성 부품의 공개 범위, 불리언 모드 금지, children과 렌더 프롭
**Impact:** MEDIUM
**Description:** 공용 컴포넌트는 단일, 합성, 명시적 변형 중 구조를 먼저 선택하고 공개할 부품을 정합니다.
불리언 프롭으로 모드를 늘리지 않습니다.
정적 조립에는 렌더 프롭 대신 `children`을 씁니다.

## 5. Component Structure and JSX (composition)
**TitleKo:** 컴포넌트 구조와 JSX
**Lead:** props 읽기, 이름 붙인 핸들러, ref와 Activity, 프롭스 interface 위치, JSX 분기, 본문 순서, 컴포넌트를 만드는 조건
**Impact:** HIGH
**Description:** 프롭스 계약은 컴포넌트 바로 위에 선언하고 값은 `props.`로 읽어 출처를 남깁니다.
본문은 훅, 핸들러, 이펙트, 반환 순으로 읽힙니다.
JSX 안에는 동작을 숨기지 않습니다.
컴포넌트를 컴포넌트 안에서 정의하지 않습니다.
컴포넌트는 요구하는 표시가 있을 때만 만들고 파일 하나에 하나만 둡니다.
`ref`는 실제 명령형 계약이 있을 때만 엽니다.
`Activity`는 숨긴 상태와 DOM을 보존해야 할 때만 씁니다.
`Fragment`와 조건부 렌더링은 형태를 하나로 고정합니다.

## 6. Screen File Discipline (screen)
**TitleKo:** 화면 파일 규율
**Lead:** 라우트 진입 파일의 역할, 이른 추상화 금지, 파생값 자리
**Impact:** MEDIUM
**Description:** 라우트 진입 파일에 화면 흐름과 경계 배치를 드러냅니다.
파생값은 사용처에서 계산하고 필요가 확인되기 전에 분리하지 않습니다.

## 7. Runtime Boundaries (runtime)
**TitleKo:** 런타임 경계
**Lead:** Suspense 경계 자리, 로딩과 실패 분기 제거, 오류 경계의 범위
**Impact:** HIGH
**Description:** 화면 표시를 막는 로딩과 오류는 경계에서 처리합니다.
`Suspense`와 오류 경계의 위치를 정합니다.
경계가 처리할 분기는 화면 본문에 남기지 않습니다.

## 8. State Ownership and Updates (state)
**TitleKo:** 상태 소유와 갱신
**Lead:** 렌더 중 파생값 계산, 상태 도구 선택, 스토어로 올릴 판단, 함수형 setState, useEffectEvent, 이펙트의 이름, URL 파싱 이름
**Impact:** HIGH
**Description:** 상태는 값의 수명과 소유자에 맞는 도구로 선택합니다.
파생값은 저장하지 않고 렌더에서 계산해야 합니다.
여러 화면이 공유하는 판단만 전역 스토어에 둡니다.
이전 상태에 의존하는 갱신은 함수형으로 씁니다.
이펙트의 반응형 값은 의존성에 남깁니다.
이펙트에 넘기는 함수에는 하는 일을 말하는 이름을 붙입니다.
최신 값을 읽기만 하는 콜백은 `useEffectEvent`로 분리합니다.
URL 상태의 바인딩 이름을 통일해 서버 응답과 구분합니다.

## 9. Events and Interaction Flow (events)
**TitleKo:** 이벤트와 상호작용 흐름
**Lead:** handle 접두사, 커링 인자, 핸들러와 이펙트의 역할
**Impact:** HIGH
**Description:** 이벤트 핸들러는 정해진 이름을 쓰고 추가 인자는 커링으로 전달합니다.
사용자 액션에 따른 처리는 이펙트가 아닌 핸들러에서 실행합니다.

## 10. Render Performance (perf)
**TitleKo:** 렌더 성능
**Lead:** 메모이제이션 조건, 초기화 함수, 측정 뒤 미루기
**Impact:** MEDIUM
**Description:** 메모이제이션은 필요를 확인한 경우에만 적용합니다.
실제로 무거운 초기화와 갱신만 초기화 함수, 트랜지션, 지연 값으로 미룹니다.

## 11. Accessibility (a11y)
**TitleKo:** 접근성
**Lead:** 클릭과 입력 요소의 접근 가능한 이름, 입력 오류의 연결, 상태 알림, 모달 포커스
**Impact:** HIGH
**Description:** 조작할 수 있는 요소에는 스크린 리더와 테스트가 찾을 수 있는 이름을 제공합니다.
입력 오류는 그 입력에 연결하고 포커스 없이 바뀌는 상태는 알림 영역으로 알립니다.
모달은 여닫을 때 포커스를 옮기고 되돌립니다.

## 12. Documentation and Comments (docs)
**TitleKo:** 문서화와 주석
**Lead:** JSX 요소의 이유 주석 위치
**Impact:** MEDIUM
**Description:** 주석을 둘 위치와 모양, 문장은 동반 스킬인 `convention-typescript`가 정합니다.
이 섹션에서는 JSX 요소의 이유를 적는 위치만 정합니다.

## 13. Tooling (tooling)
**TitleKo:** 도구 설정
**Lead:** biome react 도메인과 추가 검사
**Impact:** MEDIUM
**Description:** React 전용 검사는 `biome` 도메인 설정으로 지정합니다.
도구가 검사하지 못하는 항목은 리뷰에서 확인합니다.
