type LogSink = (message: string, level: "info" | "error") => void;

// [!code ++]
const noopLog: LogSink = (_message, _level) => {};
