## Checks

- `node script/blueprint/check-docs.mjs` → 검사 통과
- 링크와 문서 색인: 없는 문서, 그림, 앵커 0. 색인에 빠진 문서 0
- 질의 꼴, 추천 하나, 서술 어미, 표 칸 수: 위반 0
- 열린 질의 수: 화면 설계서 합 2 = `questions.md` 목록 2
- `node script/blueprint/check-scenarios.mjs docs/design/screen/orders.md test/1-orders` → 시나리오 23개, 테스트와 일치
- 눈 확인: Orders table 절을 GitHub 화면에서 밝은 테마와 어두운 테마로 열어 봄
