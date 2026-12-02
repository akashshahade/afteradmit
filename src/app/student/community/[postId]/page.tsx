import { PostView } from "./post-detail";

export const instant = false;

export default async function PostPage({ params }: PageProps<"/student/community/[postId]">) {
  const { postId } = await params;
  return <PostView postId={postId} />;
}
