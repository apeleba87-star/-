export type MasterFacet = "contaminant" | "place" | "space" | "part" | "material" | "job";

export type MasterEntry = {
  id: string;
  name: string;
  aliases: string[];
};

export type PhraseClass =
  | { status: "mapped"; facet: MasterFacet; id: string; name: string }
  | { status: "held"; phrase: string }
  | { status: "unmapped"; phrase: string };

export type ProductClassification = {
  contaminantIds: string[];
  contaminantNames: string[];
  placeIds: string[];
  placeNames: string[];
  spaceIds: string[];
  spaceNames: string[];
  partIds: string[];
  partNames: string[];
  materialIds: string[];
  materialNames: string[];
  jobIds: string[];
  jobNames: string[];
  heldPhrases: string[];
  unmappedPhrases: string[];
};
