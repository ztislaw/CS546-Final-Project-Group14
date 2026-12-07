import vals from '../authHelpers.js';
import bcrypt from 'bcrypt'
import { randomBytes, createHash } from 'node:crypto';
import { users } from "../config/mongoCollections.js"

export async function createUser(email, password) {
    email = vals.authEmailVal(email)
    password = vals.authPasswordVal(password)

    const usersCollection = await users();
    await usersCollection.createIndex({ email: 1 }, { unique: true });
    const dup = await usersCollection.findOne({ email })
    if (dup) throw vals.AuthErr('There is already a user with that email')
    const hashedPassword = await bcrypt.hash(password, 10)

    const rawToken = randomBytes(32).toString('hex');
    const verificationTokenHash = createHash('sha256').update(rawToken).digest('hex')


    const newUser = {
        email: email,
        hashedPassword: hashedPassword,
        verified: false,
        verificationTokenHash: verificationTokenHash,
        verificationTokenExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        lastVerificationEmailSentAt: new Date(),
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
            token: rawToken,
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

export async function verifyEmailToken(rawToken) {
    if (rawToken === undefined || rawToken === null || typeof rawToken !== "string" || rawToken.trim().length === 0) {
        throw vals.AuthErr("rawToken must be supplied and a string");
    }
    rawToken=rawToken.trim()
    const verificationTokenHash = createHash('sha256').update(rawToken).digest('hex')

    const usersCollection = await users();
    const user = await usersCollection.findOne({ verificationTokenHash })

    if (!user) throw vals.AuthErr('There is no user with that token')
    
    const today = new Date()
    if (user.verificationTokenExpiresAt<new Date()) throw vals.AuthErr("Your verification link is expired")

    const result = await usersCollection.findOneAndUpdate(
        { verificationTokenHash: verificationTokenHash, verificationTokenExpiresAt: {$gt: today} }, 
        { $set: { verified: true, verificationTokenHash: null, verificationTokenExpiresAt: null }},
        { returnDocument: "after", upsert: false }
    )

    if (!result) throw new Error("Failed to verify account")

    return { verified: true, _id: user._id.toString(), email: user.email, token:rawToken }
}

export async function resendVerificationEmail(email){
    email = vals.authEmailVal(email)
    const usersCollection = await users();
    const user = await usersCollection.findOne({ email })

    if(!user) throw vals.AuthErr("No user with that email found")
    
    if (user.verified) throw vals.AuthErr("User already verified")
    
    const today = new Date()
    const cooldown = 60000

    if(today - user.lastVerificationEmailSentAt < cooldown) throw vals.AuthErr("Wait 60 seconds before requesting a new link")

    const rawToken = randomBytes(32).toString('hex');
    const verificationTokenHash = createHash('sha256').update(rawToken).digest('hex')

    const result = await usersCollection.findOneAndUpdate(
        { email: email, verified: false, $or: [{ lastVerificationEmailSentAt: null }, { lastVerificationEmailSentAt: { $lte: new Date(today.getTime() - cooldown) } }] }, 
        { $set: { verificationTokenHash: verificationTokenHash, verificationTokenExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), lastVerificationEmailSentAt: today }},
        { returnDocument: "after", upsert: false }
    )

    if (!result) throw new Error("Failed to create token")

    return {email:result.email, token:rawToken}

}