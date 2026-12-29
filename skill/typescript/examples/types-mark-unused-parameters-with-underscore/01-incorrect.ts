type LogSink = (message: string, level: "info" | "error") => void;

// [!code error]
const noopLog: LogSink = () => {};
