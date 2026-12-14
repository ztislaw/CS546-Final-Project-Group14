import { ObjectId } from "mongodb";
import { listings, transactions } from "../config/mongoCollections.js";
import helpers from '../helpers.js';

const checkText = (value, name, max) => { 
    if (typeof value !== 'string') {
        throw new Error(`${name} must be a string`);
    }
    value = value.trim();

    if (value.length === 0) {
        throw new Error(`${name} cannot be empty`);
    }

    if (value.length > max) {
        throw new Error(`${name} cannot exceed ${max} character`);
    }

    return value;
}

// Used to submit a purchase request for a listing 
export async function submitRequest(
    listingId,
    buyerId,
    message,
    pickupAvailability
) {
    listingId = helpers.checkId(listingId, 'listing id');
    buyerId = helpers.checkId(buyerId, 'buyer id');
    message = checkText(message, 'Message', 500);
    pickupAvailability = checkText(pickupAvailability, 'Pickup availability', 500);

    const listingCollection = await listings();
    
    const listing = await listingCollection.findOne({_id: new ObjectId(listingId)});

    if (!listing) {
        throw new Error('Listing not found');
    }

    if (listing.sellerId.equals(new ObjectId(buyerId))) {
        throw new Error('You cannot request your own listing');
    }

    // Buyers can only request on Available or Pending lisitings 
    if (listing.status !== 'Available' && listing.status !== 'Pending') {
        throw new Error('This listing is not accepting requests');
    }

    const duplicateRequest = listing.requests.find(
        (request) =>
            request.buyerId.equals(new ObjectId(buyerId)) && 
            (request.status === 'Pending' || request.status === 'Accepted')
    );

    if (duplicateRequest) {
        throw new Error('You already have an active request');
    }

    const now = new Date();

    const newRequest = {
        _id: new ObjectId(),
        listingId: new ObjectId(listingId),
        buyerId: new ObjectId(buyerId),
        sellerId: listing.sellerId,
        message: message,
        pickupAvailability: pickupAvailability,
        status: 'Pending',
        createdAt: now,
        updatedAt: now
    };

    // Check the listings status and duplicate requests, to prevent conflicts from 'same time' requests
    const updateInfo = await listingCollection.updateOne(
        {
            _id: new ObjectId(listingId),
            status: { $in: ['Available', 'Pending']},
            requests: {
                $not: {
                    $elemMatch: {
                        buyerId: new ObjectId(buyerId),
                        status: { $in: ['Pending', 'Accepted']}
                    }
                }
            }          
        },
        {
            // Adds the request to the existing requests array 
            $push: { requests: newRequest},
            // Updates the listing status and timestamp 
            $set: {
                status: 'Pending',
                updatedAt: now
            }
        }
    );

    // If the request wasn't successfully added 
    if (updateInfo.modifiedCount === 0) {
        throw new Error(
            'The listing has changed. Please try again.'
        );
    }

    // Returns the newly  created request  
    return newRequest;   
}

// Used to allow a buyer to withdraw their pending request
export async function withdrawRequest(requestId, buyerId) {
    requestId = helpers.checkId(requestId, 'request id');
    buyerId = helpers.checkId(buyerId, 'buyer id');

    const listingCollection = await listings();

    // Finds the listing that contains the request
    const listing = await listingCollection.findOne({'requests._id': new ObjectId(requestId)});

    if (!listing) {
        throw new Error('Request not found');
    }

    // Finds the needed request inside the requests array
    const request = listing.requests.find((request) => request._id.equals(new ObjectId(requestId)));

    
    if (!request.buyerId.equals(new ObjectId(buyerId))) {
        throw new Error('You can only withdraw your own requests');
    }
    
    if (request.status !== 'Pending') {
        throw new Error('Only pending requests can be withdrawn');        
    }
    
    const now = new Date();

    const updateInfo = await listingCollection.updateOne(
        {
            _id: listing._id,
            status: 'Pending', 
            requests: {
                $elemMatch: {
                    _id: new ObjectId(requestId),
                    buyerId: new ObjectId(buyerId),
                    status: 'Pending'
                }
            }
        },
        {
            $set: {
                'requests.$.status': 'Withdrawn',
                'requests.$.updatedAt': now,
                updatedAt: now
            }
        }
    );

    // If the request wasn't successfully updated
    if (updateInfo.modifiedCount === 0) {
        throw new Error('The request has changed. Please try again.');
    }

    await listingCollection.updateOne(
        {
            _id: listing._id,
            status: 'Pending',
            requests: {
                $not: {
                    $elemMatch: {
                        status: 'Pending'
                    }
                }
            }
        },
        {
            $set: {
                status: 'Available',
                updatedAt: now
            }
        }
    );

    // Return thr updated request 
    request.status = 'Withdrawn';
    request.updatedAt = now;

    return request; 
}

