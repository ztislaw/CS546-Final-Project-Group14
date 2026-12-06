


import multer from 'multer';

//file types we accept, and the extension each one is saved with
const IMAGE_TYPES = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp'
    
};

const storage = multer.diskStorage({
    destination: 'public/uploads',
    filename: (req, file, cb) => {
        //a random name, so thattwo uploads never overwrite each other
        const name = `${Date.now()}-${Math.round(Math.random() * 1000000)}`;

        cb(null, `${name}.${IMAGE_TYPES[file.mimetype]}`);
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, //5 MB
    fileFilter: (req, file, cb) => {
    if (!IMAGE_TYPES[file.mimetype]) {
        return cb(new Error('Photo must be a JPG, PNG or WEBP image.'));

    }
    return cb(null, true);

    }
});

//     reads the form (text fields + one photo named "image")
//an upload problem is saved on req.uploadError, so the route can show it on the form
export const handleUpload = (req, res, next) => {
    upload.single('image')(req, res, (err) => {
    if (err && err.code === 'LIMIT_FILE_SIZE') {
        req.uploadError = 'Photo must be 5 MB or smaller.';
    } else if (err) {

        req.uploadError = err.message;
    }
    return next();

    });
};