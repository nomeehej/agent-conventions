사서가 대출 기간을 늘려 줄 수 있게 `POST /loans/{id}/extension`을 만들어 줘.
부르면 반납일이 14일 뒤로 밀리고, 바뀐 대출을 돌려주면 돼. 연장한 날짜는 대출 표의 `extended_at`에 남겨 줘.
이미 반납한 대출, 반납일이 지난 대출, 이미 한 번 연장한 대출은 연장할 수 없어.
사서만 부를 수 있어야 해.
테스트도 같이 써 줘. Vitest를 쓰고 있고, 테스트용 DB는 `test/_fixture/create-test-database.ts`로 열면 돼.
