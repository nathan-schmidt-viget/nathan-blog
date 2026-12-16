/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      {
        // Only the production Netlify URL, so deploy previews still work
        source: "/:path*",
        has: [{ type: "host", value: "nathanschmidt\\.netlify\\.app" }],
        destination: "https://nathanschmidtdesign.com/:path*",
        permanent: true,
      },
    ];
  },
};

module.exports = nextConfig;
