import browseRoutes from './browse.js';
import authRoutes from './auth.js';
import reviewRoutes from './reviews.js';
import listingRoutes from './listings.js';
import requestRoutes from './requests.js';
import transactionRoutes from './transactions.js';
import favoriteRoutes from './favorites.js';
import conversationRoutes from './conversations.js';

const constructorMethod = (app) => {
  app.use('/', browseRoutes);
  app.use('/', authRoutes);
  app.use('/', reviewRoutes);
  app.use('/listings', listingRoutes);
  app.use('/requests', requestRoutes);
  app.use('/transactions', transactionRoutes);
  app.use('/favorites', favoriteRoutes);
  app.use('/conversations', conversationRoutes);

  app.use((req, res) => {
    return res.status(404).render('error', {
      title: 'Page Not Found',
      error: 'The page you are looking for does not exist.'
    });
  });
};

export default constructorMethod;