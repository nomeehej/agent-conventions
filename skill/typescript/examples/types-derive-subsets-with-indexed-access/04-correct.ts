// 이 예제의 원본에서 ProductRecord.id는 readonly입니다. UserRecord.name은 선택 필드입니다.

// ownerName은 만든 사람이 아니라 마지막으로 수정한 사람입니다.
interface ProductListRow {
// [!code ++]
	readonly id: ProductRecord["id"];
// [!code ++]
	ownerName?: UserRecord["name"];
}
