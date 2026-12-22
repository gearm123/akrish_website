import { post } from "@/lib/api";
import { getCrm } from "@/lib/crm";
import { designRequestSchema } from "@/lib/crm/types";

export const POST = post(designRequestSchema, (request) => getCrm().createDesignRequest(request), { writes: true });
