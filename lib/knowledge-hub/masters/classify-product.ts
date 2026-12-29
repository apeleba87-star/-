import { CONTAMINANT_MASTERS, HELD_CONTAMINANT_PHRASES } from "@/lib/knowledge-hub/masters/contaminants";
import { MATERIAL_MASTERS } from "@/lib/knowledge-hub/masters/materials";
import { JOB_MASTERS, PART_MASTERS, PLACE_MASTERS, SPACE_MASTERS } from "@/lib/knowledge-hub/masters/places";
import type { MasterEntry, MasterFacet, ProductClassification } from "@/lib/knowledge-hub/masters/types";
import type { KnowledgeProduct } from "@/lib/knowledge-hub/cleaning-knowledge/types";

function norm(value: string): string {
  return value.toLowerCase().replace(/\s+/g, "");
}

function unique(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))];
}

function aliasHits(hay: string, needle: string): boolean {
  if (!needle) return false;
  if (needle.length <= 1) return hay === needle;
  return hay.includes(needle);
}

function matchMasters(phrase: string, masters: MasterEntry[]): MasterEntry[] {
  const variants = [...new Set([phrase, stripNotes(phrase)].map((item) => item.trim()).filter(Boolean))];
  const merged: MasterEntry[] = [];
  for (const variant of variants) {
    const hay = norm(variant);
    if (!hay) continue;
    let best = 0;
    const hits: MasterEntry[] = [];
    for (const master of masters) {
      for (const alias of [master.name, ...master.aliases]) {
        const needle = norm(alias);
        if (!aliasHits(hay, needle)) continue;
        if (needle.length > best) {
          best = needle.length;
          hits.length = 0;
          hits.push(master);
        } else if (needle.length === best && !hits.some((item) => item.id === master.id)) {
          hits.push(master);
        }
      }
    }
    for (const hit of hits) {
      if (!merged.some((item) => item.id === hit.id)) merged.push(hit);
    }
  }
  return merged;
}

function stripNotes(phrase: string): string {
  return phrase.replace(/\([^)]*\)/g, " ").replace(/（[^）]*）/g, " ").trim();
}

function isHeld(phrase: string): boolean {
  const hay = norm(stripNotes(phrase));
  if (HELD_CONTAMINANT_PHRASES.some((item) => norm(item) === hay)) return true;
  if (matchMasters(stripNotes(phrase), CONTAMINANT_MASTERS).length) return false;
  return HELD_CONTAMINANT_PHRASES.some((item) => {
    const stem = norm(item);
    return stem.length >= 2 && hay.includes(stem);
  });
}

function namesOf(ids: string[], masters: MasterEntry[]): string[] {
  return ids.map((id) => masters.find((item) => item.id === id)?.name ?? id);
}

export function classifyContaminantIds(phrases: string[]): string[] {
  const ids: string[] = [];
  for (const phrase of phrases) {
    if (isHeld(phrase)) continue;
    for (const master of matchMasters(phrase, CONTAMINANT_MASTERS)) ids.push(master.id);
  }
  return unique(ids);
}

export function classifyProduct(product: Pick<
  KnowledgeProduct,
  "mainUse" | "placeHints" | "contaminantsRaw" | "materialsRaw" | "contaminantIds" | "compatibleMaterialIds"
>): ProductClassification {
  const placePhrases = unique([...(product.placeHints ?? []), ...(product.mainUse ?? [])]);
  const contaminantPhrases = unique(product.contaminantsRaw ?? []);
  const materialPhrases = unique(product.materialsRaw ?? []);

  const placeIds: string[] = [];
  const spaceIds: string[] = [];
  const partIds: string[] = [];
  const jobIds: string[] = [];
  const contaminantIds: string[] = [];
  const materialIds: string[] = [];
  const heldPhrases: string[] = [];
  const unmappedPhrases: string[] = [];

  for (const phrase of contaminantPhrases) {
    if (isHeld(phrase)) {
      heldPhrases.push(phrase);
      continue;
    }
    const hits = matchMasters(phrase, CONTAMINANT_MASTERS);
    if (!hits.length) unmappedPhrases.push(phrase);
    for (const hit of hits) contaminantIds.push(hit.id);
  }

  for (const phrase of placePhrases) {
    const places = matchMasters(phrase, PLACE_MASTERS);
    const spaces = matchMasters(phrase, SPACE_MASTERS);
    const parts = matchMasters(phrase, PART_MASTERS);
    const jobs = matchMasters(phrase, JOB_MASTERS);
    const contaminants = isHeld(phrase) ? [] : matchMasters(phrase, CONTAMINANT_MASTERS);
    const materials = matchMasters(phrase, MATERIAL_MASTERS);
    for (const hit of places) placeIds.push(hit.id);
    for (const hit of spaces) spaceIds.push(hit.id);
    for (const hit of parts) partIds.push(hit.id);
    for (const hit of jobs) jobIds.push(hit.id);
    for (const hit of contaminants) contaminantIds.push(hit.id);
    if (isHeld(phrase)) heldPhrases.push(phrase);
    else if (
      !places.length &&
      !spaces.length &&
      !parts.length &&
      !jobs.length &&
      !contaminants.length &&
      !materials.length
    ) {
      unmappedPhrases.push(phrase);
    }
  }

  for (const phrase of materialPhrases) {
    const hits = matchMasters(phrase, MATERIAL_MASTERS);
    if (!hits.length) unmappedPhrases.push(phrase);
    for (const hit of hits) materialIds.push(hit.id);
  }

  const nextContaminants = unique(
    contaminantPhrases.length || contaminantIds.length
      ? contaminantIds
      : product.contaminantIds ?? []
  );
  const nextMaterials = unique(materialPhrases.length ? materialIds : product.compatibleMaterialIds ?? []);

  return {
    contaminantIds: nextContaminants,
    contaminantNames: namesOf(nextContaminants, CONTAMINANT_MASTERS),
    placeIds: unique(placeIds),
    placeNames: namesOf(unique(placeIds), PLACE_MASTERS),
    spaceIds: unique(spaceIds),
    spaceNames: namesOf(unique(spaceIds), SPACE_MASTERS),
    partIds: unique(partIds),
    partNames: namesOf(unique(partIds), PART_MASTERS),
    materialIds: nextMaterials,
    materialNames: namesOf(nextMaterials, MATERIAL_MASTERS),
    jobIds: unique(jobIds),
    jobNames: namesOf(unique(jobIds), JOB_MASTERS),
    heldPhrases: unique(heldPhrases),
    unmappedPhrases: unique(unmappedPhrases),
  };
}

export function productUseLabels(
  product: Pick<
    KnowledgeProduct,
    "mainUse" | "placeHints" | "contaminantsRaw" | "materialsRaw" | "contaminantIds" | "compatibleMaterialIds"
  >
): string[] {
  const classified = classifyProduct(product);
  if (classified.contaminantNames.length) return classified.contaminantNames;
  return [...classified.placeNames, ...classified.spaceNames, ...classified.partNames];
}

export function masterName(facet: MasterFacet, id: string): string {
  const table =
    facet === "contaminant"
      ? CONTAMINANT_MASTERS
      : facet === "place"
        ? PLACE_MASTERS
        : facet === "space"
          ? SPACE_MASTERS
          : facet === "part"
            ? PART_MASTERS
            : facet === "material"
              ? MATERIAL_MASTERS
              : JOB_MASTERS;
  return table.find((item) => item.id === id)?.name ?? id;
}
