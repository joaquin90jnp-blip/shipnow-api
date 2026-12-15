const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

export function isValidObjectId(id) {
  if (typeof id === 'string') return OBJECT_ID_REGEX.test(id);
  if (id != null && typeof id.toHexString === 'function') {
    return OBJECT_ID_REGEX.test(id.toHexString());
  }
  return false;
}