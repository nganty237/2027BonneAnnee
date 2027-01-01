export const BRAND = Object.freeze({
  ink: "#20213B",
  paper: "#FFFEFA",
  purple: "#5A20CF",
  purpleDark: "#4313AD",
  sky: "#BFE3F5",
  pink: "#F36C89",
  gold: "#FFD84D",
  orange: "#FFAD55",
  green: "#079B6E",
});

export const CARD_TEMPLATES = Object.freeze([
  { id: "eclat", name: "Éclat", note: "Une année qui brille", field: "purple" },
  { id: "instants", name: "Instants", note: "Un souvenir à partager", field: "warm" },
  { id: "nouveau-jour", name: "Nouveau jour", note: "Tout est à venir", field: "sky" },
  { id: "lumiere", name: "Lumière", note: "Des vœux tout doux", field: "pink" },
]);

export const RECIPIENTS = Object.freeze([
  { id: "love", label: "Mon amour", suggestionLabel: "ton amour" },
  { id: "family", label: "Famille", suggestionLabel: "ta famille" },
  { id: "friend", label: "Ami(e)", suggestionLabel: "ton ami(e)" },
  { id: "colleague", label: "Collègue", suggestionLabel: "ton ou ta collègue" },
]);

export const MESSAGE_SUGGESTIONS = Object.freeze({
  love: [
    "Que 2027 nous apporte encore de beaux moments ensemble.",
    "Je te souhaite une année aussi belle que les instants partagés avec toi.",
    "Que cette nouvelle année nous rapproche et nous fasse sourire chaque jour.",
  ],
  family: [
    "Je te souhaite une année pleine de bonheur et de santé.",
    "Que 2027 nous offre encore plein de beaux moments ensemble.",
    "Je vous souhaite une année douce, heureuse et pleine de projets.",
  ],
  friend: [
    "Que 2027 soit remplie de rires, de projets et de beaux souvenirs.",
    "Je te souhaite une année lumineuse et plein de bonnes surprises.",
    "À de nouvelles aventures et encore beaucoup de fous rires ensemble !",
  ],
  colleague: [
    "Je te souhaite une excellente année 2027, pleine de belles réussites.",
    "Que cette nouvelle année t’apporte de beaux projets et beaucoup de satisfaction.",
    "Tous mes meilleurs vœux pour une année sereine et inspirante.",
  ],
});

export const DEFAULT_MESSAGE = "Que 2027 t’apporte le meilleur.";
export const DEFAULT_SIGNATURE = "Avec affection";
