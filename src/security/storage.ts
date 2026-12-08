import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { randomUUID } from "node:crypto";

function extFromMime(mime: string): string {
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  return "jpg";
}

export async function storeImage(input: { bytes: Buffer; mime: string }): Promise<string> {
  const filename = `${randomUUID()}.${extFromMime(input.mime)}`;
  if (process.env.S3_BUCKET) {
    const client = new S3Client({
      region: process.env.S3_REGION ?? "us-east-1",
      endpoint: process.env.S3_ENDPOINT,
      forcePathStyle: Boolean(process.env.S3_ENDPOINT),
      credentials: process.env.S3_ACCESS_KEY
        ? { accessKeyId: process.env.S3_ACCESS_KEY, secretAccessKey: process.env.S3_SECRET_KEY ?? "" }
        : undefined,
    });
    await client.send(
      new PutObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: filename,
        Body: input.bytes,
        ContentType: input.mime,
      }),
    );
    const base = process.env.S3_PUBLIC_URL ?? `${process.env.S3_ENDPOINT}/${process.env.S3_BUCKET}`;
    return `${base}/${filename}`;
  }
  const dir = process.env.UPLOAD_DIR ?? "public/uploads";
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, filename), input.bytes);
  return `/uploads/${filename}`;
}
