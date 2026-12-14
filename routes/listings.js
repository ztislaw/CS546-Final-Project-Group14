import { Router } from 'express';
import { requireLogin, requireVerified } from '../middleware.js';
import { handleUpload } from '../upload.js';
import {CATEGORIES, CONDITIONS, EDITABLE_STATUSES, validateListingFields, createListing, getListingsBySeller, deleteListing,getListingById, updateListing} from '../data/listings.js';
import { getReviewsBySellerId } from '../data/reviews.js';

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
    conditionOptions: makeOptions(CONDITIONS, values.condition),

    pageJs: 'listing_form.js'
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
  .post(requireLogin, requireVerified, handleUpload, async (req, res) => {
    const fields = getFormFields(req.body);
    //an uploaded photo takes the place of the image link
    if (req.file) {
      fields.imageUrl = `/public/uploads/${req.file.filename}`;
    }

    const { errors } = validateListingFields(fields);
    if (req.uploadError) {
      errors.push(req.uploadError);
    }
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
  if (e instanceof Error && e.status) return e.status;

  if (typeof e !== 'string') return 500; 
  if (e.includes('not found')) return 404;
  if (e.includes('own listings')) return 403;
  return 400;
};



//gets the text to show, for both kinds of errors
const errorMessage = (e) => {
  if (typeof e === 'string') return e;
  return e.message;
};



//shows the error page with the right status code
const renderError = (res, e) => {
  const status = errorStatus(e);
  if (status === 500) {
    return res.status(500).render('error', { title: 'Error', error: 'Something went wrong. Please try again.' });
  }

  return res.status(status).render('error', { title: 'Error', error: errorMessage(e) });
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
    canDelete: listing.status !== 'Sold' && listing.status !== 'Canceled',
    isPending: listing.status === 'Pending',
    isReserved: listing.status === 'Reserved'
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



      //seller email and rating for A's sellerRating partial，if the lookup fails, the page still shows a plain seller link
      let sellerInfo = null;
      try {
        sellerInfo = await getReviewsBySellerId(sellerId);
      } catch (e) {
        sellerInfo = null;
      }

      return res.render('listingDetail', {
        title: listing.title,
        pageCss: 'transactions.css',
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

        seller: sellerInfo ? sellerInfo.seller : { _id: sellerId },
        sellerFound: sellerInfo !== null,
        sellerAverageRating: sellerInfo ? sellerInfo.averageRating : 0,
        sellerReviewCount: sellerInfo ? sellerInfo.reviewCount : 0


      });
    } catch (e) {
      const status = errorStatus(e);
      if (status === 500) {

        return res.status(500).render('error', { title: 'Error', error: 'Something went wrong. Please try again.' });
      }
      if (status === 404) {
        return res.status(404).render('error', { title: 'Listing Not Found', error: errorMessage(e) });

      }
      return res.status(status).render('error', { title: 'Error', error: errorMessage(e) });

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
      return res.status(status).json({ error: errorMessage(e) });
    }
  });






router
  .route('/:id/edit')
  .get(requireLogin, requireVerified, async (req, res) => {
    try {
      const listing = await getListingById(req.params.id);

      if (listing.sellerId.toString() !== req.session.user._id) {

        return res.status(403).render('error', { title: 'Error', error: 'Error: You can only edit your own listings' });
      }
      if (!EDITABLE_STATUSES.includes(listing.status)) {
        return res.status(400).render('error', { title: 'Error', error: `Error: A ${listing.status} listing cannot be edited` });

      }

      //fill the form with what is saved now
      const values = {
        title: listing.title,
        description: listing.description,
        price: listing.price,
        category: listing.category,

        condition: listing.condition,
        imageUrl: listing.imageUrl
      };
      const data = formData('Edit Listing', values, []);
      data.action = `/listings/${listing._id}/edit`;

      return res.render('editListing', data);
    } catch (e) {

      return renderError(res, e);

    }
  })
  .post(requireLogin, requireVerified, handleUpload, async (req, res) => {
    const fields = getFormFields(req.body);
    //an uploaded photo takes the place of the image link
    if (req.file) {
      fields.imageUrl = `/public/uploads/${req.file.filename}`;
    }

    const { errors } = validateListingFields(fields);
    if (req.uploadError) {

      errors.push(req.uploadError);
    }
    if (errors.length > 0) {
      const data = formData('Edit Listing', fields, errors);

      data.action = `/listings/${req.params.id}/edit`;

      return res.status(400).render('editListing', data);

    }

    try {
      const updated = await updateListing(req.params.id, req.session.user._id, fields);
      return res.redirect(`/listings/${updated._id}`);
    } catch (e) {

      return renderError(res, e);

    }
  });

export default router;