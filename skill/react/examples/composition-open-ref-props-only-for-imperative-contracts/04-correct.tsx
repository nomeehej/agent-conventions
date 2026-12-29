// -----------------------------------------------------------------------------------------------------------------------------------------
// SearchInput 컴포넌트의 핸들
//
// focusAndSelect  결과 목록에서 검색 입력으로 포커스를 이동하고, 입력된 검색어를 선택합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface SearchInputHandle {
	focusAndSelect: () => void;
}

export interface SearchInputProps {
	ref?: Ref<SearchInputHandle>;
}

export const SearchInput = (props: SearchInputProps) => {
	const inputRef = useRef<HTMLInputElement>(null);

	useImperativeHandle(props.ref, () => ({
		focusAndSelect: () => {
			inputRef.current?.focus();
			inputRef.current?.select();
		},
	}));

	return <input ref={inputRef} className={clsx("searchInput__root")} aria-label="검색어" />;
};
