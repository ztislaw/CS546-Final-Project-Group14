import { Router } from 'express';
import { requireLogin, requireVerified } from '../middleware.js';
import {CATEGORIES, CONDITIONS, EDITABLE_STATUSES, validateListingFields, createListing, getListingsBySeller, deleteListing,getListingById} from '../data/listings.js';

const router = Router();


//build the <option> list for a <select> and marks the chosen one
const makeOptions = (list, chosen) => {
  return list.map((value) => {
    return { value: value, selected: value === chosen };
  });
};



//everything the create/edit form needs
const formData = (title, values, errors) => {
  return {
    title: title,
    values: values,
    errors: errors,
    categoryOptions: makeOptions(CATEGORIES, values.category),
    conditionOptions: makeOptions(CONDITIONS, values.condition)
  };
};



 
//takes only the 6 listing fields from the form
const getFormFields = (body) => {
  body = body || {};
  return {
    title: body.title,
    description: body.description,
    price: body.price,
    category: body.category,
    condition: body.condition,
    imageUrl: body.imageUrl
  };
};


router
  .route('/new')
  .get(requireLogin, requireVerified, async (req, res) => {
    return res.render('createListing', formData('Create Listing', {}, []));
  })
  .post(requireLogin, requireVerified, async (req, res) => {
    const fields = getFormFields(req.body);

    const { errors } = validateListingFields(fields);
    if (errors.length > 0) {
      return res
        .status(400)
        .render('createListing', formData('Create Listing', fields, errors));
    }

    try {
      const listing = await createListing(req.session.user._id, fields);
      return res.redirect(`/listings/${listing._id}`);
    } catch (e) {
      return res
        .status(500)
        .render('createListing', formData('Create Listing', fields, [String(e)]));
    }
  });



//picks an http status code for an error thrown by data layer
const errorStatus = (e) => {
  if (typeof e !== 'string') return 500; 
  if (e.includes('not found')) return 404;
  if (e.includes('own listings')) return 403;
  return 400;
};


//statuses shown on "My Listings", in this order (Canceled = deleted, so its hidden)
const MY_LISTING_STATUSES = ['Available', 'Pending', 'Reserved', 'Sold'];



//turns a listing from the DB into what a card on the page needs
const toCard = (listing) =>{
  return {
    _id:listing._id.toString(),
    title: listing.title,
    price: listing.price.toFixed(2),
    category: listing.category,
    condition: listing.condition,
    imageUrl: listing.imageUrl,
    canEdit: EDITABLE_STATUSES.includes(listing.status),
    canDelete: listing.status !== 'Sold' && listing.status !== 'Canceled'
  };
}

router.route('/my').get(requireLogin, requireVerified, async(req,res) =>{
  try{
    const myListings = await getListingsBySeller(req.session.user._id);

    const groups=[];
    let total =0;
    for(const status of MY_LISTING_STATUSES){
      const inTHisStatus = myListings.filter((listing)=> listing.status === status);
      groups.push({status: status, listings: inTHisStatus.map(toCard)});
      total += inTHisStatus.length;
    }
    return res.render('myListings',{title: 'My Listings', groups: groups, total: total, pageJs: 'my_listings.js'});


  }catch(e){
    return res.status(500).render('error',{title:'Error', error: String(e)});
  }
});




//a short note under the title, different depend  on status
const STATUS_NOTES = {
  Available: '',
  Pending: 'Someone has asked to buy this item. The seller has not decided yet.',
  Reserved: 'This item is reserved for a buyer.',
  Sold: 'This item has been sold.'
};



router
  .route('/:id')
  .get(async (req, res) => {
    try {
      const listing = await getListingById(req.params.id);

      //a deleted listing looks the same as one that never existed
      if (listing.status === 'Canceled') {
        return res.status(404).render('error', { title: 'Listing Not Found', error: 'This listing has been removed.' });
      }

      const sellerId = listing.sellerId.toString();
      const isOwner = Boolean(req.session.user) && req.session.user._id === sellerId;

      return res.render('listingDetail', {
        title: listing.title,
        listing: {
          _id: listing._id.toString(),
          title: listing.title,
          description: listing.description,
          price: listing.price.toFixed(2),
          category: listing.category,
          condition: listing.condition,
          imageUrl: listing.imageUrl,
          status: listing.status,
          postedDate: listing.createdAt.toDateString()
        },
        statusNote: STATUS_NOTES[listing.status],
        isOwner: isOwner,
        canEdit: isOwner && EDITABLE_STATUSES.includes(listing.status),
        seller: { _id: sellerId }
      });
    } catch (e) {
      const status = errorStatus(e);
      if (status === 500) {
        return res.status(500).render('error', { title: 'Error', error: 'Something went wrong. Please try again.' });
      }
      if (status === 404) {
        return res.status(404).render('error', { title: 'Listing Not Found', error: e });
      }
      return res.status(status).render('error', { title: 'Error', error: e });
    }
  })
  .delete(requireLogin, requireVerified, async (req, res) => {
    
    try {
      const result = await deleteListing(req.params.id, req.session.user._id);
      return res.json(result);
    } catch (e) {
      const status = errorStatus(e);
      if (status === 500) {

        return res.status(500).json({ error: 'Something went wrong. Please try again.' });
      }

      return res.status(status).json({ error: e });
    }


  });



router
  .route('/:id/edit')
  .get(requireLogin, requireVerified, async (req, res) => {
    // check seller ownership & status, render edit listing page
    return res.status(501).send('GET /listings/:id/edit not implemented yet');
  })
  .post(requireLogin, requireVerified, async (req, res) => {
    // block edits if Reserved/Sold, validate fields, update listing
    return res.status(501).send('POST /listings/:id/edit not implemented yet');
  });

export default router;