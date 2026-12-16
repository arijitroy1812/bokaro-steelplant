const { HttpError } = require('./errors');

const has = (user, code) => user.isSuper || user.permissions.includes(code);
const hasAny = (user, codes) => codes.some((c) => has(user, c));

// Prisma where-fragment limiting a model to the user's plants (null plantIds = all plants)
const plantWhere = (user, field = 'plantId') =>
  user.plantIds === null ? {} : { [field]: { in: user.plantIds } };

const canAccessPlant = (user, plantId) => user.plantIds === null || user.plantIds.includes(Number(plantId));
const assertPlant = (user, plantId) => {
  if (!canAccessPlant(user, plantId)) throw new HttpError(403, 'You do not have access to this plant');
};

module.exports = { has, hasAny, plantWhere, canAccessPlant, assertPlant };
