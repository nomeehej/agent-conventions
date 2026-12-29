import type {ChangeEventHandler, Ref} from "react";

// -----------------------------------------------------------------------------------------------------------------------------------------
// SearchInput 컴포넌트의 프롭스
//
// ref    결과 목록에서 검색 입력으로 포커스를 이동하는 데 사용됩니다.
// label  화면에 표시할 공간이 없으므로, aria-label로만 전달됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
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
