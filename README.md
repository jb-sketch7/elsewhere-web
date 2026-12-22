# ELSEWHERE — Atlas de lugares imaginarios

Sitio estático responsive en HTML, CSS y JavaScript.

- Diseño editorial oscuro con tipografías DM Sans, DM Mono y Playfair Display.
- Ilustraciones SVG originales y animación CSS.
- Tres destinos ficticios con filtros y modal.
- Favoritos persistidos en localStorage.
- Formulario conectado a Supabase: `public.elsewhere_notes`.
- Responsive y compatible con `prefers-reduced-motion`.

## Publicación en Render
Servicio Static Site. Build command: `echo "Static site — no build required"`. Publish directory: `.`.

La clave Supabase incluida es publishable y está diseñada para uso en cliente. La tabla aplica RLS y solo permite inserciones anónimas.
