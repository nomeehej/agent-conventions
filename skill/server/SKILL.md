---
name: convention-server
description: Use when planning, writing, modifying, or explicitly reviewing server code — HTTP routes, services, database queries, transactions, table definitions, migrations, access checks, error responses, API documentation text, app assembly, or the lint that enforces server layers.
metadata:
  author: agent-conventions
  version: "1.0.0"
---

# Server Convention

## 범위와 용어

- 범위에 드는 것: 서버의 HTTP 계약, API 문서의 글, 업무 동작, 쿼리와 표, 파일 배치, 조립과 로그, 층의 린트의 실제 변경과 명시적인 검토.
- 범위에 들지 않는 것: 화면에서 서버를 부르는 코드, 동작이 그대로인 서버 테스트만의 변경, read-only 문맥.
- 예제는 Hono, Drizzle, PostgreSQL이며, 다른 프레임워크에는 층과 가져오기의 기준을 적용합니다.
- 적용되지 않는 규칙으로 범위를 넓히지 않고, 고치지 않는 파일의 층을 함께 정리하지 않습니다.
- 표 이름, 상태 이름, 잠그는 순서는 그 저장소의 프로젝트 계약을 따릅니다.
- **모듈**은 제품의 개념 하나의 폴더이며 typescript 규칙의 소유자입니다.
- **층**은 route(HTTP), service(업무의 순서), query(DB), function(순수한 판단과 계산)이고, 스키마, 상수, 타입은 **바탕**입니다.
- **바깥**은 이 프로세스와 DB를 뺀 나머지이고, **후속 처리**는 저장한 뒤의 메일, 알림, 캐시 비우기입니다.

## 함께 여는 스킬

`convention-typescript`를 항상 함께 활성화합니다.
서버 테스트의 층, 실제 DB, 사례의 수는 테스트 규칙이 정합니다.

## 마무리 확인

변경 diff에서 해당하는 코드가 있으면 예인지 확인합니다.

- 2.1: route, service, query, function이 각자 자기 층의 일만 합니까?
- 2.3: 시각, 금액, 두 필드의 비교를 `_function`에 뒀습니까?

다 고치고 `node <스킬 폴더>/check.ts --all <바꾼 파일>`을 한 스킬에서만 실행해 모든 스킬의 검사를 돌립니다.
프로젝트가 자동으로 실행하면 생략합니다.
위반은 file/line과 수정안으로 보고합니다.
lint, typecheck, build, 테스트 통과는 컨벤션을 지켰다는 근거가 아닙니다.
전체 검토를 요청받으면 `rules/*.md`를 번호 순서로 읽습니다.

<!-- rules:start -->

## 판단하는 규칙

규칙의 원문은 `rules/NN-MM.md`입니다. 1.2는 `rules/01-02.md`입니다.
요지만으로 정할 수 없는 경우에만 그 파일을 엽니다.

**1.1** 서버 코드는 개념의 모듈 `src/module/<단수>`에 한 단계로 묶고, 모듈 이름은 API 주소의 첫 명사(`/api`, `/v1`, `/admin`,
`/webhooks`는 건너뜀)입니다.
`src` 아래 폴더는 `module`, `http`, `database`, `util`, `constant`, `type`, `config`뿐입니다.

**1.3** 새 코드의 자리는 의존하는 것이 정합니다. 표 정의는 `database/table`, HTTP는 route(공용이면 `http`), 요청과 응답의 모양은
`<모듈>.schema.ts`, 실행하는 SQL은 `_query`, 안 하는 조각은 `database/_sql`(한 query용은 그 안), `database`, 바깥, 난수,
상태 객체는 `_service`, 나머지 함수는 `_function`입니다.
모듈은 상태를 바꾸면 바꾸는 표의, 읽으면 `from` 표의 주인입니다.

**1.4** service는 업무의 말(`placeOrder`, 읽기만 하면 `read`), query는 행의 말(`find`, `load`, `save`, `remove`, `lock`, `has`,
`count`, `sum`)로 이름을 지어 두 층의 이름이 겹치지 않게 합니다.
`update`, `handle`, `process`, `ById`는 쓰지 않고, 행의 뜻을 바꾸는 조건(`loadUnsentRefunds`)은 이름에 넣습니다.

**2.1** route는 입력과 요청한 사람을 읽어 service 하나를 부르고 결과를 상태 코드로 옮기며, service는 트랜잭션, 판단 호출, 후속
처리, 바깥 호출의 순서를 맡습니다.
query는 행을 읽고 쓰고 잠그기만, function은 받은 값의 판단과 계산만 하고, 읽기도 service를 거치며 층이 다른 일은 자기
파일로 나눕니다.

