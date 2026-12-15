import { NextRequest, NextResponse } from "next/server";
import { execFile, spawn } from "child_process";
import { promisify } from "util";
import fs from "fs";
import path from "path";
import { getSession } from "@/actions/auth";

export const dynamic = "force-dynamic";

const execFileAsync = promisify(execFile);
const LOCK_FILE = path.join(process.cwd(), ".updating.json");
const LOCK_TTL_MS = 10 * 60 * 1000; // 10 minutes max safety timeout
const CACHE_TTL_MS = 5 * 60 * 1000; // Cache git check for 5 minutes so ERP stays instant

let cachedCheck: { at: number; payload: any } | null = null;

function isManager(session: any): boolean {
  const u = session?.user;
  if (!u) return false;
  return u.username === "admin" || u.role === "SUPER_ADMIN" || u.role === "MANAGER";
}

function readUpdateLock(): { isUpdating: boolean; stage: string; startedAt?: string; targetCommit?: string } {
  try {
    if (!fs.existsSync(LOCK_FILE)) return { isUpdating: false, stage: "" };
    const raw = JSON.parse(fs.readFileSync(LOCK_FILE, "utf8"));
    const age = Date.now() - new Date(raw.startedAt || 0).getTime();
    if (Number.isNaN(age) || age > LOCK_TTL_MS) {
      fs.unlinkSync(LOCK_FILE);
      return { isUpdating: false, stage: "" };
    }
    return {
      isUpdating: true,
      stage: String(raw.stage || "Đang cập nhật hệ thống..."),
      startedAt: raw.startedAt,
      targetCommit: raw.targetCommit,
    };
  } catch {
    return { isUpdating: false, stage: "" };
  }
}

async function runGitAsync(args: string[], timeout = 8000): Promise<string> {
  const { stdout } = await execFileAsync("git", args, {
    cwd: process.cwd(),
    timeout,
    encoding: "utf8",
    windowsHide: true,
  });
  return String(stdout || "").trim();
}

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const lock = readUpdateLock();
    const hasGitDir = fs.existsSync(path.join(process.cwd(), ".git"));
    if (!hasGitDir) {
      return NextResponse.json({
        supported: false,
        isUpdating: lock.isUpdating,
        stage: lock.stage,
        hasUpdate: false,
        behindCount: 0,
      });
    }

    if (lock.isUpdating) {
      cachedCheck = null;
      return NextResponse.json({
        supported: true,
        isUpdating: true,
        stage: lock.stage,
        targetCommit: lock.targetCommit || "",
        hasUpdate: false,
        behindCount: 0,
      });
    }

    const fresh = new URL(req.url).searchParams.get("fresh") === "1";
    if (!fresh && cachedCheck && Date.now() - cachedCheck.at < CACHE_TTL_MS) {
      return NextResponse.json(cachedCheck.payload);
    }

    try {
      await runGitAsync(["fetch", "origin", "main", "--quiet"], 8000);
    } catch {
      // ignore network timeout when offline
    }

    let localCommit = "";
    let remoteCommit = "";
    let behindCount = 0;
    let latestMessage = "";
    let latestDate = "";

    try {
      [localCommit, remoteCommit, latestMessage, latestDate] = await Promise.all([
        runGitAsync(["rev-parse", "--short", "HEAD"]),
        runGitAsync(["rev-parse", "--short", "origin/main"]),
        runGitAsync(["log", "origin/main", "-1", "--pretty=%s"]),
        runGitAsync(["log", "origin/main", "-1", "--pretty=%cI"]),
      ]);
      behindCount = Number(await runGitAsync(["rev-list", "HEAD..origin/main", "--count"])) || 0;
    } catch {
      return NextResponse.json({
        supported: false,
        isUpdating: false,
        hasUpdate: false,
        behindCount: 0,
      });
    }

    const payload = {
      supported: true,
      isUpdating: false,
      stage: "",
      localCommit,
      remoteCommit,
      behindCount,
      hasUpdate: behindCount > 0,
      latestMessage,
      latestDate,
    };
    cachedCheck = { at: Date.now(), payload };
    return NextResponse.json(payload);
  } catch (err: any) {
    console.error("GET /api/admin/system/update error:", err);
    return NextResponse.json({ supported: false, isUpdating: false, hasUpdate: false });
  }
}

