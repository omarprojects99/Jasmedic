# Jasmedic project rules

- Keep the stack: Vite, React, TypeScript, Tailwind CSS, React Router, GSAP ScrollTrigger, Lenis, and Supabase.
- Deploy as a Render Static Site. Do not add a custom backend server or use Render Postgres.
- Use the design tokens sage-deep `#4a5c4a`, sage-soft `#a6bb9a`, peach `#e7cbb3`, and ivory `#f7f3ec`.
- Keep components and sections as empty typed placeholders until real content is provided. Do not invent products or claims.
- Use only the Supabase URL and anon key in client code. Never use the `service_role` key.
- Keep `.env.example` variable names present without values; do not commit `.env` files.
- Configure Render as one static site with `npm ci && npm run build`, publish `./dist`, and rewrite `/*` to `/index.html`.
