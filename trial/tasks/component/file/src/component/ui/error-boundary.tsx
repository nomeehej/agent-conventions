import {ErrorBoundary as LibraryErrorBoundary} from "react-error-boundary";

import type {ReactNode} from "react";

// -----------------------------------------------------------------------------------------------------------------------------------------
// ErrorBoundary 컴포넌트의 프롭스
//
// fallback  하위 트리에서 오류가 발생한 경우, 하위 트리 대신 표시되는 화면입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface ErrorBoundaryProps {
	fallback: ReactNode;
	children: ReactNode;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 오류 경계
//
// @desc  하위 트리의 렌더와 조회에서 발생한 오류를 받아 대체 화면을 표시합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const ErrorBoundary = (props: ErrorBoundaryProps) => (
	<LibraryErrorBoundary fallback={props.fallback}>{props.children}</LibraryErrorBoundary>
);
