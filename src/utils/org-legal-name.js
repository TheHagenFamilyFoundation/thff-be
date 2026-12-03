/**
 * Normalize organization legal names for duplicate detection.
 * Display values stay as entered; compare with this form only.
 *
 * Collapses case, punctuation, whitespace, "&", and common legal suffixes
 * (Inc, LLC, Association, etc.) so near-duplicates match.
 *
 * @param {unknown} legalName
 * @returns {string}
 */
export function normalizeLegalName(legalName) {
  if (legalName == null) {
    return '';
  }

  let value = String(legalName).normalize('NFKD').replace(/\p{M}/gu, '');
  value = value.toLowerCase();
  value = value.replace(/&/g, ' and ');
  value = value.replace(/[''`´]/g, '');
  value = value.replace(/[^a-z0-9]+/g, ' ');
  value = value.replace(
    /\b(incorporated|inc|corporation|corp|company|co|llc|ltd|limited|association|assoc|assn)\b/g,
    ' ',
  );
  value = value.replace(/^\s*the\s+/, '');
  value = value.replace(/\s+/g, ' ').trim();
  return value;
}

/**
 * @param {unknown} a
 * @param {unknown} b
 * @returns {boolean}
 */
export function legalNamesMatch(a, b) {
  const left = normalizeLegalName(a);
  const right = normalizeLegalName(b);
  return left.length > 0 && left === right;
}

/**
 * Find an existing OrganizationInfo whose legalName normalizes to the same key.
 *
 * @param {import('mongoose').Model} OrganizationInfoModel
 * @param {unknown} legalName
 * @param {{ excludeInfoId?: import('mongoose').Types.ObjectId|string }} [options]
 * @returns {Promise<object|null>}
 */
export async function findOrgInfoByNormalizedLegalName(
  OrganizationInfoModel,
  legalName,
  options = {},
) {
  const target = normalizeLegalName(legalName);
  if (!target) {
    return null;
  }

  const excludeId = options.excludeInfoId
    ? String(options.excludeInfoId)
    : null;

  const infos = await OrganizationInfoModel.find(
    {},
    { legalName: 1, organization: 1 },
  ).lean();

  return (
    infos.find((info) => {
      if (excludeId && String(info._id) === excludeId) {
        return false;
      }
      return normalizeLegalName(info.legalName) === target;
    }) || null
  );
}

/**
 * Trim legalName for storage without changing display casing/punctuation.
 *
 * @param {unknown} legalName
 * @returns {string|undefined|null}
 */
export function coerceLegalNameForStorage(legalName) {
  if (legalName === null || legalName === undefined) {
    return legalName;
  }
  return String(legalName).trim();
}

/**
 * Standard ORG001 payload for create/update duplicate responses.
 *
 * @param {{ legalName?: string }|null|undefined} [duplicateOrgInfo]
 * @returns {{ code: string, message: string, existingLegalName?: string }}
 */
export function duplicateOrganizationError(duplicateOrgInfo) {
  const existingLegalName = duplicateOrgInfo?.legalName
    ? String(duplicateOrgInfo.legalName).trim()
    : undefined;

  return {
    code: 'ORG001',
    message: existingLegalName
      ? `An organization named "${existingLegalName}" already exists. Ask a teammate on that organization to invite you, or contact support.`
      : 'An organization with this legal name already exists. Ask a teammate to invite you, or contact support.',
    ...(existingLegalName ? { existingLegalName } : {}),
  };
}
