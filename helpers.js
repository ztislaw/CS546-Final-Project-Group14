import { ObjectId } from 'mongodb';

function createBadRequestError(message) {
  const err = new Error(message);
  err.status = 400;
  return err;
}

const exportedMethods = {
  checkId(id, varName = 'id') {
    if (!id) throw createBadRequestError(`You must provide a ${varName}`);
    if (typeof id !== 'string') throw createBadRequestError(`${varName} must be a string`);
    id = id.trim();
    if (id.length === 0) {
      throw createBadRequestError(`${varName} cannot be an empty string or just spaces`);
    }
    if (!ObjectId.isValid(id)) {
      throw createBadRequestError(`${varName} invalid object ID`);
    }
    return id;
  }
};

export default exportedMethods;
