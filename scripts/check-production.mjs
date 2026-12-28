const DATABASE_NAME = "forum_public_deployment";

function validate(env) {
  if (env.NODE_ENV !== "production") throw new Error("Set NODE_ENV=production.");
  let uri;
  try {
    uri = new URL(env.MONGO_URI);
  } catch {
    throw new Error("Set MONGO_URI to the production Atlas connection string.");
  }

  if (uri.protocol !== "mongodb+srv:" || !uri.hostname.endsWith(".mongodb.net") ||
      uri.pathname !== `/${DATABASE_NAME}` || uri.searchParams.has("dbName")) {
    throw new Error(`MONGO_URI must target the Atlas database ${DATABASE_NAME}.`);
  }
  if (env.MEDIA_STORAGE !== "mongodb") {
    throw new Error("Set MEDIA_STORAGE=mongodb for deployment without a persistent disk.");
  }
  if (env.ALLOW_DEMO_SEED === "true") throw new Error("Disable demo seeding in production.");
}

try {
  validate(process.env);
  console.log("Production database and upload settings verified.");
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
