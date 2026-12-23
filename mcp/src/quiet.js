// Standard output carries the MCP protocol and nothing else: anything the bot's modules print goes to standard error
// (where Claude keeps it in its log). Imported before everything, so it is in place when they load.
console.log = (...args) => console.error(...args);
console.info = console.log;
