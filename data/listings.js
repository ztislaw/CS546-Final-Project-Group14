


import { ObjectId } from 'mongodb';
import { listings } from '../config/mongoCollections.js';
import helpers from '../helpers.js';


export const CATEGORIES = ['Textbooks', 'Electronics', 'Dorm Essentials', 'Furniture', 'Clothing', 'Other'];
export const CONDITIONS = ['New', 'Like New', 'Good', 'Fair', 'Poor'];

const LOCAL_IMAGE_PATH = /^\/public\/(uploads|images\/seed)\/[\w-]+\.(jpg|jpeg|png|webp)$/i;


// Field validators, shared by the data layer and routes

const checkText = (value, name, min, max) => {
    if (typeof value !== 'string'){
        throw `${name} is required.`;
    } 
    value = value.trim();
    if (value.length < min || value.length > max){
        throw `${name} must be between ${min} and ${max} characters.`;
    }
      
    return value;
  };


export const checkTitle =(title) =>{
    return checkText(title, 'Title', 3, 100);
}
export const checkDescription = (desc) => {
    return checkText(desc, 'Description', 10, 1000);

}


export const checkPrice = (price) => {
    if (typeof price === 'number') {
        price = String(price);

    }
    if (typeof price !== 'string' || price.trim() === ''){
        throw 'Price is required.';
    } 
    price = price.trim();
    if (!/^\d+(\.\d{1,2})?$/.test(price)){
        throw 'Price must be a number with at most 2 decimal places.';
    }

    const value = Number(price);
    if (value < 0.01 || value > 10000) throw 'Price must be between $0.01 and $10,000.';
    return value; //stored as a Number so D can sort/filter by price
  };
  

  export const checkCategory = (category) => {
    if (typeof category !== 'string' || !CATEGORIES.includes(category.trim())){
        throw 'please choose a valid category.';
    }
    return category.trim();
  };


  export const checkCondition = (condition) => {
    if (typeof condition !== 'string' || !CONDITIONS.includes(condition.trim())){
        throw 'please choose a valid item condition.';
    }

    return condition.trim();
  };
  
  export const checkImageUrl = (imageUrl) => {
    imageUrl = checkText(imageUrl, 'Image URL', 1, 2048);
    if (LOCAL_IMAGE_PATH.test(imageUrl)) return imageUrl;
    let parsed;
    try {
      parsed = new URL(imageUrl);
    } catch {
      throw 'Image URL is not a valid URL.';
    }
    // Blocks javascript:, data:, etc.
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:')
      throw 'Image URL must start with http:// or https://.';
    return imageUrl;
  };




// validates every field and collects all errors, so a form can show them together.
export const validateListingFields = (fields) => {
    const checks = {
      title: checkTitle,
      description: checkDescription,
      price: checkPrice,
      category: checkCategory,
      condition: checkCondition,
      imageUrl: checkImageUrl
    };
    const clean = {};
    const errors = [];
    for (const [key, check] of Object.entries(checks)) {
      try {
        clean[key] = check(fields?.[key]);
      } catch (e) {
        errors.push(e);
      }
    }
    return { clean, errors };
  };





//data layer functions
export async function getListingById(id) {
    id = helpers.checkId(id, 'listing id');
    const listingCollection = await listings();
    const listing = await listingCollection.findOne({ _id: new ObjectId(id) });
    if (!listing){
        throw 'Error: Listing not found';
    }

    return listing;
  }
  


  export async function createListing(sellerId, fields) {
    sellerId = helpers.checkId(sellerId, 'seller id');
    const { clean, errors } = validateListingFields(fields);
    if (errors.length > 0){
        throw errors.join(' ');
    } 
  
    const now = new Date();
    const newListing = {
      sellerId: new ObjectId(sellerId),
      ...clean,
      createdAt: now,
      updatedAt: now,
      // Owned by Part C; B only sets the initial values on insert
      status: 'Available',
      activeTransactionId: null,
      requests: []
    };
  
    const listingCollection = await listings();
    const insertInfo = await listingCollection.insertOne(newListing);
    if (!insertInfo.acknowledged || !insertInfo.insertedId)
      throw 'Error: Could not create listing';
    return await getListingById(insertInfo.insertedId.toString());
  }
  
  export async function getListingsBySeller(sellerId) {
    sellerId = helpers.checkId(sellerId, 'seller id');
    const listingCollection = await listings();
    return await listingCollection
      .find({ sellerId: new ObjectId(sellerId) })
      .sort({ createdAt: -1 })
      .toArray();
  }