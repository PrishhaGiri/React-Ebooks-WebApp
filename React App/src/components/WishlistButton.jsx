import React from "react";
import { Heart } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context-api/AuthContext";
import { useWishlist } from "../context-api/WishlistContext";

export default function WishlistButton({book, iconOnly = false, size = 19, className = ""}) {
  const { isWishlisted, toggleWishlist, storageAvailable, source, isBusy } = useWishlist();
  const saved = isWishlisted(book.id);
  const action = saved ? `Remove ${book.title} from wishlist` : `Add ${book.title} to wishlist`;
  return (
    <button type="button"
      aria-label={action}
      title={isBusy(book.id) ? "Wishlist sync in progress or unavailable. Open Wishlist to retry." : storageAvailable ? action : `${action} (browser storage unavailable; change is temporary)`}
      disabled={isBusy(book.id)}
      aria-pressed={saved}
      onClick={() => toggleWishlist(book.id)}
      className={`${className} disabled:opacity-50 disabled:cursor-not-allowed transition-colors hover:bg-red-50 hover:text-red-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${saved ? "text-red-500" : "text-gray-500"}`}>
      <Heart size={size} strokeWidth={1.8} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
      {!iconOnly && (saved ? "Wishlisted" : "Add to Wishlist")}
    </button>
  );
}

// The book details page gives guests a useful route to the signed-in wishlist.
export function WishlistFeedback({ book }) {
  const { token } = useAuth();
  const collection = useWishlist();
  const { isWishlisted, storageAvailable, source } = collection;
  if (source === "account" && !collection.ready && !collection.loading) return <p className="mt-2 text-xs text-gray-600">Wishlist unavailable. <button type="button" className="text-primary underline" onClick={collection.retry}>Retry</button></p>;
  if (!isWishlisted(book.id)) return null;
  return (
    <p className="mt-2 text-xs leading-5 text-gray-600">
      {source === "account" ? "Saved to your account. " : storageAvailable ? "Saved in this browser. " : "Saved for this session. "}
      <Link to={token ? "/wishlist" : "/login"} className="font-semibold text-primary hover:underline">
        {token ? "View Wishlist" : "Sign in to use your account wishlist"}
      </Link>
    </p>
  );
}
