import Link from "next/link";
import PawMark from "@/components/PawMark";
import LikeButton from "@/components/LikeButton";
import CommentsSection from "@/components/CommentsSection";
import type { CommentWithAuthor, Pet, Post } from "@/lib/types";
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
  comments,
}: {
  post: Post;
  pet: PostPet | null;
  showHeader: boolean;
  userId: string | null;
  social: PostSocialSummary;
  comments: CommentWithAuthor[];
}) {
  return (
    <article className="card post-card">
      {showHeader && pet && (
        <div className="post-header">
          {pet.photo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={pet.photo_url}
              alt=""
              loading="lazy"
              decoding="async"
              className="pet-avatar pet-avatar-small"
            />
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
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={post.image_url}
        alt={pet ? `Photo of ${pet.name}` : "Pet photo"}
        loading="lazy"
        decoding="async"
        className="post-photo"
      />
      <div className="post-social">
        <LikeButton
          postId={post.id}
          userId={userId}
          initialLiked={social.likedByViewer}
          initialCount={social.likeCount}
        />
        <CommentsSection
          postId={post.id}
          userId={userId}
          initialComments={comments}
        />
      </div>
      {post.caption && (
        <p className="post-caption">
          {pet && <strong>{pet.name} </strong>}
          {post.caption}
        </p>
      )}
      <p className="post-time">{new Date(post.created_at).toLocaleString()}</p>
    </article>
  );
}
