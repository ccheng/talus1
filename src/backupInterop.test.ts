import {describe, expect, it} from 'vitest';
import {z} from 'zod';
import schema from '../public/schema/talus-backup-v1.schema.json';
import example from '../docs/examples/example.talus.json';
import {masterSchema, validateMaster} from './model';
import {generateVersions, generationRecord, restoreGenerated} from './generate';

/** Resolve local refs in the published schema. Compare the declared field
 * names and required fields with Zod's generated output so an unnoticed
 * change to the backup model cannot leave the interchange contract stale.
 * This does not replace a standards-compliant JSON Schema validator. */
type Shape = {
  $ref?: string;
  const?: unknown;
  enum?: unknown[];
  $defs?: Record<string, Shape>;
  properties?: Record<string, Shape>;
  required?: string[];
  items?: Shape;
  anyOf?: Shape[];
  oneOf?: Shape[];
  additionalProperties?: boolean | Shape;
};
function shapeFields(node: Shape, root: Shape): unknown {
  if (node.$ref) {
    const target = node.$ref.split('/').slice(1).reduce<unknown>(
      (parent, key) => (parent as Record<string, unknown>)[key.replace(/~1/g, '/').replace(/~0/g, '~')],
      root,
    ) as Shape;
    return shapeFields(target, root);
  }
  if (node.properties) return {
    required: [...(node.required ?? [])].sort(),
    properties: Object.fromEntries(Object.keys(node.properties).sort().map(key =>
      [key, shapeFields(node.properties![key], root)])),
  };
  if (node.items) return {items: shapeFields(node.items, root)};
  // Zod emits unions of literal numbers as anyOf; the published schema
  // uses an equivalent enum. Normalize both while checking actual values.
  const union = node.oneOf ?? node.anyOf;
  const literals = node.enum ?? (union?.every(branch => Object.hasOwn(branch, 'const'))
    ? union.map(branch => branch.const) : undefined);
  if (literals) return {literals: [...literals].sort((a, b) =>
    JSON.stringify(a).localeCompare(JSON.stringify(b)))};
  if (Object.hasOwn(node, 'const')) return {literals: [node.const]};
  if (union) return {union: union.map(branch => shapeFields(branch, root))
    .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)))};
  if (typeof node.additionalProperties === 'object')
    return {record: shapeFields(node.additionalProperties, root)};
  return 'value';
}

describe('portable Talus backup interchange v1', () => {
  it('keeps published field names and required fields in sync with Zod', () => {
    const generated = z.toJSONSchema(masterSchema, {target: 'draft-2020-12'}) as Shape;
    const published = schema as Shape;
    expect(shapeFields(published, published)).toEqual(shapeFields(generated, generated));
  });

  it('imports the documented synthetic example and restores six deterministic versions', () => {
    const master = masterSchema.parse(example);
    expect(validateMaster(master)).toEqual([]);
    const settings = master.generationSettings!;
    const versions = generateVersions(master, settings.count, settings.seed);
    expect(versions).toHaveLength(6);
    for (const version of versions) {
      const questions = version.sections.flatMap(section => section.questions);
      expect(questions).toHaveLength(3);
      expect(new Set(questions.map(q => q.slotId))).toEqual(new Set(['q-1', 'q-2', 'q-3']));
      expect(questions.map(q => q.label).sort()).toEqual(['1', 'NR1', 'WR1']);
      const choice = questions.find(q => q.slotId === 'q-1')!;
      expect(choice.choices.filter(c => choice.correctChoiceIds.includes(c.id)).map(c => c.html))
        .toEqual([choice.variantId === 'v-1a' ? 'NaCl' : 'KCl']);
      const nr = questions.findIndex(q => q.slotId === 'q-2');
      expect(questions[nr].groupHtml).toContain('12 g');
      expect(questions[nr + 1].slotId).toBe('q-3');
    }
    expect(new Set(versions.map(v => v.manifest.find(m => m.slotId === 'q-1')!.variantId)))
      .toEqual(new Set(['v-1a', 'v-1b']));
    master.lastGeneration = generationRecord(master, versions, settings.count, settings.seed);
    const reopened = masterSchema.parse(JSON.parse(JSON.stringify(master)));
    expect(restoreGenerated(reopened)).toEqual(versions);
  });

  it('distinguishes structural drafts from valid assessments', () => {
    const draft = masterSchema.parse(example);
    draft.sections = [];
    expect(masterSchema.safeParse(draft).success).toBe(true);
    expect(validateMaster(draft)).not.toEqual([]);
  });
});