**2.3** 되는지와 무엇을 쓸지는 `_function`의 순수 함수가 `now`까지 인자로 받아 정하며, DB, 로그, 시계, 난수, 환경 값을 쓰지
않습니다.
service에는 행 없음, 받은 `status`, 값 하나가 정해진 값이나 요청한 사람과 같은지의 비교 하나만 남기고, 크기 비교와 그
밖의 판단, 계산은 부르는 곳이 하나여도 옮깁니다.

**2.4** DB 연결, 바깥의 클라이언트, 캐시, 구독 목록은 파일 최상위에서 만들지 않고, `app.ts`나 `main.ts`가 `create…` 함수로 한 번
만들어 인자로 넘깁니다.
환경 값도 `create…`의 인자로 받습니다.

**3.1** 핸들러는 검증된 입력(`context.req.valid`), 요청한 사람, 지금 시각을 읽어 service 하나를 부르고, 거절과 성공을 HTTP로
옮기기만 합니다.
둘째 service 호출, 저장 뒤의 메일, 저장된 값이나 요청한 쪽에 따른 거절은 service에 두고, 행 하나를 응답 하나로 바꾸는
function만 핸들러가 부릅니다.

**3.2** 요청만 보고 아는 조건(형식, 길이, 범위, 정해진 값, 필드 사이의 관계)은 `<모듈>.schema.ts`의 요청 스키마가 400으로 거르고
service에서 다시 검사하지 않습니다.
문자열은 최소와 최대 길이, 숫자는 정수 여부와 범위, 배열은 최대 개수를 이름 붙인 상수로 적고 JSON 본문의 계약에는
`required: true`를 적습니다.
요청 스키마를 응답에 다시 쓰지 않습니다.

**3.3** 응답은 `build<이름>Response` function이 내보낼 필드를 하나씩 적어 만들고, 반환 타입은 응답 스키마에서 끌어냅니다.
DB의 행과 그 전개, `omit`의 결과는 보내지 않고(이미 응답 모양으로 조립한 값은 그대로 보냄), 응답 스키마를 선언해도 남는
필드는 그대로 나갑니다.

**3.4** 오류는 `code`가 있는 한 모양이고, 핸들러는 `return answerRefusal(context, result)` 한 줄로 거절을 옮기며 HTTP 상태는
`http/_constant`의 코드 목록에 적습니다.
스키마 위반 400, 로그인 없음 401, 권한 없음과 남의 대상 403(존재를 숨기면 404), 없음 404, 상태 충돌 409이고 422는 쓰지
않습니다(이미 약속한 API는 유지).
거절을 더하면 계약의 `buildErrorContent` 코드도 고치고, 어느 주소나 같은 400, 401, 415, 429, 500과 `access`의 403은
`responses`에 적지 않습니다.

**3.7** `summary`는 프로젝트의 동작 명사(`조회`, `생성`, `수정`, `삭제`, `전송`)로 끝나는 30자 이하 명사구이고, `description`은
하는 일과 범위, 호출 뒤의 일, 필드 둘 이상의 규칙만 다섯 문장 안에 적습니다.
필드, 거절, 권한의 조건은 그 필드, 오류 코드 목록, `access`에만 적고 표와 함수 이름은 적지 않습니다.
응답의 `description`은 `주문 없음` 같은 명사구이고 빈 배열의 뜻은 한 문장으로 덧붙이며, `tags`는 모듈 이름 하나입니다.

**3.8** 요청과 응답의 필드(주소, 쿼리 값 포함)마다 `description`과 `example`을, 요청 본문 스키마에는 통과하는 본문 `example`을
하나 더 적습니다.
설명은 명사구로 시작해 조건을 `~인 경우, ~합니다`, 단위와 기본값을 `[unit: sec]`, `[default: 20]`, 열거 값의 뜻을 값마다
적습니다.
객체와 객체 배열은 `description`만 적고 예시는 지어낸 값을 쓰며, 필드 설명을 코드의 상자에 되풀이하지 않습니다.

**4.1** service 하나가 업무 동작 하나를 커밋 뒤의 메일과 캐시 비우기까지 맡습니다.
함께 저장할 service는 `transaction`을 넘겨 부르고, 바깥 호출을 하는 service는 트랜잭션에서 부르지 않되 함께 저장해야
하면 그 호출을 행으로 바꿉니다.
거절할 수 있는 service는 첫 쓰기보다 앞에서 부르고, 규칙이 다른 동작은 `boolean` 인자로 합치지 않습니다.

