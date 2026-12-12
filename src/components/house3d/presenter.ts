export type Look = {
  skin: string;
  hair: string;
  cut: "wave" | "bob" | "bun" | "curls" | "crop" | "cap";
  glasses: boolean;
  beard: boolean;
  outfit: "sweater" | "hoodie" | "tee" | "jacket" | "shirt";
  top: string;
  pants: string;
  shoes: string;
};
// Change these values on the day. The name and seat follow the demo profile.
export const presenter: Look = {
  skin: "#efa974",
  hair: "#372219",
  cut: "wave",
  glasses: false,
  beard: false,
  outfit: "sweater",
  top: "#193464",
  pants: "#527098",
  shoes: "#fffbec",
};
