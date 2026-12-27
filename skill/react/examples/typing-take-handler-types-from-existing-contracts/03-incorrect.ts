// [!code error]
import type {ButtonProps as MuiButtonProps} from "@mui/material";

// [!code error]
const handleSubmitButtonClick: MuiButtonProps["onClick"] = (event) => {
	event.preventDefault();
};