**4.2** 입력, 저장된 상태, 바깥의 답으로 정해지는 거절은 `{status: "no_order"} as const`로 돌려주고, 일어나면 안 되는 오류만
던집니다.
거절의 `status`는 응답의 `code`가 되는 `snake_case` 까닭(`error`, `failed` 금지)이고 성공에도 이름을 붙이되, 거절이
없으면 값을 그대로 돌려줍니다.
`catch`는 `onError`, 타이머, 실패해도 성공인 바깥 호출, 묶음의 한 건, `/health`에만 둡니다.

**4.4** 메일, 파일, 결제 같은 바깥 호출은 트랜잭션 콜백에 두지 않고 기다리는 시간의 한도를 둡니다.
빠져도 되는 알림은 커밋 뒤에 불러 실패를 기록만 하고, 빠지면 안 되는 일은 할 일의 행을 같은 트랜잭션에 저장해 타이머가
보냅니다.
결과가 있어야 저장하면 먼저 부른 뒤 잠근 행으로 다시 판단하되, 남으면 안 되는 호출(결제 승인)은 대기로 저장하고 부른 뒤
결과를 저장합니다.

**4.6** 쓰는 service의 본문은 조회, 저장, 후속, 결과의 차례이고, 거절은 까닭을 안 줄 바로 아래에서 돌려줍니다.
응답에만 쓰는 읽기는 저장 뒤에 하고, 분기마다 저장과 후속이 다르면 service를 나눕니다.

**5.3** 표마다 주인 모듈이 하나이고 쓰거나 잠그는 query는 주인의, 읽는 query는 `from` 표 주인의 `_query`에 둡니다.
주인은 주소의 첫 마디와 이름이 같은 모듈, 이름이 다른 표나 모듈로 시작하면 그쪽, 함께 지워지는 딸린 표면 가리키는
표(회사처럼 거의 모든 표가 딸린 표는 제외)의 주인, 그 밖은 자기 이름의 모듈입니다.
다른 모듈의 표는 그 query로, 업무 규칙이 걸리면 그 service에 `transaction`을 넘겨 바꿉니다.

**5.4** 늘 참인 조건은 코드의 검사 대신 `unique`, `notNull`, `references`, `check`로 지키고, 두 번 올 수 있는 요청은 부르는 쪽이
정한 ID를 `unique` 열에 저장합니다.
있어서 못 넣는 것이 정상이면 `onConflictDoNothing({target})`으로 넣어 돌아온 행이 없을 때 service가 거절하고, 제약의
오류를 `catch`로 읽지 않습니다.
요청에서 온 ID의 행이 없는 것은 먼저 읽어 거절합니다.

**5.5** 표 변경은 지금 도는 코드가 그대로 도는 단계로 나눠 배포하고, migration은 새 코드보다 먼저 적용합니다.
이름과 타입은 새 열에 함께 쓰기, 채우고 읽기, 옛 열을 코드에서 빼기, 지우기의 차례로 바꾸며, 적용한 migration은 고치지
않습니다.

**6.2** 처리하지 못한 오류는 잡는 자리에서 `logError({place, error})`로 한 번만 남기며, 거절은 남기지 않습니다.
비밀값, 요청 본문, `params` 전체, DB 오류 메시지는 적지 않고, `console`은 `log` 모듈에서만 씁니다.
`place`는 요청이면 주소의 틀(`DELETE /orders/:id`), 그 밖에는 하던 일의 이름입니다.

**7.1** 층의 규칙은 typescript 7.1의 설정에 Biome의 가져오기 금지와 `grit` 플러그인을 더해 막습니다.

**7.2** 층의 린트를 못 지키는 파일은 `warn`으로 낮추지 않고 파일 하나씩 예외로 적으며, 새 파일은 적지 않습니다.
고친 파일의 예외는 지우고, 옮기기와 고치기는 한 변경에 섞지 않습니다.

## 검사가 보는 규칙

`check.ts --all`과 컨벤션 설정을 켠 린트가 위반을 알리므로 `직접 확인:`의 부분만 더 확인합니다.
둘 중 하나라도 돌리지 못하면 전부 직접 확인합니다.

**1.2** 모듈 바로 아래에는 `<모듈>.route.ts`, `<모듈>.schema.ts`와 테스트만 두고, 나머지는 파일이 하나여도 `_service`, `_query`,
`_function`, `_constant`, `_type`에 둡니다.
파일 이름은 내보낸 것(`_constant`는 주제)이며 `.service.ts` 접미사와 하위 폴더는 두지 않습니다.