// Used to allow a seller to reject a pending request
export async function rejectRequest(requestId, sellerId, rejectReason) {
    requestId = helpers.checkId(requestId, 'request id');
    sellerId = helpers.checkId(sellerId, 'seller id');
    rejectReason = checkText(rejectReason, 'Rejection reason', 500);

    const listingCollection = await listings();

    // Finds the listing that contains the request
    const listing = await listingCollection.findOne({'requests._id': new ObjectId(requestId)});
    
    if (!listing) {
        throw new Error('Request not found');
    }

    if (!listing.sellerId.equals(new ObjectId(sellerId))) {
        throw new Error('You can only reject requests on your own listings');
    }

    // Finds the specific request inside the requests array
    const request = listing.requests.find((request) => request._id.equals(new ObjectId(requestId)));

    if (request.status !== 'Pending') {
        throw new Error('Only pending requests can be rejected');
    }

    const now = new Date();

    // Updates the request if it is still pending
    const updateInfo = await listingCollection.updateOne(
        {
            _id: listing._id,
            sellerId: new ObjectId(sellerId),
            status: 'Pending',
            requests: {
                $elemMatch: {
                    _id: new ObjectId(requestId),
                    status: 'Pending'
                }
            }
        },
        {
            $set: {
                'requests.$.status': 'Rejected',
                'requests.$.rejectReason': rejectReason,
                'requests.$.updatedAt': now,
                updatedAt: now
            }
        }
    )

    if (updateInfo.modifiedCount === 0) {
        throw new Error('The request has changed. Please try again.');
    }

    // Returns the listings to Available if theres no pending requests 
    await listingCollection.updateOne(
        {
            _id: listing._id,
            status: 'Pending',
            requests: {
                $not: {
                    $elemMatch: {
                        status: 'Pending'
                    }
                }
            }
        },
        {
            $set: {
                status: 'Available',
                updatedAt: now
            }
        }
    );

    // Return the updated request
    request.status = 'Rejected';
    request.rejectReason = rejectReason;
    request.updatedAt = now;

    return request;

}

