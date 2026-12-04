// Static export so the app can be hosted on GitHub Pages.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
module.exports = { output: "export", basePath, assetPrefix: basePath || undefined, images: { unoptimized: true }, trailingSlash: true };
