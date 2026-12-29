import dayjs from "dayjs";

const date_expiry_month_format = "YYYY.MM";

const expiresAt = dayjs(issuedAt).add(token_expiry_hours, "hour");
const expiresLabel = expiresAt.format(date_expiry_month_format);