// Used to allow a seller to accept a pending purchase request 
export async function acceptRequest(requestId, sellerId) {
    requestId = helpers.checkId(requestId, 'request id');
    sellerId = helpers.checkId(sellerId, 'seller id');

    const listingCollection = await listings();
    const transactionCollection = await transactions();

    // Find the listing that contains the request 
    const listing = await listingCollection.findOne({'requests._id': new ObjectId(requestId) });
    
    if (!listing) {
        throw new Error('Request not found');
    }

    if (!listing.sellerId.equals(new ObjectId(sellerId))) {
        throw new Error('You can only accept requests on your own listings');
    }

    // Only Pending listings can have a request accepted
    if (listing.status !== 'Pending') {
        throw new Error('This listing cannot accept requests');
    }

    // Finds the needed request inside the requests array
    const request = listing.requests.find((request) => request._id.equals(new ObjectId(requestId)));

    // Only pending requests can be accepted
    if (request.status !== 'Pending') {
        throw new Error('Only pending requests can be accepted');
    }

    const now = new Date();
    const transactionId = new ObjectId();

    // Should accpet the chosen reuqest and reject all other requests.  
    const updatedListing = await listingCollection.findOneAndUpdate(
        {
            _id: listing._id,
            sellerId: new ObjectId(sellerId),
            status: 'Pending',
            activeTransactionId: null,
            requests: {
                $elemMatch: {
                    _id: new ObjectId(requestId),
                    status: 'Pending'
                }
            }
        },
        {
            $set: {
                status: 'Reserved',
                activeTransactionId: transactionId,
                updatedAt: now,

                // Accepts the selected request
                'requests.$[selected].status': 'Accepted',
                'requests.$[selected].updatedAt': now,

                // Rejects all other pending requests
                'requests.$[other].status': 'Rejected',
                'requests.$[other].rejectReason': 'Another buyer was selected',
                'requests.$[other].updatedAt': now
            }
        },
        {
            arrayFilters: [
                {
                    'selected._id': new ObjectId(requestId),
                    'selected.status': 'Pending'
                },
                {
                    'other._id': { $ne: new ObjectId(requestId) },
                    'other.status': 'Pending'
                }
            ],
            returnDocument: 'after',
            includeResultMetadata: false
        }
    );

    // If the listing wasn't successfully reserved
    if (!updatedListing) {
        throw new Error('The listing has changed or another request has already been accepted.');
    }
    
    // Creates a transaction for the accepted request
    const newTransaction = {
        _id: transactionId,
        listingId: updatedListing._id,
        requestId: new ObjectId(requestId),
        buyerId: request.buyerId,
        sellerId: updatedListing.sellerId,
        price: updatedListing.price,
        status: 'Reserved',
        createdAt: now,
        completedAt: null,
        canceledBy: null,
        canceledAt: null
    };

    /*
     Inserts the new transaction into the database
    const insertInfo = await transactionCollection.insertOne(newTransaction);

    if (!insertInfo.acknowledged || !insertInfo.insertedId) {
        throw new Error('Could not create transaction');
    }

    // Returns the newly created transaction
    return newTransaction;
    */ 

    // We have to attempt to create the transaction, to not cause errors, for example
    // if the insertion fails we can't have the datebase have the listing reserved without a transaction,
    // so we will use try 

    try {
        const insertInfo = await transactionCollection.insertOne(newTransaction);
        
        if (!insertInfo.acknowledged || !insertInfo.insertedId) {
            throw new Error('Could not create transaction');   
        }
    } catch (e) {
        // Check if the transaction wass inserted
        const existingTransaction = await transactionCollection.findOne({_id: transactionId});

        if (existingTransaction) {
            return existingTransaction;
        }
        
        const restoredRequests = updatedListing.requests.map((request) => {
            if (request.updatedAt.getTime() === now.getTime() && 
            (request._id.equals(new ObjectId(requestId)) ||
            (request.status === 'Rejected' && request.rejectReason === 'Another buyer was selected'))) {
                request.status = 'Pending';
                request.updatedAt = new Date();
                delete request.rejectReason;
            }
            return request;
        });
        
        // We have roll back if it didn't work 
        const rollbackInfo = await listingCollection.updateOne(
            {
                _id: listing._id,
                status: 'Reserved',
                activeTransactionId: transactionId
            },
            {
                $set: {
                    status: 'Pending',
                    activeTransactionId: null,
                    requests: restoredRequests,
                    updatedAt: new Date()
                }
            }
        );

        if (rollbackInfo.modifiedCount === 0) {
            throw new Error('Could not restore the listing');
        }

        throw new Error('Could not create transaction. Please try again.');
    }

    // Return the newly created transaction 
    return newTransaction;
}

// Gets all purchase requests submitted by a buyer
export async function getRequestsByBuyer(buyerId) {
    buyerId = helpers.checkId(buyerId, 'buyer id');

    const listingCollection = await listings();

    // Finds listings containing requests from the buyer
    const buyerListings = await listingCollection.find({'requests.buyerId': new ObjectId(buyerId)}).toArray();

    const buyerRequests = [];

    // Goes through each listing and its requests
    for (const listing of buyerListings) {
        for (const request of listing.requests) {
            if (request.buyerId.equals(new ObjectId(buyerId))) {
                buyerRequests.push({
                    ...request,
                    listingTitle: listing.title,
                    listingPrice: listing.price,
                    listingStatus: listing.status
                });
            }
        }
    }

    // Sorts requests from newest to oldest
    buyerRequests.sort((a, b) => b.createdAt - a.createdAt);

    return buyerRequests;
}

// Gets all purchase requests for a seller's listing
export async function getRequestsByListing(listingId, sellerId) {
    listingId = helpers.checkId(listingId, 'listing id');
    sellerId = helpers.checkId(sellerId, 'seller id');

    const listingCollection = await listings();

    // Finds the requested listing
    const listing = await listingCollection.findOne({_id: new ObjectId(listingId)});

    if (!listing) {
        throw new Error('Listing not found');
    }

    if (!listing.sellerId.equals(new ObjectId(sellerId))) {
        throw new Error('You can only view requests on your own listings');
    }

    // Sorts requests from newest to oldest
    listing.requests.sort((a, b) => b.createdAt - a.createdAt);

    return listing;
}





