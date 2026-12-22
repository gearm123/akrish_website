import { notFound } from "next/navigation";

// Deeper paths match no page; this keeps their 404 inside the localized layout.
export default function Unknown() {
  notFound();
}
