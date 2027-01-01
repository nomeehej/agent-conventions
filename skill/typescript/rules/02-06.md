---
layer: brief
checkedBy: `check.ts --rule 2.6`(`config/env.ts` 밖의 읽기, 리터럴 대체값, 노출되는 비밀값. 테스트의 읽기, 운영체제와 CI의 값, 도구 설정 파일은 제외)
---

# `config/env.ts`를 거치는 환경 값 읽기

환경 값은 `config/env.ts`에서만 읽어 `env_` 상수로 내보내고 플래그는 `config/feature.ts`에 둡니다.
없는 키를 리터럴로 덮지 않고, 비밀값은 클라이언트에 노출되는 접두사로 읽지 않습니다.

```ts
// config/env.ts
if (!import.meta.env.VITE_API_URL) throw new Error("VITE_API_URL");

export const env_api_url = import.meta.env.VITE_API_URL;
```

다른 파일은 그 이름을 씁니다.
`import.meta.env`와 `process.env`는 직접 읽지 않습니다.

## 판단 기준

```mermaid
flowchart LR
	q1{"배포 환경마다<br>달라지는가?"} -- 예 --> q2{"기능을 켜고 끄는<br>플래그인가?"} -- 예 --> r2("config/feature.ts 의<br>feature_ 상수")
	q1 -- 아니요 --> r1("constant 폴더")
	q2 -- 아니요 --> r3("config/env.ts 의<br>env_ 상수")
```

`feature_` 상수는 `env_` 값에서 파생합니다.
`config`는 루트에만 둡니다.
배포 환경은 프로젝트 단위이기 때문입니다.

## 읽을 때 확인 사항

| 확인 사항 | 처리 |
| --- | --- |
| 키가 없음 | 리터럴로 덮지 않고 5.1에 따라 드러냅니다 |
| `VITE_` 등 외부 접두사 | 읽는 자리에서 내부 이름으로 바꿔 앱 안에 퍼지지 않게 합니다 |
| 비밀값 | 클라이언트에 노출되는 접두사로 읽지 않습니다. 그 접두사로 읽은 값은 브라우저에서 보입니다 |

참고: [Vite 문서: 환경 변수와 VITE_ 접두사](https://vite.dev/guide/env-and-mode#env-variables),
[T3 Env 문서: 스키마로 검증하는 env.ts](https://env.t3.gg/docs/core),
[Twelve-Factor App: 배포마다 달라지는 설정](https://12factor.net/config).

**Incorrect 1 (쓰는 파일마다 직접 읽고 없을 때 리터럴로 덮습니다):**

```ts
// service/product-client.ts
const baseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000";
```

```ts
// service/order-export-client.ts
const orderExportBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000";
```

**Correct 1 (`config/env.ts`가 한 번 읽고 없으면 드러냅니다):**

```ts
// config/env.ts
if (!import.meta.env.VITE_API_BASE_URL) throw new MissingEnvironmentValueError("VITE_API_BASE_URL");

export const env_api_base_url = import.meta.env.VITE_API_BASE_URL;
```

```ts
// service/product-client.ts
import {env_api_base_url} from "@/config/env";

const productClient = createClient({baseUrl: env_api_base_url});
```
