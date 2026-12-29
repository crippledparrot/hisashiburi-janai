import { ShowDetail } from "@/components/ShowDetail";

export default async function ShowPage({ params }: PageProps<"/show/[id]">) {
  const { id } = await params;
  return <ShowDetail id={id} />;
}
