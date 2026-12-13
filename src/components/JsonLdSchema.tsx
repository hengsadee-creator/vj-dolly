import { PROFILE_CONFIG } from "@/config/profile";
import { SUPPORTED_LANG_CODES } from "@/i18n/dictionaries";

export function JsonLdSchema() {
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL ??
    "https://hengsadee-creator.github.io/vj-dolly"
  ).replace(/\/$/, "");

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": `${siteUrl}/#vj-dolly`,
        name: "VJ Dolly",
        alternateName: [
          "Dolly",
          "ดอลลี่",
          "VJ ดอลลี่",
          "@naomimouymumu",
          "naomimouymumu",
        ],
        jobTitle: "Dance VJ Thailand",
        description: PROFILE_CONFIG.bio,
        nationality: "Thai",
        url: siteUrl,
        image: `${siteUrl}/moments/dolly-05.jpg`,
        memberOf: {
          "@type": "Organization",
          name: "TOP-1919 / top 191",
          url: `https://www.tiktok.com/@${PROFILE_CONFIG.agencyTiktokUsername}`,
        },
        sameAs: [
          `https://www.tiktok.com/@${PROFILE_CONFIG.tiktokUsername}`,
          `https://www.tiktok.com/@${PROFILE_CONFIG.tiktokUsername}/live`,
          "https://www.lemon8-app.com/Dolly",
          `https://www.tiktok.com/@${PROFILE_CONFIG.agencyTiktokUsername}`,
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: "VJ Dolly — Official Moments & Global Fan Portal",
        description:
          "Official multi-page website, installable Web App (PWA), live schedule, and photo gallery for VJ Dolly (@naomimouymumu), Dance VJ Thailand under @TOP-1919 / top 191.",
        inLanguage: SUPPORTED_LANG_CODES,
        publisher: {
          "@id": `${siteUrl}/#vj-dolly`,
        },
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }}
    />
  );
}
