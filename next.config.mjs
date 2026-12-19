/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      // fotos dos pets enviadas pelo UploadThing
      { protocol: "https", hostname: "*.ufs.sh" },
      { protocol: "https", hostname: "utfs.io" },
      // fotos fixas da landing page
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
};

export default nextConfig;