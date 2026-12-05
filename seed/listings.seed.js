

import { listings } from '../config/mongoCollections.js';
import { createListing } from '../data/listings.js';

const CATEGORY_IMAGE = {
  Textbooks: 'textbook.jpg',
  Electronics: 'electronics.jpg',
  'Dorm Essentials': 'dorm.jpg',
  Furniture: 'furniture.jpg',
  Clothing: 'clothing.jpg',
  Other: 'other.jpg'
};




const sampleListings = [
    { seller: 0, daysAgo: 2, title: 'Calculus Textbook', category: 'Textbooks', condition: 'Good', price: 45,
      description: 'Used for MA 121. Some highlights, no missing pages.' },
    { seller: 1, daysAgo: 10, title: 'Algorithms Textbook', category: 'Textbooks', condition: 'Like New', price: 60,
      description: 'Hardcover book for CS 385. Clean inside.' },
    { seller: 2, daysAgo: 30, title: 'Physics Textbook', category: 'Textbooks', condition: 'Fair', price: 25,
      description: 'Used for one semester. The cover is a little bent.' },
  
    { seller: 1, daysAgo: 1, title: 'TI-84 Graphing Calculator', category: 'Electronics', condition: 'Good', price: 55,
      description: 'Works well. Comes with new batteries.' },
    { seller: 0, daysAgo: 5, title: 'Wireless Mouse', category: 'Electronics', condition: 'Like New', price: 12,
      description: 'Almost new. USB receiver included.' },
    { seller: 2, daysAgo: 20, title: 'MacBook Air (2020)', category: 'Electronics', condition: 'Good', price: 450,
      description: 'Works well. Comes with the charger.' },
  
    { seller: 2, daysAgo: 3, title: 'Mini Fridge', category: 'Dorm Essentials', condition: 'Good', price: 70,
      description: 'Small fridge that fits under a desk. Clean.' },
    { seller: 0, daysAgo: 7, title: 'Desk Lamp', category: 'Dorm Essentials', condition: 'Like New', price: 8,
      description: 'LED lamp with three brightness levels.' },
    { seller: 1, daysAgo: 45, title: 'Twin XL Bedding Set', category: 'Dorm Essentials', condition: 'Fair', price: 20,
      description: 'Sheets, blanket and two pillowcases. Washed.' },
  
    { seller: 1, daysAgo: 4, title: 'Desk Chair', category: 'Furniture', condition: 'Good', price: 40,
      description: 'Height can be adjusted. Comfortable for studying.' },
    { seller: 2, daysAgo: 25, title: 'Small Bookshelf', category: 'Furniture', condition: 'Poor', price: 5,
      description: 'Three shelves. A little wobbly but still works.' },
    { seller: 0, daysAgo: 60, title: 'Folding Table', category: 'Furniture', condition: 'Good', price: 18,
      description: 'Strong table that folds flat.' },
  
    { seller: 0, daysAgo: 6, title: 'Stevens Hoodie (Size M)', category: 'Clothing', condition: 'Like New', price: 22,
      description: 'Worn a few times. No stains.' },
    { seller: 1, daysAgo: 15, title: 'Winter Jacket (Size L)', category: 'Clothing', condition: 'Good', price: 65,
      description: 'Very warm. The zipper works fine.' },
    { seller: 2, daysAgo: 35, title: 'Suit for Career Fair', category: 'Clothing', condition: 'Like New', price: 80,
      description: 'Worn once. Dry cleaned.' },
  
    { seller: 2, daysAgo: 8, title: 'Lab Goggles and Lab Coat', category: 'Other', condition: 'Good', price: 10,
      description: 'Used for one chem lab class. Goggles have no scratches.' },
    { seller: 0, daysAgo: 12, title: 'Bike Lock', category: 'Other', condition: 'Good', price: 15,
      description: 'Strong U-lock with two keys.' },
    { seller: 1, daysAgo: 50, title: 'Board Games', category: 'Other', condition: 'New', price: 30,
      description: 'Three party games. Never opened.' }
  ];


export async function seedListings(seedUsers){
    if(!Array.isArray(seedUsers) || seedUsers.length ===0) {
        throw 'seedListings needs an array of seeded users';
    }
    //accept either user docs or id
    const userIds = seedUsers.map((u)=> {
        return typeof u === 'string' ? u : u._id.toString();
    });

    const listingCollection = await listings();
    const created = []

    for(const {seller, daysAgo,...fields} of sampleListings){
        const sellerId = userIds[seller % userIds.length];
        const listing =await createListing(sellerId,{...fields, imageUrl:`/public/images/seed/${CATEGORY_IMAGE[fields.category]}`});

        //createdAt is a part b feild, so the seed can backdate it 
        const date = new Date(Date.now() - daysAgo*24*60*60*1000);
        await listingCollection.updateOne(
            {_id:listing._id},
            {$set:{createdAt:date, updatedAt:date}}
        );
        created.push({...listing, createdAt:date, updatedAt:date});
    }

    console.log(`Seed ${created.length} listings`)
    return created;
}




