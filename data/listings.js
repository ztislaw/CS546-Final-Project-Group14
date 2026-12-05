


import { ObjectId } from 'mongodb';
import { listings } from '../config/mongoCollections.js';
import helpers from '../helpers.js';


export const CATEGORIES = ['Textbooks', 'ELectronics', 'Dorm Essentials', 'Furniture', 'Clothing', 'Other']
export const CONDITIONS = ['New', 'Like New', 'GOod', 'Fair', 'Poor']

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

