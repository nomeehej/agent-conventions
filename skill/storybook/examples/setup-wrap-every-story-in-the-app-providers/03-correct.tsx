// .storybook/story-providers.tsx
import {QueryClient, QueryClientProvider} from "@tanstack/react-query";
import {type ReactNode, useState} from "react";

interface StoryProvidersProps {
	children: ReactNode;
}

// 앱의 query client는 실패한 읽기를 두 번 다시 시도해서 오류 상태의 story가 늦게 그려진다.
// 그래서 다시 시도하지 않는 client를 story마다 새로 만든다.
export const StoryProviders = (props: StoryProvidersProps) => {
	// [!code ++]
	const [queryClient] = useState(() => new QueryClient({defaultOptions: {queries: {retry: false}}}));

	return <QueryClientProvider client={queryClient}>{props.children}</QueryClientProvider>;
};
