module.exports = [
  "strapi::logger",
  "strapi::errors",
  "strapi::security",
  "strapi::cors",
  "strapi::poweredBy",
  "strapi::query",
  "strapi::body",
  "strapi::session",
  "strapi::favicon",
  {
    name: "strapi::compression",
    config: {
      threshold: 1024,
      br: true,
      gzip: true,
      deflate: false,
    },
  },
  {
    name: "strapi::public",
    config: {
      // Cache file statis di /uploads selama 30 hari (nama file Strapi unik dengan hash).
      maxAge: 2592000000,
    },
  },
];
