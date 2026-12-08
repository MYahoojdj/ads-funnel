import { spawnSync } from "node:child_process";
import { X509Certificate } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmdirSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import nextEnv from "@next/env";

const certificateUrl = "https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt";
const cliPackage = "supabase@3.2.0";
const { combinedEnv: env } = nextEnv.loadEnvConfig(process.cwd(), false, { info() {}, error() {} });

function databaseTarget() {
  const envPath = ".env.local";
  const legacyUrl = existsSync(envPath)
    ? /^\s*#\s*Db\s*=\s*(postgres(?:ql)?:\/\/\S+)\s*$/im.exec(readFileSync(envPath, "utf8"))?.[1]
    : undefined;
  const address = env.SUPABASE_DB_URL || legacyUrl;
  if (!address) return null;

  const url = new URL(address);
  const project = /^https:\/\/([a-z0-9]{20})\.supabase\.co\/?$/.exec(env.NEXT_PUBLIC_SUPABASE_URL ?? "")?.[1];
  const pooler = /^aws-\d+-[a-z0-9-]+\.pooler\.supabase\.com$/.test(url.hostname);
  const expectedHost = pooler ? url.hostname : "db." + project + ".supabase.co";
  const expectedUser = pooler ? "postgres." + project : "postgres";
  if (!project || !["postgres:", "postgresql:"].includes(url.protocol) || url.hostname !== expectedHost ||
      decodeURIComponent(url.username) !== expectedUser || url.pathname !== "/postgres" ||
      !["", "5432", "6543"].includes(url.port)) {
    throw new Error("The database URL must match the Supabase project in NEXT_PUBLIC_SUPABASE_URL.");
  }

  const password = env.SUPABASE_DB_PASSWORD || env.Password || decodeURIComponent(url.password);
  if (!password || password.startsWith("[")) throw new Error("Set SUPABASE_DB_PASSWORD in .env.local.");

  url.port = "5432";
  url.password = "";
  url.search = "";
  url.hash = "";
  url.searchParams.set("sslmode", "verify-full");
  return { url, password };
}

async function migrate() {
  const extra = process.argv.slice(2);
  if (extra.some((flag) => /^--(?:remote|db-url|linked|local|workdir)(?:=|$)/.test(flag))) {
    throw new Error("Set the migration target through the database URL or the linked Supabase project.");
  }

  const target = databaseTarget();
  const cliEnv = { ...process.env };
  let certificate;
  let tempDirectory;
  try {
    if (target) {
      const response = await fetch(certificateUrl, { redirect: "error", signal: AbortSignal.timeout(15_000) });
      if (!response.ok) throw new Error("Could not download the official Supabase TLS certificate.");
      const pem = await response.text();
      const ca = new X509Certificate(pem);
      if (!ca.ca || !ca.subject.includes("Supabase")) throw new Error("Unexpected Supabase TLS certificate.");

      tempDirectory = mkdtempSync(join(tmpdir(), "ads-migrate-"));
      certificate = join(tempDirectory, "supabase-ca.crt");
      writeFileSync(certificate, pem);
      cliEnv.PGPASSWORD = target.password;
      cliEnv.PGSSLMODE = "verify-full";
      cliEnv.PGSSLROOTCERT = certificate;
      cliEnv.NODE_EXTRA_CA_CERTS = certificate;
      target.url.searchParams.set("sslrootcert", certificate);
    }

    const remote = target ? "--remote=" + target.url.href : "--remote";
    const result = spawnSync(process.execPath, [
      env.npm_execpath || process.env.npm_execpath,
      "exec", "--yes", "--package=" + cliPackage, "--",
      "supabase", "db", "push", "--skip-vault", remote, ...extra,
    ], { env: cliEnv, stdio: "inherit", windowsHide: true });

    if (result.error) throw result.error;
    return result.status ?? 1;
  } finally {
    if (certificate && existsSync(certificate)) unlinkSync(certificate);
    if (tempDirectory) rmdirSync(tempDirectory);
  }
}

try {
  if (!process.env.npm_execpath) throw new Error("Run this script with npm run db:migrate.");
  process.exitCode = await migrate();
} catch (error) {
  console.error("Migration command failed: " + error.message);
  process.exitCode = 1;
}
