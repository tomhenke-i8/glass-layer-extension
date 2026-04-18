import { useEffect } from "react";
import { useParams } from "react-router-dom";

/**
 * Redirects /b/:slug to /?brand=:slug using a full page reload
 * so BrandingProvider (which runs outside the router) picks up the param.
 */
export default function BrandRedirect() {
  const { slug } = useParams<{ slug: string }>();

  useEffect(() => {
    if (slug) {
      window.location.replace(`/?brand=${encodeURIComponent(slug)}`);
    }
  }, [slug]);

  return null;
}
