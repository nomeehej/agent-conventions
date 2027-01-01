---
layer: full
readWhen: 보조 함수를 테스트하거나 파일로 옮길 때
---

# 부르는 대표 함수 수에 따른 보조 함수 배치

대표 함수 하나만 부르는 보조는 대표 안 지역 함수로, 둘 이상이 부르면 `_function/`의 자기 파일로 둡니다.
`helpers.ts`는 만들지 않습니다.

이름을 붙인 보조 함수는 루트 `util`로 올릴 계산인지 먼저 보고 부르는 대표 함수의 수로 자리를 정합니다.
보조 함수에 이름을 붙일지는 3.3이 정합니다.

## 판단 기준

```mermaid
flowchart LR
	q1{"소유자를 지워도 남고<br>폴더 이름을 지을 수 있는가?"} -- 예 --> r3("루트 util")
	q1 -- 아니요 --> q2{"부르는 대표 함수가<br>둘 이상인가?"} -- 예 --> r2("_function 의 자기 파일")
	q2 -- 아니요 --> r1("대표 안 지역 함수")
```

| 보조 함수 | 자리 |
| --- | --- |
| 소유자를 지워도 남고 받는 값의 종류로 폴더 이름을 지을 수 있는 계산 | 루트 `util`입니다. 3.6을 따릅니다 |
| 대표 하나만 부름 | 대표 안 지역 `const` 함수로 두고 처음 부르는 줄보다 위에서 정의합니다. 테스트가 직접 가져가는 함수는 아래 `테스트가 확인하는 함수` 절을 따릅니다 |
| 같은 소유자의 대표 둘 이상이 부름 | `_function/<보조>.ts`에 내보낸 함수로 둡니다 |
| 활성화된 프레임워크 규칙이 다른 층으로 나눔 | 보조가 아니라 그 층의 대표입니다. 부르는 대표가 하나여도 그 층의 자기 파일에 둡니다 |

부르는 대표가 둘로 늘면 지역 함수를 `_function/<보조>.ts`로 옮깁니다.
하나로 줄면 남은 대표 안의 지역 함수로 되돌립니다.
다른 소유자가 `_function` 파일을 가져올 수 있는지는 활성화된 프레임워크 규칙이 정합니다.

## 테스트가 확인하는 함수

테스트 파일은 부르는 대표로 세지 않습니다.
테스트가 가져가는 것은 대표입니다.
테스트가 직접 확인하는 함수는 컴포넌트가 부르든 내보냈든 `_function`의 자기 파일에 두고 곁에 테스트를 둡니다.
대표가 부르는 보조는 테스트하려고 파일로 빼지 않고 대표의 테스트 입력으로 덮습니다.
대표의 입력으로 닿지 않는 보조의 분기는 지금 쓰이지 않는 코드입니다.

## 파일 배치 규범

| 배치 대상 | 규범 |
| --- | --- |
| 대표 함수 | 내보낸 함수 하나당 파일 하나입니다. 파일 이름은 함수 이름입니다 |
| 대표 하나만 쓰는 보조 | 대표 파일 최상위의 비공개 `const`나 다른 파일로 두지 않습니다 |
| `_function` 폴더 | 함수 파일을 하위 폴더 없이 나열합니다 |
| 타입, 상수 | `_function`에 파일로 두지 않습니다. 여러 파일이 쓰면 프레임워크 규칙이 정한 소유자의 역할 폴더에 둡니다 |
| `helper.ts`, `helpers.ts`, `utils.ts` | 여러 보조를 모으는 파일로 만들지 않습니다 |
| 테스트가 함께 쓰는 지원 파일 | 함수 하나당 파일 하나로 나누지 않습니다. 파일의 단위는 테스트 규칙이 정합니다 |

참고: [Angular 가이드: 파일 하나에 개념 하나](https://angular.dev/style-guide#one-concept-per-file),
[Angular: 막연한 파일 이름 금지](https://angular.dev/style-guide#match-file-names-to-the-typescript-identifier-within),
[John Carmack: Inlined Code](https://number-none.com/blow/john_carmack_on_inlined_code.html).

**Incorrect 1 (대표 함수 하나만 부르는 보조를 대표 파일 최상위의 비공개 `const`로 둡니다):**

```txt
page/product-detail/_function/
├── build-product-overview.ts
│     buildProductOverview   내보낸 함수
│     buildTrendChart        파일 최상위 비공개 const. buildProductOverview가 차트 둘에서 부름
│     buildTrendPoints          파일 최상위 비공개 const. buildTrendChart가 두 자리에서 부름
└── build-product-filter-request.ts
```

**Correct 1 (대표 함수 하나만 부르는 보조는 대표 안 지역 함수로 둡니다):**

```txt
page/product-detail/_function/
├── build-product-overview.ts
│     buildProductOverview   내보낸 함수
│       buildTrendPoints        본문 첫머리의 지역 함수. buildTrendChart가 두 자리에서 부름
│       buildTrendChart      그 아래 지역 함수. 차트 둘에서 부름
└── build-product-filter-request.ts
```

**Incorrect 2 (대표 하나만 부르는 보조를 테스트하려고 자기 파일로 뺍니다):**

```txt
page/product-detail/_function/
├── build-product-overview.ts
├── build-trend-chart.ts            buildProductOverview만 부름. 테스트하려고 뺌
└── build-trend-chart.test.ts
```

**Correct 2 (보조는 대표 안에 두고 대표의 테스트 입력으로 덮습니다):**

```txt
page/product-detail/_function/
├── build-product-overview.ts       buildTrendChart는 본문 안 지역 함수
└── build-product-overview.test.ts  추세 차트도 buildProductOverview 입력으로 확인
```
