import { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";

/**
 * Redirects /brand/:slug to /?brand=:slug
 * This lets us share clean URLs like glassai.dev/innov8
 * while reusing the existing BrandingProvider param detection.
 */
export default function BrandRedirect() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  useEffect(() => {
    if (slug) {
      navigate(`/?brand=${slug}`, { replace: true });
    }
  }, [slug, navigate]);

  return null;
}
