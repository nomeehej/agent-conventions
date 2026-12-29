// .storybook/story-providers.tsx
import {QueryClient, QueryClientProvider} from "@tanstack/react-query";
import {type ReactNode, useState} from "react";

interface StoryProvidersProps {
	children: ReactNode;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// story의 공통 프로바이더
//
// @desc       story마다 새로운 QueryClient를 생성하여 하위 요소에 전달합니다.
// @exception  앱의 QueryClient는 조회를 두 번 재시도하여 오류 story가 늦게 표시되므로, 재시도하지 않도록 설정합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const StoryProviders = (props: StoryProvidersProps) => {
	// [!code ++]
	const [queryClient] = useState(() => new QueryClient({defaultOptions: {queries: {retry: false}}}));

	return <QueryClientProvider client={queryClient}>{props.children}</QueryClientProvider>;
};