export async function POST() {
  try {
    const session = await getSession();
    if (!session?.user || !isManager(session)) {
      return NextResponse.json(
        { error: "Chỉ Ban Giám đốc / Quản lý mới có quyền cập nhật hệ thống!" },
        { status: 403 }
      );
    }

    const cwd = process.cwd();
    if (!fs.existsSync(path.join(cwd, ".git"))) {
      return NextResponse.json(
        { error: "Môi trường này không hỗ trợ tự cập nhật trực tiếp từ GitHub." },
        { status: 400 }
      );
    }

    const existing = readUpdateLock();
    if (existing.isUpdating) {
      return NextResponse.json({
        success: true,
        alreadyUpdating: true,
        stage: existing.stage,
      });
    }

    let targetCommit = "";
    try {
      await runGitAsync(["fetch", "origin", "main", "--quiet"], 8000);
      targetCommit = await runGitAsync(["rev-parse", "--short", "origin/main"]);
    } catch {}
    cachedCheck = null;

    fs.writeFileSync(
      LOCK_FILE,
      JSON.stringify({
        startedAt: new Date().toISOString(),
        stage: "Bước 1/4: Đang kéo mã nguồn mới từ GitHub...",
        targetCommit,
      }),
      "utf8"
    );

    // Write detached PowerShell updater script so restarting MaintechERP doesn't kill it
    const updaterScriptPath = path.join(cwd, ".run-erp-update.ps1");
    const psScript = `
$ErrorActionPreference = "Continue"
Set-Location "${cwd.replace(/\\/g, "\\\\")}"
$lockFile = "${LOCK_FILE.replace(/\\/g, "\\\\")}"
function Set-Stage($msg) {
  $obj = @{ startedAt = (Get-Date).ToString("o"); stage = $msg; targetCommit = "${targetCommit}" } | ConvertTo-Json -Compress
  Set-Content -Path $lockFile -Value $obj -Encoding UTF8
}

# Ensure portable Node is in PATH if present on OPERATION
if (Test-Path "C:\\MaintechERP\\node") { $env:PATH = "C:\\MaintechERP\\node;" + $env:PATH }
if (Test-Path "C:\\Program Files\\nodejs") { $env:PATH = "C:\\Program Files\\nodejs;" + $env:PATH }

try {
  Set-Stage "Bước 1/4: Đang kéo mã nguồn mới từ GitHub..."
  $prevPkg = (Get-FileHash -Path "package-lock.json" -ErrorAction SilentlyContinue).Hash
  $prevSchema = (Get-FileHash -Path "prisma\\schema.prisma" -ErrorAction SilentlyContinue).Hash
  git fetch origin main
  git reset --hard origin/main

  $newPkg = (Get-FileHash -Path "package-lock.json" -ErrorAction SilentlyContinue).Hash
  if ($prevPkg -ne $newPkg) {
    Set-Stage "Bước 2/4: Đang cài đặt thư viện mới (npm install)..."
    npm install --no-audit --no-fund
  }

  $newSchema = (Get-FileHash -Path "prisma\\schema.prisma" -ErrorAction SilentlyContinue).Hash
  if ($prevSchema -ne $newSchema) {
    Set-Stage "Bước 2/4: Đang đồng bộ Prisma Client..."
    npx prisma generate
  }

  Set-Stage "Bước 3/4: Đang biên dịch nhanh phiên bản mới..."
  $env:SKIP_TYPECHECK = "1"
  $env:NEXT_TELEMETRY_DISABLED = "1"
  npx next build

  Set-Stage "Bước 4/4: Đang khởi động lại dịch vụ MaintechERP..."
  Start-Sleep -Seconds 1
  if (Get-Service -Name "MaintechERP" -ErrorAction SilentlyContinue) {
    Restart-Service -Name "MaintechERP" -Force
  }
} finally {
  Start-Sleep -Seconds 2
  Remove-Item -Path $lockFile -Force -ErrorAction SilentlyContinue
}
`.trim();

    fs.writeFileSync(updaterScriptPath, psScript, "utf8");

    const child = spawn(
      "powershell.exe",
      ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", updaterScriptPath],
      {
        cwd,
        detached: true,
        stdio: "ignore",
        windowsHide: true,
      }
    );
    child.unref();

    return NextResponse.json({
      success: true,
      isUpdating: true,
      targetCommit,
      stage: "Bước 1/4: Đang kéo mã nguồn mới từ GitHub...",
    });
  } catch (err: any) {
    try {
      if (fs.existsSync(LOCK_FILE)) fs.unlinkSync(LOCK_FILE);
    } catch {}
    console.error("POST /api/admin/system/update error:", err);
    return NextResponse.json({ error: err?.message || "Không thể bắt đầu cập nhật" }, { status: 500 });
  }
}
