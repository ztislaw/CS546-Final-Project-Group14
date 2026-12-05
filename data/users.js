import vals from '../authHelpers.js';
import bcrypt from 'bcrypt'
import { users } from "../config/mongoCollections.js"

export async function createUser(email, password) {
    email = vals.authEmailVal(email)
    password = vals.authPasswordVal(password)

    const usersCollection = await users();
    await usersCollection.createIndex({ email: 1 }, { unique: true });
    const dup = await usersCollection.findOne({ email })
    if (dup) throw vals.AuthErr('There is already a user with that email')
    const hashedPassword = await bcrypt.hash(password, 10)

    const newUser = {
        email: email,
        hashedPassword: hashedPassword,
        verified: false,
        verificationTokenHash: null,
        verificationTokenExpiresAt: null,
        lastVerificationEmailSentAt: null,
        favorites: [],
        reviews: [],
        createdAt: new Date()
    }

    try {
        const res = await usersCollection.insertOne(newUser);
        if (!res.acknowledged || !res.insertedId) {
            throw new Error('Could not create user');
        }
        return {
            userCreated: true,
            email: newUser.email,
            verified: newUser.verified,
            _id: res.insertedId.toString()
        };
    } catch (e) {
        if (e.code === 11000) {
            throw vals.AuthErr('There is already a user with that email');
        }
        throw e;
    }
}

export async function authenticateUser(email, password) {
    email = vals.authEmailVal(email)
    password = vals.authLoginVal(password)
    const usersCollection = await users();
    const user = await usersCollection.findOne({ email })

    if (!user) throw vals.AuthErr('Invalid email or password')

    const match = await bcrypt.compare(password, user.hashedPassword)

    if (!match) throw vals.AuthErr('Invalid email or password')

    return { email: user.email, verified: user.verified, _id: user._id.toString() }
}