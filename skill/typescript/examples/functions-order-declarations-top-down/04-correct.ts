export const isSupportedLocale = (locale: string): boolean => locale_supported_values.includes(locale);

// [!code ++]
const selectedLocaleSupported = isSupportedLocale(selectedLocale);
