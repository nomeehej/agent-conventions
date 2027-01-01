---
layer: brief
---

# 진입 파일에서 한 번 만들어 넘기는 오래 쓰는 객체

DB 연결, 바깥의 클라이언트, 캐시, 구독 목록은 파일 최상위에서 만들지 않고, `app.ts`나 `main.ts`가 `create…` 함수로 한 번
만들어 인자로 넘깁니다.
환경 값도 `create…`의 인자로 받습니다.

파일 최상위에서 만들면 가져오는 순간 연결되고 테스트끼리 상태가 섞입니다.

## 판단 기준

| 파일 최상위의 값 | 처리 |
| --- | --- |
| 상수, 스키마, 표 정의, HTTP 계약 | 그대로 둡니다. 바뀌지 않습니다 |
| DB 연결, 바깥 서비스의 클라이언트 | `create…` 함수로 바꾸고 진입 파일에서 부릅니다 |
| 캐시로 쓰는 `Map`, 구독자를 담은 `Set`, `let`으로 둔 마지막 값 | `create…` 함수 안의 지역 값으로 옮깁니다 |
| 환경 값으로 조립한 주소나 설정 | `create…` 함수의 인자로 받습니다. `config`는 `app.ts`, `main.ts`, `script`만 읽습니다 |

## 유의 사항

- `create…` 함수는 `_service`에 두고 돌려주는 객체의 모양은 `_type`에 둡니다. 받는 쪽은 모양만 압니다.
- 모듈은 이름에 든 개념이 정합니다(1.3).
  재고를 담는 캐시는 `stock`, 메일은 `mail`입니다.
- DB 연결을 만드는 함수는 `database/create-database.ts`에 둡니다.
- 같은 객체를 둘이 쓰면 진입 파일이 하나를 만들어 둘에게 넘깁니다.
- 프로세스 하나의 메모리에만 있는 상태는 서버를 둘 이상 띄우면 갈라집니다. 갈라지면 안 되는 상태는 DB에 둡니다.

**Incorrect 1 (환경 값과 주소가 파일을 가져오는 순간 굳어서 테스트가 바꾸지 못합니다):**

```ts
// src/module/mail/_service/send-mail.ts
import {env_mail_url} from "@/config/env";

const endpoint = new URL("/messages", env_mail_url);

export const sendMail = async (mail: Mail) => {
	const response = await fetch(endpoint, {method: "POST", body: JSON.stringify(mail)});
	if (!response.ok) throw new Error(`메일 서버가 ${response.status}로 답했습니다`);
};
```

**Correct 1 (주소를 인자로 받는 `createMailSender`를 두고 쓰는 쪽은 `MailSender`만 압니다):**

```ts
// src/module/mail/_service/create-mail-sender.ts
import type {MailSender} from "@/module/mail/_type/mail-sender";

const mail_timeout_ms = 5000;

export const createMailSender = (baseUrl: string): MailSender => {
	const endpoint = new URL("/messages", baseUrl);

	return {
		send: async (mail) => {
			const response = await fetch(endpoint, {
				method: "POST",
				headers: {"content-type": "application/json"},
				body: JSON.stringify(mail),
				signal: AbortSignal.timeout(mail_timeout_ms),
			});
			if (!response.ok) throw new Error(`메일 서버가 ${response.status}로 답했습니다`);
		},
	};
};
```

```ts
// src/module/mail/_type/mail-sender.ts
export interface Mail {
	to: string;
	template: "order-placed" | "order-canceled";
}

export interface MailSender {
	send: (mail: Mail) => Promise<void>;
}
```
