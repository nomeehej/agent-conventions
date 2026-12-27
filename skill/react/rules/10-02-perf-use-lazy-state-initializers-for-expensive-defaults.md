---
title: Use Lazy State Initializers for Expensive Defaults
titleKo: 무거운 `useState` 초기값의 초기화 함수 전달
impact: MEDIUM
impactDescription: 무거운 초기 상태 계산이 이후 렌더에서 반복되지 않습니다
appliesWhen:
  - `useState` 초기값에 `JSON.parse`, `localStorage` 읽기, 목록 전체 변환, 인덱스 생성 같은 비용이 큰 계산을 넣을 때
  - 제외: 숫자, 문자열 같은 단순 값이나 프롭을 그대로 초기값에 넣는 경우
reviewWith: perf-avoid-defensive-memoization
tags: perf, state
---

## Use Lazy State Initializers for Expensive Defaults

**Impact: MEDIUM (무거운 초기 상태 계산이 이후 렌더에서 반복되지 않습니다)**

`useState`의 초기값 계산이 무거우면 값을 직접 넣지 않고 초기화 함수로 전달합니다.
별도 측정 근거는 요구하지 않습니다.
이후 렌더의 반복 계산을 피하는 용도이기 때문입니다.

| 초기값 | 형태 |
| --- | --- |
| `JSON.parse`, `localStorage` 읽기, 목록 전체 변환, 인덱스 생성 | 초기화 함수로 감쌉니다 |
| 단순 숫자, 문자열 또는 그대로 전달하는 프롭 | 감싸지 않습니다 |
| 이후 프롭스 변화를 따라가야 하는 값 | 초기 상태로 복제하지 않습니다 |

초기화 함수에는 저장, 구독 같은 부수효과를 넣지 않습니다.
개발 환경의 `StrictMode`에서는 초기화 함수를 두 번 호출할 수 있기 때문입니다.
`localStorage`는 클라이언트에서만 읽습니다.

참고: [React 문서: useState, 초기 상태를 다시 만들지 않기](https://react.dev/reference/react/useState).

**Incorrect 1 (무거운 초기값 계산이 렌더마다 반복됩니다):**

<<< ../examples/perf-use-lazy-state-initializers-for-expensive-defaults/01-incorrect.tsx

**Correct 1 (초기화 함수로 넘겨 이후 렌더에서 다시 계산하지 않습니다):**

<<< ../examples/perf-use-lazy-state-initializers-for-expensive-defaults/02-correct.tsx
