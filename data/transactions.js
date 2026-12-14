import { ObjectId } from 'mongodb';
import { listings, transactions } from '../config/mongoCollections.js';
import helpers from '../helpers.js';

// Gets the transaction using its Id
export async function getTransactionById(id){
    id = helpers.checkId(id, 'transaction id');

    const transactionCollection = await transactions();

    // Finds the transaction in the database using it Id
    const transaction = await transactionCollection.findOne({_id: new ObjectId(id)});

    if (!transaction) {
        const error = new Error('Transaction not found');
        error.status = 404;
        throw error;
    }

    // Returns the requested transaction
    return transaction;
}

// Gets all transactions involing a certian a user
export async function getTransactionsByUser(userId){

    userId = helpers.checkId(userId, 'user id');

    const transactionCollection = await transactions();

    // Finds transactions where the user is the buyer or seller
    const userTransactions = await transactionCollection.find({
        $or: [
            { buyerId: new ObjectId(userId) },
            { sellerId: new ObjectId(userId) }
        ]
    }).sort({ createdAt: -1 }).toArray();

    // Returns the user's transaction history
    return userTransactions;
}

// Allows the seller to delist their listing
export async function delistListing(listingId, sellerId){
    listingId = helpers.checkId(listingId, 'listing id');
    sellerId = helpers.checkId(sellerId, 'seller id');

    const listingCollection = await listings();
    const transactionCollection = await transactions();

    // Finds the listing
    const listing = await listingCollection.findOne({_id: new ObjectId(listingId)});

    if (!listing) {
        throw new Error('Listing not found');
    }

    if (!listing.sellerId.equals(new ObjectId(sellerId))) {
        throw new Error('Only the seller can delist this listing');
    }

    if (listing.status === 'Canceled') {
        throw new Error('Listing is already canceled');
    }

    if (listing.status === 'Sold') {
        throw new Error('Cannot delist a sold listing');
    }

    const now = new Date();

    // Cancels the listing and all pending or accepted requests
    const updatedListing = await listingCollection.findOneAndUpdate(
        {
            _id: listing._id,
            sellerId: new ObjectId(sellerId),
            status: listing.status,
            activeTransactionId: listing.activeTransactionId
        },
        {
            $set: {
                status: 'Canceled',
                activeTransactionId: null,
                'requests.$[request].status': 'Canceled',
                'requests.$[request].updatedAt': now,
                updatedAt: now
            }
        },
        {
            arrayFilters: [
                {
                    'request.status': {
                        $in: ['Pending', 'Accepted']
                    }
                }
            ],
            returnDocument: 'after',
            includeResultMetadata: false
        }
    );

    if (!updatedListing) {
        throw new Error('The listing has changed. Please try again.');
    }
    
    // Attepmts to checks whether the listing had an active transaction
    if (listing.activeTransactionId) {
        try {
            // Cancels the active transaction
            const transactionUpdate = await transactionCollection.updateOne(
                {
                    _id: listing.activeTransactionId,
                    status: 'Reserved'
                },
                {
                    $set: {
                        status: 'Canceled',
                        canceledBy: new ObjectId(sellerId),
                        canceledAt: now
                    }
                }
            );
            
            if (transactionUpdate.modifiedCount === 0) {
            throw new Error('Could not cancel the active transaction');
            }
        } catch (e) {
            // Checks the transaction before restoring the listing
            const currentTransaction = await getTransactionById(
                listing.activeTransactionId.toString()
            );

            if (currentTransaction.status === 'Canceled') {
                return updatedListing;
            }

            if (currentTransaction.status !== 'Reserved') {
                throw new Error('The transaction has changed');
            }

            // Restores the listing and its requests
            const rollbackInfo = await listingCollection.updateOne(
                {
                    _id: listing._id,
                    status: 'Canceled',
                    activeTransactionId: null,
                    updatedAt: now
                },
                {
                    $set: {
                        status: listing.status,
                        activeTransactionId: listing.activeTransactionId,
                        requests: listing.requests,
                        updatedAt: new Date()
                    }
                }
            );

            if (rollbackInfo.modifiedCount === 0) {
                throw new Error('Could not restore the listing');
            }

            throw new Error('Could not delist the listing');
        }
    }
    
    // Returns the canceled listing
    return updatedListing;
}

