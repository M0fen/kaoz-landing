// Algunas extensiones de Chrome inyectan su propio Tailwind en todas las páginas, sin @layer. Eso le gana a
// cualquier utilidad nuestra, que sí vive en una capa: con solo un «.flex{display:flex}» ajeno, lo que dice
// «flex lg:grid» deja de ser cuadrícula en computador (así se le aplastó a Eme el menú de la mesa).
// Por eso las utilidades que dependen del ancho de la pantalla (sm:, md:, lg:, max-…) salen con !important:
// en una capa, !important le gana a todo lo que venga de afuera.
module.exports = () => ({
  postcssPlugin: "blindaje",
  OnceExit(raiz) {
    raiz.walkAtRules("layer", (capa) => {
      if (capa.params !== "utilities") return;
      capa.walkAtRules("media", (medio) => {
        if (!/width/.test(medio.params)) return;
        medio.walkDecls((d) => {
          if (!d.prop.startsWith("--")) d.important = true;
        });
      });
    });
  },
});
module.exports.postcss = true;
