Hi Emergent,

This repository is my finished landing page for Finance AI OS by Valuevade. It is plain HTML, CSS and JavaScript (index.html plus the assets folder), with no build step. Please read HANDOFF.md before you change anything.

What I need:

1. Keep the landing page exactly as it is. Don't redesign it, restyle it, change any text or numbers, or rebuild it in React or Tailwind. Treat these files as final.

2. Serve it as the homepage at "/" as static files. Keep index.html and the assets folder together, so the relative paths keep working. If the product app lives in the same project, give the app its own route or subdomain (for example /app or app.valuevade.com) and leave the landing page untouched.

3. Don't load it inside another page's layout, global CSS or scrolling container. It uses sticky scroll effects and has its own styles.

4. Only connect these, and only when I give you the details:
   - the "Book a demo" link (the closing section's button currently opens https://valuevade.com);
   - the canonical, og:url and og:image tags once the domain is final (the share image is at assets/img/og-image.jpg);
   - analytics, if I ask for it.
   Don't invent any contact details.

5. When it's running, check it against the screenshots in the screenshots folder, on desktop and on a phone:
   - it should look the same;
   - the dashboard in the hero should rise as you scroll;
   - the 12-module cylinder should turn;
   - clicking a figure in the Proof section should draw a line to its source;
   - there should be no console errors, and no sideways scrolling on a phone.

6. Tell me exactly what you changed, if anything, and why.
