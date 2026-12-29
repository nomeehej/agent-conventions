import {TableCell as MuiTableCell} from "@mui/material";
import type {TableCellProps as MuiTableCellProps} from "@mui/material";
import {clsx} from "clsx";
import type {TdHTMLAttributes} from "react";

// -----------------------------------------------------------------------------------------------------------------------------------------
// TableCell 컴포넌트의 프롭스
//
// @constraint  MUI의 align에는 td 요소의 타입에 없는 inherit이 포함되므로, DOM 속성의 align을 제외하고 다시 선언합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface TableCellProps extends Omit<TdHTMLAttributes<HTMLTableCellElement>, "align"> {
	align?: MuiTableCellProps["align"];
	padding?: MuiTableCellProps["padding"];
}

export const TableCell = (props: TableCellProps) => <MuiTableCell {...props} className={clsx("tableCell__root", props.className)} />;
