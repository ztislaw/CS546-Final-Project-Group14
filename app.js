import express from 'express';
import session from 'express-session';
import exphbs from 'express-handlebars';
import configRoutes from './routes/index.js';
import { requestLogger } from './middleware.js';
import 'dotenv/config';

function exposeUserToTemplates(req, res, next) {
  const user = req.session?.user || null;

  res.locals.currentUser = user;
  res.locals.isAuthenticated = Boolean(user);
  res.locals.verified = Boolean(user?.verified);

  next();
}


const app = express();

app.use('/public', express.static('public'));
app.use(express.urlencoded({ extended: true }))
app.use(express.json());


app.engine('handlebars', exphbs.engine({ defaultLayout: 'main' }));
app.set('view engine', 'handlebars');

app.use(
  session({
    name: 'MarketAuthState',
    secret: 'some secret string!',
    resave: false,
    saveUninitialized: false
  })
);
app.use(requestLogger);
app.use(exposeUserToTemplates);

configRoutes(app);

app.listen(3000, () => {
  console.log("We've now got a server!");
  console.log('Your routes will be running on http://localhost:3000');
});
