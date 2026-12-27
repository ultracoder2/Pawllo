export const FEED_PAGE_SIZE = 10;
export function nextCursor(posts:{created_at:string}[]):string|null{
  return posts.length?posts[posts.length-1].created_at:null;
}
