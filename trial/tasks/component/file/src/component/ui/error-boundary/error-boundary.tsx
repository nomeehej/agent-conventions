import {ErrorBoundary as ReactErrorBoundary} from "react-error-boundary";

import type {ReactNode} from "react";
import type {ErrorBoundaryProps as ReactErrorBoundaryProps} from "react-error-boundary";

// -----------------------------------------------------------------------------------------------------------------------------------------
// ErrorBoundary 컴포넌트의 프롭스
//
// fallback  하위 트리에서 오류가 발생한 경우, 하위 트리 대신 표시되는 화면입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface ErrorBoundaryProps {
	fallback: ReactErrorBoundaryProps["fallback"];
	children: ReactNode;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 오류 경계
//
// @desc  하위 트리의 렌더나 조회에서 오류가 발생한 경우, 대체 화면을 표시합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const ErrorBoundary = (props: ErrorBoundaryProps) => (
	<ReactErrorBoundary fallback={props.fallback}>{props.children}</ReactErrorBoundary>
);
