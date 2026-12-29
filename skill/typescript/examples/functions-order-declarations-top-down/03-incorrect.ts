// [!code error]
const selectedLocaleSupported = isSupportedLocale(selectedLocale);

export const isSupportedLocale = (locale: string): boolean => {
	return locale_supported_values.includes(locale);
};
