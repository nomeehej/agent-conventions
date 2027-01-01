---
layer: brief
checkedBy: `check.ts --rule 2.1`(`useGet…`, `…Suspense`, react-query 훅과 `mutate`를 부르는 바인딩의 이름)
---

# 쿼리와 뮤테이션 바인딩의 `response`, `mutation` 접두사

조회 바인딩은 훅 이름의 `use`(`useGet…`은 `useGet`)를 `response`로,
뮤테이션 바인딩은 `use`를 `mutation`으로 바꿔 짓습니다.
합친 쿼리는 `response` 뒤에 결과 이름을 쓰고 `useSuspenseQueries`면 끝에 `Suspense`를 둡니다.

쿼리와 뮤테이션의 지역 바인딩 이름은 생성된 훅 이름에서 만듭니다.
TanStack Query 문서의 `query`, `mutation` 같은 이름으로는 생성된 훅을 찾을 수 없습니다.
어느 API의 훅인지 알 수 없기 때문입니다.

| 바인딩 | 이름 |
| --- | --- |
| 생성된 조회 훅 하나 | `use`를 `response`로 바꿉니다. 이름 맨 앞에 `Get`이 오면 `useGet`까지 바꿉니다 |
| 생성된 뮤테이션 훅 하나 | `use`만 `mutation`으로 바꿉니다 |
| 여러 쿼리를 합친 바인딩 | `response` 뒤에 결과 이름을 씁니다. `useSuspenseQueries`를 사용하면 끝에 `Suspense`를 유지합니다 |

훅 하나를 받는 바인딩은 훅 이름의 나머지 낱말을 모두 유지합니다.
이름 중간의 `Get`도 그대로 둡니다.

**Incorrect 1 (쿼리와 뮤테이션 바인딩 이름이 제각각입니다):**

```ts
const responseGetProductListSuspense = useGetProductListSuspense();
const removeApi = useProductRemove();
```

**Correct 1 (지역 바인딩 접두사를 통일합니다):**

```ts
const responseProductListSuspense = useGetProductListSuspense();
const mutationProductRemove = useProductRemove();
```
