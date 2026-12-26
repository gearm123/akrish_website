import Link from "next/link";
import { lastChange } from "@/lib/admin/last-change";
import type { ScreenId } from "@/lib/admin/screen-types";
import { getScreen } from "@/lib/admin/screens";
import { loadContent } from "@/lib/content/store";
import { PageTitle } from "./PageTitle";
import { ScreenEditor } from "./ScreenEditor";

/** The pages call requireRole themselves before this. */
export async function ScreenPage({ id, back }: { id: ScreenId; back?: boolean }) {
  await loadContent();
  const [screen, { version, undo }] = await Promise.all([getScreen(id), lastChange("screen", id)]);
  return (
    <>
      {back && <Link href="/admin/pages" className="mb-2 inline-block text-sm font-bold underline">לכל העמודים</Link>}
      <PageTitle title={screen.title} about={screen.about}>
        {screen.url && <a href={screen.url} target="_blank" rel="noopener" className="btn">לצפייה באתר</a>}
      </PageTitle>
      <ScreenEditor key={id} id={id} screen={screen} version={version} undo={undo} />
    </>
  );
}
