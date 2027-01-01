import type { Metadata } from "next";
import { getAppOrigin } from "@/lib/app-origin";
import { APP_NAME } from "@/lib/constants";

/** The Turniply icon on a 1200x630 canvas, shown when a shared page has no photo of its own. */
const FALLBACK_IMAGE_PATH = "/share-preview.png";

/** The link is the only protection, so keep the page out of search results and Referer headers. */
export const PRIVATE_LINK_METADATA = {
  robots: { index: false, follow: false },
  referrer: "no-referrer",
} satisfies Metadata;

type SharePreviewInput = {
  title: string;
  description: string;
  /** Absolute URL of a photo for the page; the Turniply icon is used when missing. */
  imageUrl?: string | null;
};

/** Title, description and image that chat apps and social networks show for a pasted share link. */
export async function buildSharePreviewMetadata({
  title,
  description,
  imageUrl,
}: SharePreviewInput): Promise<Metadata> {
  const image = imageUrl ?? `${await getAppOrigin()}${FALLBACK_IMAGE_PATH}`;
  return {
    title,
    description,
    openGraph: {
      type: "article",
      title,
      description,
      siteName: APP_NAME,
      images: [{ url: image }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}