// Allows the seller to mark a transaction as completed 
export async function completeTransaction(transactionId, sellerId){
    transactionId = helpers.checkId(transactionId, 'transaction id');
    sellerId = helpers.checkId(sellerId, 'seller id');

    const transactionCollection = await transactions();
    const listingCollection = await listings();

    const transaction = await getTransactionById(transactionId);

    if (!transaction.sellerId.equals(new ObjectId(sellerId))) {
        throw new Error('Only the seller can complete this transaction');
    }

    if (transaction.status !== 'Reserved') {
        throw new Error('Only reserved transactions can be completed');
    }

    const now = new Date();

    // Updatesthe listing and its accepted request
    const listingUpdate = await listingCollection.updateOne(
        {
            _id: transaction.listingId,
            sellerId: new ObjectId(sellerId),
            status: 'Reserved',
            activeTransactionId: transaction._id,
            requests: {
                $elemMatch: {
                    _id: transaction.requestId,
                    buyerId: transaction.buyerId,
                    status: 'Accepted'
                }
            }
        },
        {
            $set: {
                status: 'Sold',
                'requests.$.status': 'Completed',
                'requests.$.updatedAt': now,
                updatedAt: now
            }
        }
    );
    
    // Makes sure the listing was succssfully updated
    if (listingUpdate.modifiedCount === 0) {
        throw new Error('The listing has changed. Please try again.');
    }
    
    // Attempts to mark the transaction as completed, similar to idea in request, if something fails, we need to be able to revert everything it did
    try {
        const transactionUpdate = await transactionCollection.updateOne(
            {
                _id: transaction._id,
                status: 'Reserved'
            },
            {
                $set: {
                    status: 'Completed',
                    completedAt: now
                }
            }
        );

        if (transactionUpdate.modifiedCount === 0) {
            throw new Error('Could not complete the transaction');
        }
    } catch (e) {
        // Check the transaction before restoring the listing
        const currentTransaction = await getTransactionById(transactionId);

        if (currentTransaction.status === 'Completed') {
            return currentTransaction;
        }

        if (currentTransaction.status !== 'Reserved') {
            throw new Error('The transaction has changed');
        }

        // Rollbacks the listing and request if the update fails
        const rollbackInfo = await listingCollection.updateOne(
            {
                _id: transaction.listingId,
                status: 'Sold',
                activeTransactionId: transaction._id,
                requests: {
                    $elemMatch: {
                        _id: transaction.requestId,
                        status: 'Completed',
                        updatedAt: now
                    }
                }
            },
            {
                $set: {
                    status: 'Reserved',
                    'requests.$.status': 'Accepted',
                    'requests.$.updatedAt': new Date(),
                    updatedAt: new Date()
                }
            }
        );
        
        if (rollbackInfo.modifiedCount === 0) {
            throw new Error('Could not restore the listing');
        }
        
        throw new Error('Could not complete the transaction')
    }

    // Returns the updated transaction
    return await getTransactionById(transactionId);
        
}

// Allows the buyer or seller to cancel a transaction
export async function cancelTransaction(transactionId, userId){
    transactionId = helpers.checkId(transactionId, 'transaction id');
    userId = helpers.checkId(userId, 'user id');

    const transactionCollection = await transactions();
    const listingCollection = await listings();

    const transaction = await getTransactionById(transactionId);

    if (!transaction.buyerId.equals(new ObjectId(userId)) &&
        !transaction.sellerId.equals(new ObjectId(userId))) {
        throw new Error('Only the buyer or seller can cancel this transaction');
    }

    if (transaction.status !== 'Reserved') {
        throw new Error('Only reserved transactions can be canceled');
    }

    const now = new Date();

    // Updates the listing and its accepted request
    const listingUpdate = await listingCollection.updateOne(
        {
            _id: transaction.listingId,
            status: 'Reserved',
            activeTransactionId: transaction._id,
            requests: {
                $elemMatch: {
                    _id: transaction.requestId,
                    status: 'Accepted'
                }
            }
        },
        {
            $set: {
                status: 'Available',
                activeTransactionId: null,
                'requests.$.status': 'Canceled',
                'requests.$.updatedAt': now,
                updatedAt: now
            }
        }
    );
    
    if (listingUpdate.modifiedCount === 0) {
        throw new Error('The listing has changed. Please try again.');
    }
    
    // Attempts to mark the transaction as canceled
    try {
        const transactionUpdate = await transactionCollection.updateOne(
            {
                _id: transaction._id,
                status: 'Reserved'
            },
            {
                $set: {
                    status: 'Canceled',
                    canceledBy: new ObjectId(userId),
                    canceledAt: now
                }
            }
        );

        if (transactionUpdate.modifiedCount === 0) {
            throw new Error('Could not cancel the transaction');
        }
    } catch (e) {
        // Checks the transaction before restoring the listing
        const currentTransaction = await getTransactionById(transactionId);

        if (currentTransaction.status === 'Canceled') {
            return currentTransaction;
        }

        if (currentTransaction.status !== 'Reserved') {
            throw new Error('The transaction has changed');
        }

        // Rollbacks the listing and request if the update fails
        const rollbackInfo = await listingCollection.updateOne(
            {
                _id: transaction.listingId,
                status: 'Available',
                activeTransactionId: null,
                updatedAt: now,
                requests: {
                    $elemMatch: {
                        _id: transaction.requestId,
                        status: 'Canceled',
                        updatedAt: now
                    }
                }
            },
            {
                $set: {
                    status: 'Reserved',
                    activeTransactionId: transaction._id,
                    'requests.$.status': 'Accepted',
                    'requests.$.updatedAt': new Date(),
                    updatedAt: new Date()
                }
            }
        );

        if (rollbackInfo.modifiedCount === 0) {
            throw new Error('Could not restore the listing');
        }

        throw new Error('Could not cancel the transaction');
    }

    // Returns the updated transaction
    return await getTransactionById(transactionId);
}