**2.2** 가져오기는 route, service, query, function, 바탕(스키마, 상수, 타입)의 아래로만 가고 `import type`도 셉니다.
route는 query, 표, ORM, 다른 route를, service는 HTTP, 표, ORM을, query는 HTTP와 service를, function은 DB와 위층을
가져오지 않고, `config`는 `app.ts`, `main.ts`, `script`, 테스트만 가져옵니다.
요청 스키마가 function을, `_type`이 행의 타입을 끌어낼 표 정의의 타입을, 어느 층이든 `Database`, `Transaction` 타입을
가져오는 것은 됩니다.

**3.5** 모든 HTTP 계약은 `access`를 받는 `createApiRoute`로 만들어 `openapi`로 연결하고, 누구나 부르는 주소(service가 서명을
확인하는 웹훅 포함)도 `public`을 적습니다.
핸들러에서 역할을 비교하지 않고, 대상을 봐야 아는 권한은 읽은 service가 막으며 목록의 범위는 모두 읽고 거르지 않고
query의 조건으로 넘깁니다.
남의 대상은 프로젝트가 404로 정하지 않았으면 403이며, 행 하나의 판단과 목록의 조건은 같은 변경에서 함께 고칩니다.
직접 확인: 핸들러의 역할 비교, 남의 대상을 막는 service의 403, 목록의 범위

**3.6** HTTP 계약은 상수로 빼지 않고 `.openapi(createApiRoute({…}), 핸들러)`의 첫 인자에 적고, 여러 주소는 같은 router에 이어
부릅니다.
`path`는 `/orders/{id}`처럼 주소 전체를 적고 `app.ts`는 앞부분 없이 연결합니다.

**4.3** 트랜잭션은 service만 열며, 쓰는 문장이 둘 이상이거나 읽은 값으로 판단해 쓰면 열어 `lock…` query로 잠그고, 판단하고,
씁니다(있는지, 누구의 것인지만 보면 잠그지 않습니다).
거절을 돌려주면 커밋되므로 모든 거절을 첫 쓰기보다 앞에 두고(쓰기 하나의 결과로 아는 거절은 그 쓰기를 맨 앞에), 콜백
안에서는 받은 `transaction`만 씁니다.
잠금은 `for("no key update")`(지울 때만 `for("update")`)이고, 여러 행은 모든 service가 같은 순서(표는 프로젝트가 정한
순서, 한 표의 행은 기본 키 오름차순)로 잠급니다.
직접 확인: 트랜잭션을 여는 조건, 거절의 위치, 잠금

**4.5** DB를 쓰는 service와 query는 `database`나 `transaction`을 첫 인자, 오래 쓰는 객체를 다음, 값을 마지막 인자 하나로
받습니다.
지금 시각은 route와 타이머가 읽어 `params.now`로 넘기고 DB의 `now()`나 열의 기본값에 맡기지 않으며, 새 ID와 토큰은
service가 만듭니다.
직접 확인: 인자의 차례, DB의 `now()`, 새 ID

**5.1** query는 SQL을 실행해 행(`find`는 하나나 `undefined`, `load`는 배열), 개수, 있는지만 돌려주고, 트랜잭션을 열거나, 읽은
값으로 갈려 다른 문장을 실행하거나, 거절 `{status}`를 만들지 않습니다.
`where` 하나로 적을 수 있는 조건(`count + change >= 0`)은 적고, 고치거나 지우는 문장에는 선택 조건을 두지 않습니다.
보이는 범위는 `owner: string | undefined`처럼 부르는 쪽이 꼭 적게 받고, 요청의 값은 매개변수로 넣으며 `sql.raw`는 쓰지
않습니다.
직접 확인: 판단에 따른 분기, 고치거나 지우는 문장의 선택 조건, 범위의 매개변수

**5.2** query 둘 이상이 쓰는 조건, 식, 서브쿼리는 한 모듈 안이어도 `database/_sql/build-<뜻>.ts`의 `build…` 함수에 두고, 한
query만 쓰면 그 안에 적습니다.
조각은 실행하지 않고 서브쿼리를 만들 때만 `database`를 받으며, 모양이 같아도 뜻이 다르면 따로 둡니다.
직접 확인: 두 query가 쓰는 조각의 위치

**6.1** `app.ts`는 `createApp`만 내보내고 DB 연결, 포트, 타이머, 종료 신호는 `main.ts`, 한 번 도는 일은 `script`에 둡니다.
타이머와 스크립트는 `now`를 넘겨 service 하나만 부르고, 타이머는 실패를 잡아 기록하며, 두 번 실행해도 결과가 같게
합니다.
직접 확인: 스크립트의 SQL과 판단, 타이머의 `.catch`, 두 번 실행한 결과

<!-- rules:end -->
