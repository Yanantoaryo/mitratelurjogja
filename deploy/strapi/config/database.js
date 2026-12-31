module.exports = ({ env }) => ({
  connection: {
    client: "postgres",
    connection: {
      host: env("DATABASE_HOST", "strapi-db"),
      port: env.int("DATABASE_PORT", 5432),
      database: env("DATABASE_NAME", "strapi_mtj"),
      user: env("DATABASE_USERNAME", "strapi_user"),
      password: env("DATABASE_PASSWORD", "strapi_pass"),
      ssl: env.bool("DATABASE_SSL", false) && {
        rejectUnauthorized: env.bool("DATABASE_SSL_REJECT_UNAUTHORIZED", false),
      },
    },
    pool: { min: 2, max: 10 },
  },
});
