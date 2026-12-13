import {
    submitRequest,
    withdrawRequest,
    rejectRequest,
    acceptRequest
} from '../data/requests.js';

import {
    completeTransaction,
    cancelTransaction,
    delistListing,
    getTransactionById
} from '../data/transactions.js';


// Seeds purchase requests and transactions with different statuses
export async function seedTransactions(seededUsers, seededListings) {
    const alice = seededUsers[0]._id.toString();
    const bob = seededUsers[1]._id.toString();
    const charlie = seededUsers[2]._id.toString();
    const diana = seededUsers[3]._id.toString();
    const evan = seededUsers[4]._id.toString();
    const fiona = seededUsers[5]._id.toString();

    const created = [];

    // Pending request for a Stevens Hoodie
    await submitRequest(
        seededListings[12]._id.toString(),
        bob,
        'Is this hoodie still available?',
        'Monday after 2 PM'
    );


    // Reserved Algorithms Textbook with multiple requests
    const request1 = await submitRequest(
        seededListings[8]._id.toString(),
        alice,
        'I need this textbook for next semester.',
        'Tuesday after class'
    );

    await submitRequest(
        seededListings[8]._id.toString(),
        charlie,
        'I am interested in buying this textbook.',
        'Wednesday afternoon'
    );

    // Accept Alice's request and automatically reject Charlie's
    const reservedTransaction = await acceptRequest(
        request1._id.toString(),
        bob
    );

    created.push(reservedTransaction);


    // Completed sale for the Physics Textbook
    const request2 = await submitRequest(
        seededListings[10]._id.toString(),
        diana,
        'I would like to purchase this textbook.',
        'Monday morning'
    );

    const transaction2 = await acceptRequest(
        request2._id.toString(),
        charlie
    );

    const completedTransaction = await completeTransaction(
        transaction2._id.toString(),
        charlie
    );

    created.push(completedTransaction);


    // Withdrawn request for the graphing calculator
    const request3 = await submitRequest(
        seededListings[3]._id.toString(),
        evan,
        'I am interested in the calculator.',
        'Thursday afternoon'
    );

    await withdrawRequest(
        request3._id.toString(),
        evan
    );


    // Rejected request for the Wireless Mouse
    const request4 = await submitRequest(
        seededListings[4]._id.toString(),
        fiona,
        'Can I pick up the mouse this week?',
        'Friday morning'
    );

    await rejectRequest(
        request4._id.toString(),
        alice,
        'Our pickup schedules do not work together.'
    );


    // Canceled reservation for the MacBook Air
    const request5 = await submitRequest(
        seededListings[5]._id.toString(),
        bob,
        'I would like to purchase the laptop.',
        'Tuesday afternoon'
    );

    const transaction3 = await acceptRequest(
        request5._id.toString(),
        charlie
    );

    const canceledTransaction = await cancelTransaction(
        transaction3._id.toString(),
        bob
    );

    created.push(canceledTransaction);


    // Delisted Mini Fridge with an active reservation
    const request6 = await submitRequest(
        seededListings[6]._id.toString(),
        alice,
        'I am interested in the mini fridge.',
        'Saturday afternoon'
    );

    const transaction4 = await acceptRequest(
        request6._id.toString(),
        charlie
    );

    await delistListing(
        seededListings[6]._id.toString(),
        charlie
    );

    // Retrieve the updated canceled transaction
    const delistedTransaction = await getTransactionById(
        transaction4._id.toString()
    );

    created.push(delistedTransaction);


    // Another completed sale for review testing
    const request7 = await submitRequest(
        seededListings[7]._id.toString(),
        bob,
        'I would like to buy the desk lamp.',
        'Friday afternoon'
    );

    const transaction5 = await acceptRequest(
        request7._id.toString(),
        alice
    );

    const completedTransaction2 = await completeTransaction(
        transaction5._id.toString(),
        alice
    );

    created.push(completedTransaction2);

    console.log(`Seeded purchase requests and ${created.length} transactions.`);

    return created;
}