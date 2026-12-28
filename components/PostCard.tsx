import Link from "next/link";
import Image from "next/image";
import PawMark from "@/components/PawMark";
import LikeButton from "@/components/LikeButton";
import CommentsSection from "@/components/CommentsSection";
import type { Pet, Post } from "@/lib/types";
import type { PostSocialSummary } from "@/lib/social";

// Shared post card for the feed and pet profiles: photo, caption,
// like button + comments thread.

type PostPet = Pick<Pet, "id" | "name" | "photo_url" | "breed" | "city">;

export default function PostCard({
  post,
  pet,
  showHeader,
  userId,
  social,
}: {
  post: Post;
  pet: PostPet | null;
  showHeader: boolean;
  userId: string | null;
  social: PostSocialSummary;
}) {
  return (
    <article className="card post-card">
      {showHeader && pet && (
        <div className="post-header">
          {pet.photo_url ? (
            <Image src={pet.photo_url} alt="" width={84} height={84} sizes="42px" className="pet-avatar pet-avatar-small" />
          ) : (
            <div
              className="pet-avatar pet-avatar-small pet-avatar-placeholder"
              aria-hidden="true"
            >
              <PawMark size={20} />
            </div>
          )}
          <div>
            <Link href={`/pets/${pet.id}`}>
              <strong>{pet.name}</strong>
            </Link>
            <div className="stub-note">
              {[pet.breed, pet.city].filter(Boolean).join(" · ")}
            </div>
          </div>
        </div>
      )}
      <Image src={post.image_url} alt={pet ? `Photo of ${pet.name}` : "Pet photo"} width={1080} height={1350} sizes="(max-width: 720px) 100vw, 640px" className="post-photo" />
      <CommentsSection
        postId={post.id}
        userId={userId}
        commentCount={social.commentCount}
        actionsLeft={
          <LikeButton
            postId={post.id}
            userId={userId}
            initialLiked={social.likedByViewer}
            initialCount={social.likeCount}
          />
        }
      >
        {post.caption && (
          <p className="post-caption">
            {pet && <strong>{pet.name} </strong>}
            {post.caption}
          </p>
        )}
        <p className="post-time">{new Date(post.created_at).toLocaleString()}</p>
      </CommentsSection>
    </article>
  );
}
