import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

/** Redirects bare routes like /features to the landing page with an anchor hash */
export default function AnchorRedirect({ hash }: { hash: string }) {
  const navigate = useNavigate();
  useEffect(() => {
    navigate("/" + hash, { replace: true });
  }, [navigate, hash]);
  return null;
}
