import {Button as MuiButton} from "@mui/material";
import type {ButtonProps as MuiButtonProps} from "@mui/material";
import {clsx} from "clsx";
import type {ButtonHTMLAttributes} from "react";

// -----------------------------------------------------------------------------------------------------------------------------------------
// Button 컴포넌트의 프롭스
//
// @constraint  스타일을 변경하는 sx, classes, component는 프롭으로 공개하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
	color?: MuiButtonProps["color"];
	variant?: MuiButtonProps["variant"];
	size?: MuiButtonProps["size"];
}

export const Button = (props: ButtonProps) => <MuiButton {...props} className={clsx("button__root", props.className)} />;
