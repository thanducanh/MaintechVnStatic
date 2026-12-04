import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/actions/auth";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";

const endpoint = process.env.S3_ENDPOINT || "http://192.168.1.102:9000";
const region = process.env.S3_REGION || "us-east-1";
const accessKeyId = process.env.S3_ACCESS_KEY || "maintechadmin";
const secretAccessKey = process.env.S3_SECRET_KEY || "Maintech2026Storage";
const bucket = process.env.S3_BUCKET_NAME || "maintech-media";

const s3 = new S3Client({
  endpoint,
  region,
  credentials: { accessKeyId, secretAccessKey },
  forcePathStyle: true,
});

function extractS3Key(rawUrl: string): string | null {
  try {
    const clean = rawUrl.trim();
    if (!clean) return null;
    if (!clean.startsWith("http://") && !clean.startsWith("https://")) {
      return clean.replace(/^\/+/, "");
    }
    const parsed = new URL(clean);
    const pathname = decodeURIComponent(parsed.pathname).replace(/^\/+/, "");
    if (pathname.startsWith(`${bucket}/`)) {
      return pathname.slice(bucket.length + 1);
    }
    return pathname;
  } catch {
    return null;
  }
}

function guessContentType(key: string, fallback?: string): string {
  const ext = key.split(".").pop()?.toLowerCase();
  if (ext === "pdf") return "application/pdf";
  if (ext === "docx") return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  if (ext === "doc") return "application/msword";
  if (ext === "png") return "image/png";
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "webp") return "image/webp";
  return fallback || "application/octet-stream";
}

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const rawUrl = searchParams.get("url") || searchParams.get("key") || "";
    const forceDownload = searchParams.get("download") === "1";
    const key = extractS3Key(rawUrl);

    if (!key) {
      return NextResponse.json({ error: "Invalid S3 key" }, { status: 400 });
    }

    const obj = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    if (!obj.Body) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    const bytes = await obj.Body.transformToByteArray();
    const contentType = guessContentType(key, obj.ContentType);
    const filename = key.split("/").pop() || "document";
    const disposition = forceDownload
      ? `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`
      : `inline; filename*=UTF-8''${encodeURIComponent(filename)}`;

    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": disposition,
        "Cache-Control": "private, max-age=300",
      },
    });
  } catch (err: any) {
    console.error("GET /api/admin/media/file error:", err?.message || err);
    return NextResponse.json({ error: "Không thể tải file từ MinIO S3" }, { status: 500 });
  }
}
