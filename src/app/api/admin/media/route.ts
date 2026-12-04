import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/actions/auth";
import { S3Client, ListObjectsV2Command, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";

const endpoint = process.env.S3_ENDPOINT || "http://192.168.1.102:9000";
const region = process.env.S3_REGION || "us-east-1";
const accessKeyId = process.env.S3_ACCESS_KEY || "maintechadmin";
const secretAccessKey = process.env.S3_SECRET_KEY || "Maintech2026Storage";
const bucket = process.env.S3_BUCKET_NAME || "maintech-media";
const publicUrl = process.env.S3_PUBLIC_URL || `${endpoint}/${bucket}`;

const s3 = new S3Client({
  endpoint,
  region,
  credentials: { accessKeyId, secretAccessKey },
  forcePathStyle: true,
});

function getMimeType(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "png": return "image/png";
    case "jpg":
    case "jpeg": return "image/jpeg";
    case "webp": return "image/webp";
    case "gif": return "image/gif";
    case "svg": return "image/svg+xml";
    case "pdf": return "application/pdf";
    default: return "application/octet-stream";
  }
}

// GET: List all media files in S3
export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const folderFilter = searchParams.get("folder") || "all";
    const search = searchParams.get("q")?.toLowerCase() || "";

    const command = new ListObjectsV2Command({
      Bucket: bucket,
      MaxKeys: 1000,
    });

    const response = await s3.send(command);
    const contents = response.Contents || [];

    let totalBytes = 0;
    const items = contents
      .filter((obj) => obj.Key && !obj.Key.endsWith("/"))
      .map((obj) => {
        const key = obj.Key!;
        const size = obj.Size || 0;
        totalBytes += size;

        // Parse folder from key (e.g. uploads/products/item.png -> products)
        const parts = key.split("/");
        let folder = "general";
        if (parts.length > 2 && parts[0] === "uploads") {
          folder = parts[1];
        } else if (parts.length > 1) {
          folder = parts[0];
        }

        const filename = parts[parts.length - 1];

        return {
          key,
          filename,
          folder,
          size,
          lastModified: obj.LastModified ? obj.LastModified.toISOString() : new Date().toISOString(),
          url: `${publicUrl}/${key}`,
        };
      })
      .filter((item) => {
        if (folderFilter !== "all" && item.folder !== folderFilter) return false;
        if (search && !item.filename.toLowerCase().includes(search)) return false;
        return true;
      })
      .sort((a, b) => new Date(b.lastModified).getTime() - new Date(a.lastModified).getTime());

    return NextResponse.json({
      success: true,
      totalCount: items.length,
      totalBytes,
      items,
      endpoint,
      bucket,
    });
  } catch (err: any) {
    console.error("GET /api/admin/media error:", err);
    return NextResponse.json({ error: err.message || "Failed to list media" }, { status: 500 });
  }
}

// POST: Upload files to S3
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const folder = (formData.get("folder") as string) || "products";
    const files = formData.getAll("files") as File[];

    if (!files || files.length === 0) {
      return NextResponse.json({ error: "Vui lòng chọn ít nhất 1 file ảnh!" }, { status: 400 });
    }

    const uploaded: any[] = [];

    for (const file of files) {
      if (!file.name) continue;
      const buffer = Buffer.from(await file.arrayBuffer());
      const cleanName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, "_");
      const key = `uploads/${folder}/${Date.now()}_${cleanName}`;

      await s3.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: buffer,
          ContentType: file.type || getMimeType(file.name),
        })
      );

      uploaded.push({
        key,
        filename: cleanName,
        url: `${publicUrl}/${key}`,
        size: file.size,
      });
    }

    return NextResponse.json({
      success: true,
      count: uploaded.length,
      uploaded,
    });
  } catch (err: any) {
    console.error("POST /api/admin/media error:", err);
    return NextResponse.json({ error: err.message || "Failed to upload media" }, { status: 500 });
  }
}

// DELETE: Delete an image from S3
export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { key } = body;

    if (!key) {
      return NextResponse.json({ error: "Thiếu key của file cần xóa" }, { status: 400 });
    }

    await s3.send(
      new DeleteObjectCommand({
        Bucket: bucket,
        Key: key,
      })
    );

    return NextResponse.json({ success: true, message: `Đã xóa ${key} thành công` });
  } catch (err: any) {
    console.error("DELETE /api/admin/media error:", err);
    return NextResponse.json({ error: err.message || "Failed to delete media" }, { status: 500 });
  }
}
