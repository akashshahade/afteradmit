import { CommunityView } from "./community-view";

export const instant = false;

export default async function CommunityPage({ params }: PageProps<"/student/community/c/[id]">) {
  const { id } = await params;
  return <CommunityView id={id} />;
}
