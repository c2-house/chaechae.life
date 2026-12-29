import { templateGalleryUrl } from '@/constants/pages';

// /templates?… misses the exact Cloudflare route. Preserve shared links and their query.
export function GET(request: Request) {
  const gallery = new URL(templateGalleryUrl);
  gallery.search = new URL(request.url).search;
  return Response.redirect(gallery, 307);
}
