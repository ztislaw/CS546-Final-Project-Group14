

//create and edit listing form: check every field before it is sent, and preview the photo

const form = document.getElementById('listing-form');
const errorList = document.getElementById('form-errors');
const titleInput = document.getElementById('title');
const descriptionInput = document.getElementById('description');
const priceInput = document.getElementById('price');
const categorySelect = document.getElementById('category');

const conditionSelect = document.getElementById('condition');
const linkInput = document.getElementById('imageUrl');
const fileInput = document.getElementById('image');

//same rules as upload.js and data/listings.js on the server
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const LOCAL_IMAGE_PATH = /^\/public\/(uploads|images\/seed)\/[\w-]+\.(jpg|jpeg|png|webp)$/i;

//the preview img is made here, because an img with no src is not valid html
const preview = document.createElement('img');
preview.className = 'image-preview';
preview.alt = 'Preview of the listing photo';
preview.hidden = true;
fileInput.parentElement.appendChild(preview);

//true for our own image paths, and for links that start with http:// or https://
const isImageLink = (link) => {
    if (LOCAL_IMAGE_PATH.test(link)) {
        return true;
    }
    try {
        const parsed = new URL(link);

        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch (e) {
        return false;

    }
};

//returns the error for a bad photo, or '' if the photo is fine
const checkFile = (file) => {
    if (!IMAGE_TYPES.includes(file.type)) {
        return 'Photo must be a JPG, PNG or WEBP image.';

    }
    if (file.size > MAX_FILE_SIZE) {
        return 'Photo must be 5 MB or smaller.';
    }
    return '';
};

//puts the messages in the list above the form, or hides the list when there are none
const showErrors = (errors) => {
    errorList.innerHTML = '';
    for (const message of errors) {
        const item = document.createElement('li');
        item.textContent = message;

        errorList.appendChild(item);
    }
    errorList.hidden = errors.length === 0;
};

//checks all 6 fields and returns every error, a bad field gets a red border
const validateForm = () => {
    const errors = [];
    const addError = (input, message) => {
        errors.push(message);
        input.classList.add('input-error');
    };

    for (const input of form.querySelectorAll('.input-error')) {
        input.classList.remove('input-error');
    }

    const title = titleInput.value.trim();
    if (title.length < 3 || title.length > 100) {
        addError(titleInput, 'Title must be between 3 and 100 characters.');
    }

    const description = descriptionInput.value.trim();
    if (description.length < 10 || description.length > 1000) {
        addError(descriptionInput, 'Description must be between 10 and 1000 characters.');

    }

    const price = priceInput.value.trim();
    if (price === '') {
        addError(priceInput, 'Price is required.');
    } else if (!/^\d+(\.\d{1,2})?$/.test(price)) {
        addError(priceInput, 'Price must be a number with at most 2 decimal places.');
    } else if (Number(price) < 0.01 || Number(price) > 10000) {
        addError(priceInput, 'Price must be between $0.01 and $10,000.');
    }

    if (categorySelect.value === '') {
        addError(categorySelect, 'Please choose a valid category.');
    }

    if (conditionSelect.value === '') {
        addError(conditionSelect, 'Please choose a valid item condition.');

    }

    //an uploaded photo replaces the link, so the link is only checked when there is no photo
    const file = fileInput.files[0];
    const link = linkInput.value.trim();
    if (file) {
        const fileError = checkFile(file);
        if (fileError !== '') {
            addError(fileInput, fileError);

        }
    } else if (link === '') {
        addError(linkInput, 'Please upload a photo or paste an image link.');

    } else if (!isImageLink(link)) {
        addError(linkInput, 'Image URL must start with http:// or https://.');
    }

    return errors;


};




//shows the chosen photo, or the image link when no photo is chosen
const updatePreview = () => {
    const file = fileInput.files[0];
    const link = linkInput.value.trim();
    if (file) {
        preview.src = URL.createObjectURL(file);
        preview.hidden = false;

    } else if (link !== '' && isImageLink(link)) {
        preview.src = link;
        preview.hidden = false;
    } else {
        preview.removeAttribute('src');
        preview.hidden = true;


    }
};



//hide the preview if the link does not load
preview.addEventListener('error', () => {
    preview.hidden = true;
});




//check the photo as soon as it is picked, a bad one is removed right away
fileInput.addEventListener('change', () => {
    const file = fileInput.files[0];
    fileInput.classList.remove('input-error');
    linkInput.classList.remove('input-error');
    showErrors([]);
    if (file) {
        const fileError = checkFile(file);
        if (fileError !== '') {
            fileInput.value = '';
            fileInput.classList.add('input-error');
            showErrors([fileError]);

        }
    }
    updatePreview();


});

linkInput.addEventListener('change', updatePreview);


form.addEventListener('submit', (event) => {
    
    const errors = validateForm();
    showErrors(errors);

    if (errors.length > 0) {
        event.preventDefault();
        errorList.scrollIntoView();

    }
});




//on the edit page the link is already filled in, so show it right away
updatePreview();