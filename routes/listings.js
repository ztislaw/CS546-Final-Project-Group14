import { Router } from 'express';
import { requireLogin, requireVerified } from '../middleware.js';
import {CATEGORIES, CONDITIONS, EDITABLE_STATUSES, validateListingFields, createListing, getListingsBySeller} from '../data/listings.js';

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





router.route('/my').get(requireLogin, requireVerified, async (req, res) => {
  // render seller's "My Listings" dashboard grouped by status
  return res.status(501).send('GET /listings/my not implemented yet');
});

router
  .route('/:id')
  .get(async (req, res) => {
    // validate listing ObjectId, render listing detail page with partials for A, C, and D
    return res.status(501).send('GET /listings/:id not implemented yet');
  })
  .delete(requireLogin, requireVerified, async (req, res) => {
    // soft-delete listing, call C's delistListing() and D's removeListingFromAllFavorites()
    return res.status(501).json({ error: 'DELETE /listings/:id not implemented yet' });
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