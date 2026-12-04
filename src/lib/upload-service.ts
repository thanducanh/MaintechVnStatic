import fs from "fs/promises";
import path from "path";
import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";

export interface IUploadService {
  uploadFile(file: File, folder: string, module?: string, userId?: number): Promise<string>;
  deleteFile(fileUrl: string): Promise<void>;
}

/**
 * NAS S3 Media Storage Service implementation.
 * Stores media files directly on Synology NAS S3 Object Storage.
 */
class S3UploadService implements IUploadService {
  private s3Client: S3Client;
  private bucket: string;
  private publicUrl: string;

  constructor() {
    const endpoint = process.env.S3_ENDPOINT || "http://192.168.1.102:9000";
    const region = process.env.S3_REGION || "us-east-1";
    const accessKeyId = process.env.S3_ACCESS_KEY || "maintechadmin";
    const secretAccessKey = process.env.S3_SECRET_KEY || "Maintech2026Storage";
    this.bucket = process.env.S3_BUCKET_NAME || "maintech-media";
    this.publicUrl = process.env.S3_PUBLIC_URL || `${endpoint}/${this.bucket}`;

    this.s3Client = new S3Client({
      endpoint,
      region,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
      forcePathStyle: true, // S3 Path Style for NAS Storage
    });
  }

  async uploadFile(file: File, folder: string, module?: string, userId?: number): Promise<string> {
    try {
      if (!file || typeof file.arrayBuffer !== "function" || file.size <= 0) {
        throw new Error("No valid file was provided");
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const cleanFileName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, "");
      const fileName = `${Date.now()}_${cleanFileName}`;
      const key = `${folder}/${fileName}`;

      await this.s3Client.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Body: buffer,
          ContentType: file.type || "application/octet-stream",
        })
      );

      return `${this.publicUrl}/${key}`;
    } catch (error: any) {
      console.error("S3UploadService: Error uploading file", error);
      throw new Error(`Failed to upload file to NAS S3 Storage: ${error.message}`);
    }
  }

  async deleteFile(fileUrl: string): Promise<void> {
    try {
      const urlObj = new URL(fileUrl, "http://localhost");
      let key = urlObj.pathname;
      if (key.startsWith(`/${this.bucket}/`)) {
        key = key.replace(`/${this.bucket}/`, "");
      } else if (key.startsWith("/")) {
        key = key.slice(1);
      }

      await this.s3Client.send(
        new DeleteObjectCommand({
          Bucket: this.bucket,
          Key: key,
        })
      );
    } catch (error: any) {
      console.warn(`S3UploadService: Could not delete file ${fileUrl}:`, error.message);
    }
  }
}

/**
 * Local Disk Upload Service implementation (Fallback).
 */
class LocalUploadService implements IUploadService {
  async uploadFile(file: File, folder: string, module?: string, userId?: number): Promise<string> {
    try {
      if (!file || typeof file.arrayBuffer !== "function" || file.size <= 0) {
        throw new Error("No valid file was provided");
      }
      const buffer = Buffer.from(await file.arrayBuffer());
      const cleanFileName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, "");
      const fileName = `${Date.now()}_${cleanFileName}`;
      const uploadDir = path.join(process.cwd(), "public/uploads", folder);
      
      await fs.mkdir(uploadDir, { recursive: true });
      const filePath = path.join(uploadDir, fileName);
      await fs.writeFile(filePath, buffer);
      
      const storagePath = `/uploads/${folder}/${fileName}`;
      return storagePath;
    } catch (error: any) {
      console.error("LocalUploadService: Error uploading file", error);
      throw new Error(`Failed to upload file: ${error.message}`);
    }
  }

  async deleteFile(fileUrl: string): Promise<void> {
    try {
      if (!fileUrl.startsWith("/uploads/")) {
        throw new Error("Invalid file path for deletion");
      }
      
      const filePath = path.join(process.cwd(), "public", fileUrl);
      await fs.unlink(filePath);
    } catch (error: any) {
      console.warn(`LocalUploadService: Could not delete file ${fileUrl}:`, error.message);
    }
  }
}

// Automatically use S3UploadService if S3_ENDPOINT is configured
export const uploadService: IUploadService = (process.env.USE_S3_STORAGE === "true" || process.env.S3_ENDPOINT)
  ? new S3UploadService()
  : new LocalUploadService();
