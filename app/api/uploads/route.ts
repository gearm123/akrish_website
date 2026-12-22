import { post } from "@/lib/api";
import { getCrm } from "@/lib/crm";
import { uploadRequestSchema } from "@/lib/crm/types";

export const POST = post(uploadRequestSchema, (file) => getCrm().getPhotoUploadUrl(file), { writes: true });
