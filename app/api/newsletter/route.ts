import { post } from "@/lib/api";
import { crmMode, getCrm } from "@/lib/crm";
import { newsletterSchema } from "@/lib/crm/types";

export const POST = post(
  newsletterSchema,
  async (signup) => {
    await getCrm().subscribeNewsletter(signup);
    return { test: crmMode() === "mock" };
  },
  { writes: true },
);
