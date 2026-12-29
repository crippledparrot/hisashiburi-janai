import type { Metadata } from "next";
import { ShowSchedule } from "@/components/ShowSchedule";

export const metadata: Metadata = { title: "Schedule" };

export default async function SchedulePage({ params }: PageProps<"/show/[id]/schedule">) {
  const { id } = await params;
  return <ShowSchedule id={id} />;
}
