import helmet from "helmet";

// Security headers added to every response (check them in Postman -> Headers tab):
// Content-Security-Policy, Strict-Transport-Security, X-Content-Type-Options,
// X-Frame-Options, Referrer-Policy, Cross-Origin-Opener-Policy, and more.
// The X-Powered-By header is removed so the server does not tell attackers it is Express.
const helmetConfig = helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      defaultSrc: ["'none'"], // this is a JSON API, it never needs to load scripts or images
      frameAncestors: ["'none'"],
    },
  },
  frameguard: { action: "deny" },
  hsts: { maxAge: 15552000, includeSubDomains: true },
  referrerPolicy: { policy: "no-referrer" },
  hidePoweredBy: true,
});

export default helmetConfig;
