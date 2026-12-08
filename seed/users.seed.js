import { ObjectId } from 'mongodb';
import { users } from '../config/mongoCollections.js';
import { createUser } from '../data/users.js';

export const SEED_PASSWORD = 'Password1!';

const VERIFIED_EMAILS = [
  'alice@stevens.edu',
  'bob@stevens.edu',
  'charlie@stevens.edu',
  'diana@stevens.edu',
  'evan@stevens.edu',
  'fiona@stevens.edu'
];

const UNVERIFIED_EMAILS = ['unverified@stevens.edu'];

export async function seedUsers() {
  const usersCol = await users();

  const verified = [];
  for (const email of VERIFIED_EMAILS) {
    const created = await createUser(email, SEED_PASSWORD);
    verified.push({
      _id: created._id,
      email: created.email,
      verified: true
    });
  }

  const verifiedObjIds = verified.map((u) => new ObjectId(u._id));
  await usersCol.updateMany(
    { _id: { $in: verifiedObjIds } },
    {
      $set: {
        verified: true,
        verificationTokenHash: null,
        verificationTokenExpiresAt: null
      }
    }
  );

  const unverified = [];
  for (const email of UNVERIFIED_EMAILS) {
    const created = await createUser(email, SEED_PASSWORD);
    unverified.push({
      _id: created._id,
      email: created.email,
      verified: false,
      verificationToken: created.token
    });
  }

  console.log(
    `Seeded ${verified.length} verified users and ${unverified.length} unverified user (password: ${SEED_PASSWORD}).`
  );

  return [...verified, ...unverified];
}