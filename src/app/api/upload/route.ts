import { fail, ok, readActor } from "@/lib/api";
import { requireUser } from "@/security/rbac";
import { storeImage } from "@/security/storage";
import { assertImageUpload, consumeUploadQuota } from "@/security/upload";

export async function POST(request: Request) {
  try {
    const actor = requireUser(await readActor());
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return fail(new Error("missing file"));
    }
    assertImageUpload({ filename: file.name, mime: file.type, size: file.size });
    await consumeUploadQuota(actor.id);
    const bytes = Buffer.from(await file.arrayBuffer());
    const url = await storeImage({ bytes, mime: file.type });
    return ok({ url });
  } catch (error) {
    return fail(error);
  }
}
