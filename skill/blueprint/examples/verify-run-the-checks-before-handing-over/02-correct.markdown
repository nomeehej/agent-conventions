## Checks

- `node script/blueprint/check-docs.mjs` → 검사 통과
- 링크와 문서 지도: 없는 문서, 그림, 앵커 0. 지도에 빠진 문서 0
- 번호 중복, 추천 하나, 서술 어미, 표 칸 수: 위반 0
- 열린 카드 수: 화면 문서 합 2 = `questions.md` 목록 2
- `node script/blueprint/check-scenarios.mjs docs/design/screen/orders.md test/1-orders` → 시나리오 23개, 테스트와 일치
- 눈 확인: Orders table 절을 GitHub 화면에서 밝은 테마와 어두운 테마로 열어 봄
