const { spawn } = require("child_process");
const path = require("path");

const isWin = process.platform === "win32";
const rootDir = __dirname;
const backendDir = path.join(rootDir, "backend");
const frontendDir = path.join(rootDir, "frontend");

const uvicornCmd = isWin
  ? path.join(backendDir, ".venv", "Scripts", "uvicorn.exe")
  : path.join(backendDir, ".venv", "bin", "uvicorn");

const npmCmd = isWin ? "npm.cmd" : "npm";

console.log("Starting UNVAGUE Backend (:8000) & Frontend (:3000)...");

const backend = spawn(uvicornCmd, ["main:app", "--reload", "--port", "8000"], {
  cwd: backendDir,
  stdio: "inherit",
  shell: isWin,
});

const frontend = spawn(npmCmd, ["run", "dev"], {
  cwd: frontendDir,
  stdio: "inherit",
  shell: isWin,
});

function shutdown() {
  console.log("\nShutting down UNVAGUE...");
  backend.kill("SIGINT");
  frontend.kill("SIGINT");
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
