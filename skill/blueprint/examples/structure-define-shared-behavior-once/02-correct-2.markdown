### Rules

**표기 및 계산 규칙**

| 규칙 | 내용 | 코드 |
| --- | --- | --- |
| 사용 기간 | `YYYY-MM-DD ~ YYYY-MM-DD`. [project.md Format](project.md#format) `formatDate` | `formatDate` |
| 사용 현황 | `사용 수 / 총 발급 수량` | `formatUsage` |
|  | 숫자는 천 단위 쉼표. [project.md Format](project.md#format) `formatNumber` |  |
|  | 총 발급 수량이 없으면 `제한 없음`. Fallback [usage-no-limit](#usage-no-limit) |  |
