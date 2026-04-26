const { spawnSync } = require("child_process");
const fs = require("fs");

const result = spawnSync("npx.cmd", ["tsc", "-b", "--pretty", "false", "--force"], {
  encoding: "utf8",
});

const output = `${result.stdout || ""}${result.stderr || ""}\nEXIT:${result.status}\n`;
fs.writeFileSync("tsc-output-3.txt", output);
process.exit(result.status ?? 0);
