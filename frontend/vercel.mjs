const value = process.env.FORUM_API_ORIGIN;
if (!value) {
  throw new Error("Set FORUM_API_ORIGIN to the HTTPS address of the staging backend.");
}

const backend = new URL(value);
if (backend.protocol !== "https:" || backend.username || backend.password ||
    backend.pathname !== "/" || backend.search || backend.hash) {
  throw new Error("FORUM_API_ORIGIN must be a bare HTTPS origin.");
}

const upstream = backend.origin;

export const config = {
  framework: "vite",
  buildCommand: "npm run build",
  outputDirectory: "dist",
  rewrites: [
    { source: "/api/:path*", destination: `${upstream}/api/:path*` },
    { source: "/uploads/:path*", destination: `${upstream}/uploads/:path*` },
    { source: "/health/:path*", destination: `${upstream}/health/:path*` },
    { source: "/(.*)", destination: "/index.html" },
  ],
};
