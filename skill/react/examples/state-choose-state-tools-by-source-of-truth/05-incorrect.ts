// 테마는 모든 화면이 읽습니다. Context를 루트에 두고 화면마다 Provider를 찾아 올라갑니다.
const ThemeContext = createContext<Theme>("light");
