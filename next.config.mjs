const nextConfig = {
  // No third-party analytics or trackers are loaded anywhere in the app.
  poweredByHeader: false,
  // Allow question-image uploads (images are capped at 2 MB in the upload handler).
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
};
export default nextConfig;
