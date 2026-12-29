import type {ChangeEventHandler, Ref} from "react";

// ----------------------------------------------------------------------------------------
// 검색 입력 프롭
//
// ref    결과 목록이 검색어로 포커스를 되돌릴 때 씁니다.
// label  보이는 라벨을 둘 자리가 없어 `aria-label`로만 씁니다.
// ----------------------------------------------------------------------------------------
export interface SearchInputProps {
	ref?: Ref<HTMLInputElement>;
	label: string;
	value: string;
	onChange: ChangeEventHandler<HTMLInputElement>;
}

export const SearchInput = (props: SearchInputProps) => (
		<input
			ref={props.ref}
			aria-label={props.label}
			onChange={props.onChange}
			value={props.value}
		/>
	);
